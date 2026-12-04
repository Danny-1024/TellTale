import { buildFamilyExportZip } from './family-export';
import { FamilyFiles, checksum, textChecksum } from './family-files';
import { bookVersion, imageVersion, renderBook, type ArchiveImage } from './book';
import { COURSE_MEDIA_PATH } from '@telltale/contracts';
import {
  attachQuestions,
  guidance,
  delayedEvidence,
  type ApprovedEvidence,
  type FamilyCourse,
} from './learning';
import { FamilyAccounts, type AccountSession, type LoginRequest } from './family-accounts';
import { DurableObject } from 'cloudflare:workers';
import { hasContactInformation } from '@telltale/contracts';
import {
  assertFamilyContract,
  FamilyContractValidationError,
  validateFamilyContract,
} from '@telltale/contracts/family';
import type {
  DataTask,
  FamilyExport,
  FamilyAdult,
  FamilyPrincipal,
  FamilySnapshot,
  FamilyCommand,
  FamilyShare,
  FamilySuggestion,
  LearningRecord,
  ReviewItem,
} from '@telltale/contracts/family';
import { digest, HttpError, randomToken, requireCondition } from './security';

export type FamilyResult<T> =
  { ok: true; value: T } | { ok: false; error: { status: number; code: string; message: string } };
export interface MutationReceipt {
  revision: number;
  childId: string | null;
}
export interface LearningRecordReceipt {
  recordId: string;
  revision: number;
}
export interface ShareReceipt {
  share: FamilyShare;
  token: string;
  code: string;
}
interface ConsentEvent {
  id: string;
  schemaVersion: 1;
  kind: 'learningRecords' | 'adultVoice' | 'artworkSharing';
  granted: boolean;
  policyVersion: string;
  changedAt: string;
  guardianDeclaredAt: string | null;
  revision: number;
}

// 合同只包含JSON值；按字段名排序，使相同请求的属性顺序不影响幂等判断。
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object')
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(',')}}`;
  return JSON.stringify(value);
}

/** 仅由已验证家庭身份的服务端调用；不能把HTTP请求正文或临时课堂Cookie作为principal。 */
export class FamilyStore extends DurableObject<Env> {
  readonly #accounts: FamilyAccounts;
  readonly #files: FamilyFiles;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#accounts = new FamilyAccounts(ctx.storage.sql);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS family (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS family_operations (
        operation_id TEXT PRIMARY KEY, request_hash TEXT NOT NULL, value TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_consent_events (
        id TEXT PRIMARY KEY, value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_learning_records (
        id TEXT PRIMARY KEY, operation_id TEXT NOT NULL UNIQUE, request_hash TEXT NOT NULL,
        child_id TEXT NOT NULL, finished_at TEXT NOT NULL, value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_approved (record_id TEXT PRIMARY KEY,child_id TEXT NOT NULL,value TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS record_by_child_time ON family_learning_records(child_id,finished_at);
      CREATE TABLE IF NOT EXISTS family_reviews (
        id TEXT PRIMARY KEY, child_id TEXT NOT NULL, source_record_id TEXT NOT NULL,
        word_key TEXT NOT NULL, value TEXT NOT NULL,
        UNIQUE(source_record_id, word_key)
      );
      CREATE TABLE IF NOT EXISTS family_suggestions (
        child_id TEXT PRIMARY KEY, value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_shares (
        id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, child_id TEXT NOT NULL, value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_recipients (
        share_id TEXT PRIMARY KEY,code_hash TEXT,session_hash TEXT,expires INTEGER NOT NULL
      );
      CREATE TRIGGER IF NOT EXISTS delete_recipient AFTER DELETE ON family_shares
        BEGIN DELETE FROM family_recipients WHERE share_id=OLD.id; END;
      CREATE TRIGGER IF NOT EXISTS revoke_recipient AFTER UPDATE ON family_shares
        WHEN json_extract(NEW.value,'$.revokedAt') IS NOT NULL
        BEGIN DELETE FROM family_recipients WHERE share_id=NEW.id; END;
      DELETE FROM family_operations WHERE json_type(value,'$.token')='text';
      CREATE TABLE IF NOT EXISTS family_data_tasks (
        id TEXT PRIMARY KEY, kind TEXT NOT NULL, child_id TEXT, value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_exports (
        id TEXT PRIMARY KEY, child_id TEXT, value TEXT NOT NULL, payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_owners(
        object_id TEXT PRIMARY KEY,adult_id TEXT NOT NULL,operation_id TEXT NOT NULL
      );
      CREATE TRIGGER IF NOT EXISTS remove_share_owner AFTER DELETE ON family_shares
        BEGIN DELETE FROM family_owners WHERE object_id=OLD.id; END;
      CREATE TRIGGER IF NOT EXISTS remove_export_owner AFTER DELETE ON family_exports
        BEGIN DELETE FROM family_owners WHERE object_id=OLD.id; END;
      CREATE TABLE IF NOT EXISTS family_deletions (
        scope TEXT NOT NULL, subject_hash TEXT NOT NULL, removed_at INTEGER NOT NULL,
        PRIMARY KEY(scope,subject_hash)
      );
      CREATE TABLE IF NOT EXISTS family_lifecycle (
        id INTEGER PRIMARY KEY CHECK(id=1), status TEXT NOT NULL
      );
    `);
    this.#files = new FamilyFiles(ctx.storage.sql);
  }

  // 完成注册、邀请消费和会话签发后再统一提交，避免并发接受同一个邀请。
  login(input: LoginRequest): FamilyResult<AccountSession> {
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const current = this.#accounts.login(input, (principal, issuer) => {
          if (issuer) {
            const invited = this.registerAdult(
              { ...principal, adultId: issuer },
              principal.adultId,
            );
            if (!invited.ok)
              throw new HttpError(invited.error.status, invited.error.code, invited.error.message);
          } else {
            this.#mutate(
              principal,
              { action: 'createFamily', operationId: crypto.randomUUID() },
              input.sessionHash,
            );
          }
        });
        this.#owned(current.principal, this.#load());
        return current;
      }),
    );
  }
  accountSession(familyId: string, sessionHash: string): FamilyResult<AccountSession> {
    return this.#result(() => {
      const session = this.#accounts.session(familyId, sessionHash);
      this.#owned(session.principal, this.#load());
      return session;
    });
  }
  async accountAction(
    familyId: string,
    sessionHash: string,
    action: 'logout' | 'invite' | 'reverify' | 'view' | 'verifyView' | 'course' | 'lock' | 'unlock',
    keyHash: string,
    value = '',
    childId = '',
  ): Promise<FamilyResult<boolean>> {
    const result = this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const session = this.#accounts.session(familyId, sessionHash);
        const principal = session.principal;
        this.#owned(principal, this.#load());
        if (action === 'logout') {
          this.#accounts.queueCourses(familyId, { session: sessionHash });
          this.#accounts.logout(sessionHash);
          return true;
        }
        if (action === 'unlock') {
          this.#accounts.checkKey(session, keyHash);
          this.#accounts.setMode(sessionHash, value, 'adult');
          return true;
        }
        this.#principal(principal);
        if (['invite', 'reverify', 'view'].includes(action))
          this.#accounts.checkKey(session, keyHash);
        if (action === 'invite') this.#accounts.invite(session, value);
        if (action === 'view' || action === 'verifyView' || action === 'course') {
          this.#child(principal, childId, 'learningRecords');
          if (action === 'view') this.#accounts.grantView(sessionHash, childId, value);
          if (action === 'verifyView') this.#accounts.requireView(sessionHash, childId, value);
          if (action === 'course') this.#accounts.bindCourse(sessionHash, value, childId);
        }
        if (action === 'lock') this.#accounts.setMode(sessionHash, value, 'child');
        return true;
      }),
    );
    if (result.ok && action === 'logout') await this.#drainCourses();
    return result;
  }

  #result<T>(operation: () => T): FamilyResult<T> {
    try {
      return { ok: true, value: operation() };
    } catch (error) {
      if (error instanceof HttpError)
        return {
          ok: false,
          error: { status: error.status, code: error.code, message: error.message },
        };
      if (error instanceof FamilyContractValidationError)
        return {
          ok: false,
          error: { status: 400, code: 'INPUT_INVALID', message: '档案或授权内容不符合要求。' },
        };
      // 存储损坏和程序错误继续抛出，不伪装成用户输入问题。
      throw error;
    }
  }

  #principal(value: unknown): FamilyPrincipal {
    requireCondition(
      validateFamilyContract('FamilyPrincipal', value),
      401,
      'SESSION_EXPIRED',
      '需要家庭登录。',
    );
    requireCondition(value.mode === 'adult', 403, 'ADULT_REQUIRED', '请由家庭成人操作。');
    return value;
  }

  #load(): FamilySnapshot | null {
    const row = this.ctx.storage.sql
      .exec<{ value: string }>('SELECT value FROM family WHERE id=1')
      .toArray()[0];
    if (!row) return null;
    const value = this.#migrate(JSON.parse(row.value));
    if (!validateFamilyContract('FamilySnapshot', value)) throw new Error('家庭持久资料合同损坏。');
    return value;
  }

  /** 家庭资料从单成人合同升级为多成人合同，旧资料只在读取时转换并随后由下次写入固化。 */
  #migrate(value: unknown): unknown {
    if (!value || typeof value !== 'object') return value;
    const legacy = value as Record<string, unknown>;
    if (legacy.schemaVersion !== 1 || typeof legacy.adultId !== 'string') return value;
    const now = typeof legacy.updatedAt === 'string' ? legacy.updatedAt : new Date().toISOString();
    const adult: FamilyAdult = {
      id: legacy.adultId,
      schemaVersion: 1,
      createdAt: typeof legacy.createdAt === 'string' ? legacy.createdAt : now,
      updatedAt: now,
    };
    const children = Array.isArray(legacy.children)
      ? legacy.children.map((child) => {
          if (!child || typeof child !== 'object') return child;
          const profile = child as Record<string, unknown>;
          // 迁移时移除旧合同的成人归属字段，避免closed schema把历史字段带入新资料。
          const restProfile = { ...profile };
          delete restProfile.adultId;
          return {
            ...restProfile,
            familyId: legacy.id,
            schemaVersion: 2,
          };
        })
      : legacy.children;
    const rest = { ...legacy };
    delete rest.adultId;
    return { ...rest, schemaVersion: 2, adults: [adult], children };
  }

  #owned(principal: FamilyPrincipal, state: FamilySnapshot | null): FamilySnapshot {
    const lifecycle = this.ctx.storage.sql
      .exec<{ status: string }>('SELECT status FROM family_lifecycle WHERE id=1')
      .toArray()[0];
    requireCondition(lifecycle?.status !== 'deleted', 410, 'FAMILY_DELETED', '家庭资料已删除。');
    requireCondition(
      state &&
        state.id === principal.familyId &&
        state.adults.some((adult) => adult.id === principal.adultId),
      404,
      'RESOURCE_NOT_FOUND',
      '找不到家庭资料。',
    );
    return state;
  }

  #child(
    principal: FamilyPrincipal,
    childId: string,
    consent: 'learningRecords' | 'adultVoice' | 'artworkSharing',
  ): FamilySnapshot {
    const state = this.#owned(principal, this.#load());
    requireCondition(
      state.consents.learningRecords.granted && state.consents[consent].granted,
      403,
      'CONSENT_REQUIRED',
      '请先确认当前处理授权。',
    );
    requireCondition(
      state.children.some((child) => child.id === childId && child.familyId === state.id),
      404,
      'RESOURCE_NOT_FOUND',
      '找不到儿童档案。',
    );
    return state;
  }

  #jsonRows<T>(table: string, where = '', values: unknown[] = []): T[] {
    const rows = this.ctx.storage.sql
      .exec<{ value: string }>(`SELECT value FROM ${table}${where}`, ...values)
      .toArray();
    return rows.map((row) => JSON.parse(row.value) as T);
  }

  // 删除清单与删除同事务落库。主体均为系统生成的随机编号，只持久化带类型的摘要。
  #rememberDeletion(scope: 'family' | 'adult' | 'child' | ConsentEvent['kind'], id: string) {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO family_deletions(scope,subject_hash,removed_at) VALUES(?,?,?)',
      scope,
      textChecksum('telltale-retired-v1:' + scope + ':' + id),
      Date.now(),
    );
  }
  #clearChildData(familyId: string, childId: string) {
    this.#rememberDeletion('child', childId);
    this.#accounts.queueCourses(familyId, { child: childId });
    this.#accounts.removeChild(childId);
    this.ctx.storage.sql.exec('DELETE FROM family_approved WHERE child_id=?', childId);
    // 删除当前儿童对应的回执，其他儿童尚在重试的操作仍按原请求去重。
    this.ctx.storage.sql.exec(
      `DELETE FROM family_operations WHERE
      COALESCE(json_extract(value,'$.childId'),json_extract(value,'$.share.childId'),json_extract(value,'$.task.childId'))=?`,
      childId,
    );
    this.ctx.storage.sql.exec('DELETE FROM family_data_tasks WHERE child_id=?', childId);
    this.ctx.storage.sql.exec('DELETE FROM family_learning_records WHERE child_id=?', childId);
    this.ctx.storage.sql.exec(
      'DELETE FROM family_reviews WHERE child_id=? OR source_record_id NOT IN (SELECT id FROM family_learning_records)',
      childId,
    );
    this.ctx.storage.sql.exec('DELETE FROM family_suggestions WHERE child_id=?', childId);
    this.ctx.storage.sql.exec('DELETE FROM family_shares WHERE child_id=?', childId);
    this.ctx.storage.sql.exec('DELETE FROM family_exports WHERE child_id=?', childId);
  }

  // 分页取出完整对象清单，防止儿童较早的记录因列表的展示上限被无声省略。
  #exportRows<T>(
    table: 'family_learning_records' | 'family_approved' | 'family_reviews' | 'family_suggestions',
    childId: string,
  ) {
    const values: T[] = [];
    let cursor = 0;
    for (;;) {
      const page = this.ctx.storage.sql
        .exec<{ rowid: number; value: string }>(
          `SELECT rowid,value FROM ${table} WHERE child_id=? AND rowid>? ORDER BY rowid LIMIT 50`,
          childId,
          cursor,
        )
        .toArray();
      for (const row of page) {
        values.push(JSON.parse(row.value) as T);
        cursor = row.rowid;
      }
      if (page.length < 50) return values;
    }
  }
  async #drainCourses() {
    const sql = this.ctx.storage.sql;
    // 先保存重试时刻，跨对象操作只清除本家庭已经撤销的课堂。完成前不向调用方返回成功。
    while (true) {
      const pending = sql
        .exec<{ course_id: string; family_id: string }>(
          'SELECT course_id,family_id FROM family_pending_courses LIMIT 16',
        )
        .toArray();
      if (!pending.length) {
        // 独立课堂清理完成后，同步更新任务和幂等回执。进程在此之前重启时仍为处理中。
        this.ctx.storage.transactionSync(() => {
          const now = new Date().toISOString();
          sql.exec(
            `UPDATE family_data_tasks SET value=json_set(value,'$.status','completed','$.completed',json_extract(value,'$.total'),'$.updatedAt',?)
            WHERE kind!='export' AND json_extract(value,'$.status')='running'`,
            now,
          );
          sql.exec(
            `UPDATE family_operations SET value=json_set(value,'$.task.status','completed','$.task.completed',json_extract(value,'$.task.total'),'$.task.updatedAt',?)
            WHERE json_extract(value,'$.task.status')='running'`,
            now,
          );
        });
        return;
      }
      const currentAlarm = await this.ctx.storage.getAlarm();
      await this.ctx.storage.setAlarm(
        Math.min(
          currentAlarm && currentAlarm > Date.now() ? currentAlarm : Infinity,
          Date.now() + 60_000,
        ),
      );
      for (const course of pending) {
        await this.env.COURSES.getByName(course.course_id).revokeFamilyCourse(course.family_id);
        sql.exec('DELETE FROM family_pending_courses WHERE course_id=?', course.course_id);
      }
    }
  }
  async #scheduleCleanup() {
    const row = this.ctx.storage.sql
      .exec<{ expires: string | null }>(
        "SELECT MIN(json_extract(value,'$.expiresAt')) AS expires FROM family_exports",
      )
      .one();
    const next = this.ctx.storage.sql
      .exec<{ expires: number | null }>('SELECT MIN(expires) AS expires FROM family_recipients')
      .one().expires;
    const pending = this.ctx.storage.sql
      .exec('SELECT 1 FROM family_pending_courses LIMIT 1')
      .toArray().length;
    const expiry = this.ctx.storage.sql
      .exec<{ at: string | null }>(
        "SELECT MIN(json_extract(value,'$.expiresAt')) AS at FROM family_data_tasks",
      )
      .one().at;
    const removed = this.ctx.storage.sql
      .exec<{ at: number | null }>('SELECT MIN(removed_at) AS at FROM family_deletions')
      .one().at;
    const due = Math.min(
      removed === null ? Infinity : removed + 30 * 86_400_000,
      expiry ? Date.parse(expiry) : Infinity,
      pending ? Date.now() + 60_000 : Infinity,
      row.expires ? Date.parse(row.expires) : Infinity,
      next ?? Infinity,
    );
    if (Number.isFinite(due)) await this.ctx.storage.setAlarm(due);
  }
  async alarm() {
    // 只有全部可能含有该主体的备份都已过期后，才可移除恢复时需要的清单项。
    this.ctx.storage.sql.exec(
      'DELETE FROM family_deletions WHERE removed_at<=?',
      Date.now() - 30 * 86_400_000,
    );
    await this.#drainCourses();
    this.#purgeExpiredExports();
    this.ctx.storage.sql.exec('DELETE FROM family_recipients WHERE expires<=?', Date.now());
    this.#accounts.cleanup();
    this.ctx.storage.sql.exec(
      "DELETE FROM family_data_tasks WHERE json_extract(value,'$.expiresAt')<=?",
      new Date().toISOString(),
    );
    this.ctx.storage.sql.exec('DELETE FROM family_operations WHERE expires_at<=?', Date.now());
    await this.#scheduleCleanup();
  }
  #purgeExpiredExports(now = Date.now()) {
    // 定时任务和下载入口都核对实际截止时间。
    this.ctx.storage.sql.exec(
      "DELETE FROM family_exports WHERE json_extract(value,'$.expiresAt') <= ?",
      new Date(now).toISOString(),
    );
  }

  // 课堂只交给家庭存储已审核的版本快照，禁止导入原始中文故事、答案、录音或成人凭据。
  #saveEvidence(record: LearningRecord, approved: ApprovedEvidence) {
    const sql = this.ctx.storage.sql;
    const previous = sql
      .exec<{ record: string; approved: string }>(
        'SELECT r.value AS record,a.value AS approved FROM family_learning_records r JOIN family_approved a ON a.record_id=r.id WHERE r.child_id=? AND r.finished_at<=? ORDER BY r.finished_at DESC',
        record.childId,
        new Date(Date.parse(record.finishedAt) - 86400000).toISOString(),
      )
      .toArray();
    for (const evidence of record.wordEvidence) {
      if (!evidence.independentCount) continue;
      for (const source of previous) {
        const earlier = JSON.parse(source.record) as LearningRecord;
        if (
          !delayedEvidence(earlier, JSON.parse(source.approved), record, approved, evidence.wordKey)
        )
          continue;
        evidence.previousEvidenceId = earlier.id;
        // 未在家庭记录页打开过的到期项目也要标记，避免学习后才重复生成。
        for (const row of previous) {
          const candidate = JSON.parse(row.record) as LearningRecord;
          if (
            !delayedEvidence(
              candidate,
              JSON.parse(row.approved),
              record,
              approved,
              evidence.wordKey,
            )
          )
            continue;
          const existing = this.#jsonRows<ReviewItem>(
            'family_reviews',
            ' WHERE source_record_id=? AND word_key=?',
            [candidate.id, evidence.wordKey],
          )[0];
          const item: ReviewItem = {
            id: existing?.id ?? crypto.randomUUID(),
            familyId: record.familyId,
            childId: record.childId,
            sourceRecordId: candidate.id,
            wordKey: evidence.wordKey,
            word: evidence.word,
            dueAt: new Date(Date.parse(candidate.finishedAt) + 86400000).toISOString(),
            status: 'completed',
            completedAt: record.finishedAt,
          };
          assertFamilyContract('ReviewItem', item);
          if (!existing || existing.status === 'due')
            sql.exec(
              'INSERT INTO family_reviews VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',
              item.id,
              item.childId,
              item.sourceRecordId,
              item.wordKey,
              JSON.stringify(item),
            );
        }
        break;
      }
    }
    sql.exec(
      'INSERT INTO family_approved(record_id,child_id,value) VALUES(?,?,?)',
      record.id,
      record.childId,
      JSON.stringify(approved),
    );
    sql.exec('DELETE FROM family_suggestions WHERE child_id=?', record.childId);
  }

  // 成人从结果页直接采用本课建议时不需要向浏览器透露其他课程或儿童的资料。
  adoptCourse(
    familyId: string,
    sessionHash: string,
    courseId: string,
  ): FamilyResult<{ childId: string }> {
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const session = this.#accounts.session(familyId, sessionHash);
        const principal = this.#principal(session.principal);
        const childId = session.childId;
        requireCondition(
          session.courseId === courseId && childId,
          409,
          'COURSE_CHANGED',
          '课堂已变化，请重新打开家庭记录。',
        );
        this.#child(principal, childId, 'learningRecords');
        const last = this.ctx.storage.sql
          .exec<{ course: string }>(
            "SELECT json_extract(value,'$.courseId') AS course FROM family_learning_records WHERE child_id=? ORDER BY finished_at DESC,id DESC LIMIT 1",
            childId,
          )
          .toArray()[0];
        requireCondition(
          last?.course === courseId,
          409,
          'COURSE_CHANGED',
          '已有更新课程，请从家庭档案查看建议。',
        );
        const found = this.suggestion(principal, childId);
        requireCondition(
          found.ok && found.value,
          409,
          'SUGGESTION_UNAVAILABLE',
          '本课还未生成建议。',
        );
        const suggestion = found.value;
        suggestion.adoptedAt ??= new Date().toISOString();
        if (suggestion.feedback === 'not_helpful') suggestion.feedback = null;
        assertFamilyContract('FamilySuggestion', suggestion);
        this.ctx.storage.sql.exec(
          'UPDATE family_suggestions SET value=? WHERE child_id=?',
          JSON.stringify(suggestion),
          childId,
        );
        return { childId };
      }),
    );
  }
  releaseCourse(sessionHash: string, courseId: string) {
    this.ctx.storage.transactionSync(() => this.#accounts.releaseCourse(sessionHash, courseId));
  }
  openCourse(
    familyId: string,
    sessionHash: string,
    courseId: string,
    childId: string,
    reviewKeys: string[],
  ): FamilyResult<FamilyCourse> {
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const session = this.#accounts.session(familyId, sessionHash);
        const principal = this.#principal(session.principal);
        const state = this.#child(principal, childId, 'learningRecords');
        const reviewWords = reviewKeys.map((key) => {
          const record = this.ctx.storage.sql
            .exec<{ word: string }>(
              "SELECT json_extract(e.value,'$.word') AS word FROM family_learning_records r,json_each(r.value,'$.wordEvidence') e WHERE r.child_id=? AND json_extract(e.value,'$.wordKey')=? LIMIT 1",
              childId,
              key,
            )
            .toArray()[0];
          requireCondition(
            record && key.includes('|'),
            404,
            'RESOURCE_NOT_FOUND',
            '请选择当前儿童的历史词语。',
          );
          return { word: record.word, meaning: key.slice(key.indexOf('|') + 1) };
        });
        const tip = this.#jsonRows<FamilySuggestion>('family_suggestions', ' WHERE child_id=?', [
          childId,
        ])[0];
        // 只采用同一儿童最近一节有审核快照的设置。旧记录缺少设置时不猜测。
        const adopted = !!tip?.adoptedAt && tip.feedback !== 'not_helpful';
        const recent = adopted
          ? this.#jsonRows<ApprovedEvidence>(
              'family_approved',
              ' WHERE child_id=? AND record_id=(SELECT id FROM family_learning_records WHERE child_id=? ORDER BY finished_at DESC,id DESC LIMIT 1)',
              [childId, childId],
            )[0]
          : undefined;
        this.#accounts.bindCourse(sessionHash, courseId, childId);
        // 仅提取当前档案的分级教学参数，昵称和家庭标识不进入供应商调用。
        const child = state.children.find((item) => item.id === childId)!;
        return {
          gradeBand: child.gradeBand,
          englishStart: child.englishStart,
          ...(recent
            ? {
                adopted: {
                  difficulty: recent.lesson.difficulty,
                  ...(recent.settings ? { settings: recent.settings } : {}),
                },
              }
            : {}),
          familyId,
          sessionHash,
          adultId: principal.adultId,
          childId,
          voiceInput: state.consents.adultVoice.granted,
          reviewWords,
          ...(tip?.adoptedAt && tip.feedback !== 'not_helpful'
            ? { suggestion: tip.title + '。' + tip.reason }
            : {}),
        };
      }),
    );
  }

  async recordLearning(
    identity: unknown,
    input: unknown,
    approved?: ApprovedEvidence,
    media: ArchiveImage[] = [],
    sessionHash?: string,
  ): Promise<FamilyResult<LearningRecordReceipt>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('LearningRecordInput', input);
      return { principal, record: input };
    });
    if (!validated.ok) return validated;
    const { principal, record } = validated.value;
    const hash = await digest(canonical({ record, approved: approved ?? null }));
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const state = this.#child(principal, record.childId, 'learningRecords');
        const existing = this.ctx.storage.sql
          .exec<{ id: string; request_hash: string }>(
            'SELECT id, request_hash FROM family_learning_records WHERE operation_id=?',
            record.operationId,
          )
          .toArray()[0];
        if (existing) {
          requireCondition(
            existing.request_hash === hash,
            409,
            'IDEMPOTENCY_CONFLICT',
            '同一操作编号不能提交不同内容。',
          );
          return { recordId: existing.id, revision: state.revision };
        }
        const value: LearningRecord = {
          id: crypto.randomUUID(),
          familyId: state.id,
          childId: record.childId,
          courseId: record.courseId,
          contentVersionId: record.contentVersionId,
          schemaVersion: 1,
          status: record.status,
          startedAt: record.startedAt,
          finishedAt: record.finishedAt,
          attempts: record.attempts,
          wordEvidence: record.wordEvidence,
        };
        if (approved) {
          requireCondition(
            approved.lesson.id === record.contentVersionId,
            409,
            'REVISION_CONFLICT',
            '学习版本已变化。',
          );
          if (sessionHash) {
            const current = this.#accounts.session(principal.familyId, sessionHash);
            requireCondition(
              current.principal.adultId === principal.adultId &&
                current.childId === record.childId &&
                current.courseId === record.courseId,
              403,
              'COURSE_REQUIRED',
              '该儿童的学习课堂已结束。',
            );
          }
          const urls = new Set(
            approved.lesson.sentences
              .map((s) => s.imageUrl)
              .filter((s): s is string => !!s?.startsWith(COURSE_MEDIA_PATH)),
          );
          for (const file of media) {
            const bytes = new Uint8Array(file.bytes);
            requireCondition(
              urls.delete(file.path) && checksum(bytes) === file.sha256,
              409,
              'ARTWORK_MEDIA_INVALID',
              '插图与课程版本不匹配。',
            );
            this.#files.write(
              record.childId,
              'image',
              value.id,
              imageVersion(approved.lesson, file.path),
              bytes,
            );
          }
          requireCondition(
            urls.size === 0,
            409,
            'ARTWORK_MEDIA_MISSING',
            '当前课程缺少已审核插图。',
          );
          this.#saveEvidence(value, approved);
        }
        assertFamilyContract('LearningRecord', value);
        this.ctx.storage.sql.exec(
          'INSERT INTO family_learning_records(id,operation_id,request_hash,child_id,finished_at,value) VALUES(?,?,?,?,?,?)',
          value.id,
          record.operationId,
          hash,
          value.childId,
          value.finishedAt,
          JSON.stringify(value),
        );
        return { recordId: value.id, revision: state.revision };
      }),
    );
  }

  // 下载前后都要复查视图授权。异步渲染期间发生的撤回、切换或删除应立即生效。
  async artwork(
    identity: unknown,
    sessionHash: string,
    viewHash: string,
    childId: string,
    recordId: string,
  ): Promise<FamilyResult<ArrayBuffer>> {
    const read = () => {
      const principal = this.#principal(identity);
      this.#child(principal, childId, 'learningRecords');
      const session = this.#accounts.session(principal.familyId, sessionHash);
      requireCondition(
        session.principal.adultId === principal.adultId,
        403,
        'ADULT_REQUIRED',
        '请由当前成人操作。',
      );
      this.#accounts.requireView(sessionHash, childId, viewHash);
      const row = this.ctx.storage.sql
        .exec<{ value: string }>(
          'SELECT value FROM family_approved WHERE child_id=? AND record_id=?',
          childId,
          recordId,
        )
        .toArray()[0];
      requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到本课审核版本。');
      const { lesson } = JSON.parse(row.value) as ApprovedEvidence;
      const version = bookVersion(lesson);
      return { lesson, version, stored: this.#files.info(childId, 'artwork', recordId, version) };
    };
    const input = this.#result(read);
    if (!input.ok) return input;
    const { stored, lesson, version } = input.value;
    if (stored) return this.#result(() => this.#files.read(stored).buffer);
    const quota = this.env.QUOTAS.getByName('artwork-concurrency');
    const ticket = crypto.randomUUID();
    if (!(await quota.acquireSlot(ticket, Date.now() + 30000, 1)))
      return {
        ok: false,
        error: { status: 429, code: 'ARTWORK_BUSY', message: '正在处理另一本绘本，请稍后重试。' },
      };
    try {
      const bytes = await renderBook(this.#files, childId, recordId, lesson);
      return this.#result(() =>
        this.ctx.storage.transactionSync(() => {
          const current = read();
          requireCondition(
            current.version === version,
            409,
            'REVISION_CONFLICT',
            '课程版本已变化。',
          );
          const file =
            current.stored ?? this.#files.write(childId, 'artwork', recordId, version, bytes);
          return this.#files.read(file).buffer;
        }),
      );
    } catch (error) {
      return this.#result(() => {
        throw error;
      });
    } finally {
      await quota.releaseSlot(ticket);
    }
  }

  listLearningRecords(
    identity: unknown,
    childId: string,
    before = '',
  ): FamilyResult<LearningRecord[]> {
    return this.#result(() => {
      this.#child(this.#principal(identity), childId, 'learningRecords');
      // 固定时间与编号双排序，翻页时新增记录不会把上一页的末项推回当前页。
      const cursor = before
        ? this.ctx.storage.sql
            .exec<{ finished_at: string }>(
              'SELECT finished_at FROM family_learning_records WHERE child_id=? AND id=?',
              childId,
              before,
            )
            .toArray()[0]
        : null;
      requireCondition(!before || cursor, 404, 'RESOURCE_NOT_FOUND', '课程已变更，请重新读取。');
      const records = this.#jsonRows<LearningRecord>(
        'family_learning_records',
        ' WHERE child_id=?' +
          (cursor ? ' AND (finished_at,id)<(?,?)' : '') +
          ' ORDER BY finished_at DESC,id DESC LIMIT 100',
        cursor ? [childId, cursor.finished_at, before] : [childId],
      );
      // 查询只投影题目和对应作答，不把完整审核快照或未来课程内容送到记录页。
      const approved = new Map(
        this.ctx.storage.sql
          .exec<{ record_id: string; value: string }>(
            'SELECT record_id,value FROM family_approved WHERE child_id=? AND record_id IN (SELECT value FROM json_each(?))',
            childId,
            JSON.stringify(records.map((r) => r.id)),
          )
          .toArray()
          .map((row) => [row.record_id, JSON.parse(row.value) as ApprovedEvidence]),
      );
      for (const record of records) {
        const snapshot = approved.get(record.id);
        if (snapshot) attachQuestions(record, snapshot.lesson);
        assertFamilyContract('LearningRecord', record);
      }
      return records;
    });
  }

  reviewPlan(identity: unknown, childId: string): FamilyResult<ReviewItem[]> {
    return this.#result(() => {
      const principal = this.#principal(identity);
      this.#child(principal, childId, 'learningRecords');
      const now = Date.now();
      return this.ctx.storage.transactionSync(() => {
        const records = this.#jsonRows<LearningRecord>(
          'family_learning_records',
          ' WHERE child_id=? AND finished_at<=? ORDER BY finished_at ASC',
          [childId, new Date(now - 86400000).toISOString()],
        );
        for (const record of records) {
          assertFamilyContract('LearningRecord', record);
          const dueAt = Date.parse(record.finishedAt) + 24 * 60 * 60_000;
          if (dueAt > now) continue;
          for (const evidence of record.wordEvidence) {
            // 上次独立完成的词同样进入计划；普通复练不直接获得延迟独立证据。
            if (evidence.status === 'unpracticed') continue;
            const exists = this.ctx.storage.sql
              .exec<{ id: string }>(
                'SELECT id FROM family_reviews WHERE source_record_id=? AND word_key=?',
                record.id,
                evidence.wordKey,
              )
              .toArray()[0];
            if (exists) continue;
            const item: ReviewItem = {
              id: crypto.randomUUID(),
              familyId: record.familyId,
              childId,
              sourceRecordId: record.id,
              wordKey: evidence.wordKey,
              word: evidence.word,
              dueAt: new Date(dueAt).toISOString(),
              status: 'due',
              completedAt: null,
            };
            assertFamilyContract('ReviewItem', item);
            this.ctx.storage.sql.exec(
              'INSERT INTO family_reviews(id,child_id,source_record_id,word_key,value) VALUES(?,?,?,?,?)',
              item.id,
              item.childId,
              item.sourceRecordId,
              item.wordKey,
              JSON.stringify(item),
            );
          }
        }
        const items = this.#jsonRows<ReviewItem>(
          'family_reviews',
          " WHERE child_id=? AND json_extract(value,'$.status')='due' ORDER BY json_extract(value,'$.dueAt') ASC",
          [childId],
        );
        items.forEach((item) => assertFamilyContract('ReviewItem', item));
        return items;
      });
    });
  }

  async completeReview(identity: unknown, input: unknown): Promise<FamilyResult<ReviewItem>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('ReviewCompletionInput', input);
      return { principal, input };
    });
    if (!validated.ok) return validated;
    const { principal, input: completion } = validated.value;
    const hash = await digest(canonical(completion));
    const result = this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const row = this.ctx.storage.sql
          .exec<{ value: string }>(
            'SELECT value FROM family_reviews WHERE id=?',
            completion.reviewId,
          )
          .toArray()[0];
        requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到复习项目。');
        const item = JSON.parse(row.value) as ReviewItem;
        this.#child(principal, item.childId, 'learningRecords');
        const operation = this.ctx.storage.sql
          .exec<{ value: string; request_hash: string }>(
            'SELECT value, request_hash FROM family_operations WHERE operation_id=?',
            completion.operationId,
          )
          .toArray()[0];
        if (operation) {
          requireCondition(
            operation.request_hash === hash,
            409,
            'IDEMPOTENCY_CONFLICT',
            '同一操作编号不能提交不同内容。',
          );
          return JSON.parse(operation.value) as ReviewItem;
        }
        requireCondition(item.status === 'due', 409, 'INVALID_TRANSITION', '该复习项目已经处理。');
        item.status = completion.status;
        item.completedAt = new Date().toISOString();
        assertFamilyContract('ReviewItem', item);
        this.ctx.storage.sql.exec(
          'UPDATE family_reviews SET value=? WHERE id=?',
          JSON.stringify(item),
          item.id,
        );
        this.ctx.storage.sql.exec(
          'INSERT INTO family_operations(operation_id,request_hash,value,expires_at) VALUES(?,?,?,?)',
          completion.operationId,
          hash,
          JSON.stringify(item),
          Date.now() + 24 * 60 * 60_000,
        );
        return item;
      }),
    );
    return result;
  }

  suggestion(identity: unknown, childId: string): FamilyResult<FamilySuggestion | null> {
    return this.#result(() => {
      this.#child(this.#principal(identity), childId, 'learningRecords');
      const existing = this.ctx.storage.sql
        .exec<{ value: string }>('SELECT value FROM family_suggestions WHERE child_id=?', childId)
        .toArray()[0];
      if (existing) {
        const value = JSON.parse(existing.value) as FamilySuggestion;
        assertFamilyContract('FamilySuggestion', value);
        return value;
      }
      const records = this.#jsonRows<LearningRecord>(
        'family_learning_records',
        ' WHERE child_id=? ORDER BY finished_at DESC,id DESC LIMIT 1',
        [childId],
      );
      if (!records.length) return null;
      const latest = records[0]!;
      const approval = this.#jsonRows<ApprovedEvidence>(
        'family_approved',
        ' WHERE child_id=? AND record_id=?',
        [childId, latest.id],
      )[0];
      const events = [
        ...(approval?.events ?? []),
        ...latest.attempts.flatMap((a) => a.support.map((kind) => ({ kind }))),
      ];
      const value: FamilySuggestion = {
        id: crypto.randomUUID(),
        familyId: latest.familyId,
        childId,
        schemaVersion: 1,
        ...guidance(
          latest.wordEvidence,
          events,
          latest.attempts.some((a) => a.result === 'correct' && a.evidence === 'independent'),
        ),
        adoptedAt: null,
        feedback: null,
      };
      assertFamilyContract('FamilySuggestion', value);
      this.ctx.storage.sql.exec(
        'INSERT INTO family_suggestions(child_id,value) VALUES(?,?)',
        childId,
        JSON.stringify(value),
      );
      return value;
    });
  }

  async actSuggestion(
    identity: unknown,
    input: unknown,
    sessionHash = '',
    viewHash = '',
  ): Promise<FamilyResult<FamilySuggestion>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('SuggestionActionInput', input);
      return { principal, input };
    });
    if (!validated.ok) return validated;
    const { principal, input: action } = validated.value;
    const hash = await digest(canonical(action));
    const result = this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const row = this.ctx.storage.sql
          .exec<{ value: string }>(
            "SELECT value FROM family_suggestions WHERE rowid=(SELECT rowid FROM family_suggestions WHERE json_extract(value,'$.id')=?)",
            action.suggestionId,
          )
          .toArray()[0];
        requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到建议。');
        const suggestion = JSON.parse(row.value) as FamilySuggestion;
        this.#child(principal, suggestion.childId, 'learningRecords');
        // 记录页切换儿童、超时或关闭后，旧建议不能继续写入。
        if (sessionHash) this.#accounts.requireView(sessionHash, suggestion.childId, viewHash);
        // 同一次提交重放不会重复采用，也不能用其他动作覆盖回执。
        const prior = this.ctx.storage.sql
          .exec<{ request_hash: string; value: string }>(
            'SELECT request_hash,value FROM family_operations WHERE operation_id=? AND expires_at>?',
            action.operationId,
            Date.now(),
          )
          .toArray()[0];
        if (prior) {
          requireCondition(
            prior.request_hash === hash,
            409,
            'IDEMPOTENCY_CONFLICT',
            '同一操作编号不能提交不同内容。',
          );
          return JSON.parse(prior.value) as FamilySuggestion;
        }
        if (action.action === 'adopt') {
          suggestion.adoptedAt ??= new Date().toISOString();
          if (suggestion.feedback === 'not_helpful') suggestion.feedback = null;
        }
        if (action.action === 'clear') suggestion.adoptedAt = null;
        if (action.action === 'helpful') suggestion.feedback = 'helpful';
        if (action.action === 'not_helpful') {
          suggestion.feedback = 'not_helpful';
          suggestion.adoptedAt = null;
        }
        assertFamilyContract('FamilySuggestion', suggestion);
        this.ctx.storage.sql.exec(
          "UPDATE family_suggestions SET value=? WHERE json_extract(value,'$.id')=?",
          JSON.stringify(suggestion),
          action.suggestionId,
        );
        this.ctx.storage.sql.exec(
          'INSERT OR REPLACE INTO family_operations(operation_id,request_hash,value,expires_at) VALUES(?,?,?,?)',
          action.operationId,
          hash,
          JSON.stringify(suggestion),
          Date.now() + 24 * 60 * 60_000,
        );
        return suggestion;
      }),
    );
    return result;
  }

  async createShare(identity: unknown, input: unknown): Promise<FamilyResult<ShareReceipt>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('ShareCreateInput', input);
      return { principal, input };
    });
    if (!validated.ok) return validated;
    const { principal, input: shareInput } = validated.value;
    const hash = await digest(canonical({ adult: principal.adultId, shareInput }));
    const token = randomToken(),
      code = randomToken().slice(0, 32);
    const [tokenHash, codeHash] = await Promise.all([digest(token), digest(code)]);
    const created = this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const state = this.#child(principal, shareInput.childId, 'artworkSharing');
        const scope = shareInput.scope ?? 'course';
        requireCondition(
          shareInput.recipientHint.trim() && !hasContactInformation(shareInput.recipientHint),
          400,
          'INPUT_INVALID',
          '请只写接收人称呼，不要填写联系方式。',
        );
        requireCondition(
          scope !== 'artwork' || shareInput.objectIds.length === 1,
          400,
          'INPUT_INVALID',
          '一次只能分享一张绘本。',
        );
        for (const recordId of shareInput.objectIds) {
          const record = this.ctx.storage.sql
            .exec(
              'SELECT 1 FROM family_learning_records WHERE child_id=? AND id=?',
              shareInput.childId,
              recordId,
            )
            .toArray()[0];
          requireCondition(record, 404, 'RESOURCE_NOT_FOUND', '分享范围包含不属于当前儿童的对象。');
          if (scope === 'artwork') this.#sharedBook(shareInput.childId, recordId);
        }
        const prior = this.ctx.storage.sql
          .exec<{ value: string; request_hash: string }>(
            'SELECT value, request_hash FROM family_operations WHERE operation_id=?',
            shareInput.operationId,
          )
          .toArray()[0];
        if (prior) {
          requireCondition(
            prior.request_hash === hash,
            409,
            'IDEMPOTENCY_CONFLICT',
            '同一操作编号不能提交不同内容。',
          );
          // 幂等回执只返还已建立的范围，不重复显示或持久化明文凭证。
          const saved = JSON.parse(prior.value) as Pick<ShareReceipt, 'share'>;
          const live = this.ctx.storage.sql
            .exec<{ value: string }>('SELECT value FROM family_shares WHERE id=?', saved.share.id)
            .toArray()[0];
          requireCondition(live, 410, 'SHARE_REVOKED', '分享已失效。');
          return { share: JSON.parse(live.value) as FamilyShare, token: '', code: '' };
        }
        const share: FamilyShare = {
          id: crypto.randomUUID(),
          familyId: state.id,
          childId: shareInput.childId,
          schemaVersion: 1,
          scope,
          objectIds: [...new Set(shareInput.objectIds)],
          recipientHint: shareInput.recipientHint.trim(),
          expiresAt: new Date(
            Date.now() + shareInput.expiresInDays * 24 * 60 * 60_000,
          ).toISOString(),
          createdAt: new Date().toISOString(),
          revokedAt: null,
        };
        assertFamilyContract('FamilyShare', share);
        this.ctx.storage.sql.exec(
          'INSERT INTO family_shares(id,token_hash,child_id,value) VALUES(?,?,?,?)',
          share.id,
          tokenHash,
          share.childId,
          JSON.stringify(share),
        );
        this.ctx.storage.sql.exec(
          'INSERT INTO family_recipients VALUES(?,?,NULL,?)',
          share.id,
          codeHash,
          Date.parse(share.expiresAt),
        );
        this.ctx.storage.sql.exec(
          'INSERT INTO family_owners VALUES(?,?,?)',
          share.id,
          principal.adultId,
          shareInput.operationId,
        );
        const receipt: ShareReceipt = { share, token, code };
        this.ctx.storage.sql.exec(
          'INSERT INTO family_operations(operation_id,request_hash,value,expires_at) VALUES(?,?,?,?)',
          shareInput.operationId,
          hash,
          JSON.stringify({ share }),
          Date.now() + 24 * 60 * 60_000,
        );
        return receipt;
      }),
    );
    if (created.ok && created.value.token) {
      // 路由仅含内部对象位置和时限；先固定清单，且每次取内容时由所属家庭重新验证。
      await this.env.QUOTAS.getByName('share-route:' + tokenHash).bindShare(
        this.ctx.id.toString(),
        Date.parse(created.value.share.expiresAt),
      );
      await this.#scheduleCleanup();
    }
    return created;
  }

  #sharedBook(childId: string, recordId: string) {
    const row = this.ctx.storage.sql
      .exec<{ value: string }>(
        'SELECT value FROM family_approved WHERE record_id=? AND child_id=?',
        recordId,
        childId,
      )
      .toArray()[0];
    requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '该课程没有保存审核版本。');
    const lesson = (JSON.parse(row.value) as ApprovedEvidence).lesson;
    const file = this.#files.info(childId, 'artwork', recordId, bookVersion(lesson));
    requireCondition(file, 409, 'BOOK_REQUIRED', '请先在当前儿童的记录中保存该绘本。');
    return file;
  }
  #sharedSource(tokenHash: string) {
    const state = this.#load();
    const row = this.ctx.storage.sql
      .exec<{ value: string; code_hash: string | null; session_hash: string | null }>(
        `SELECT s.value,r.code_hash,r.session_hash FROM family_shares s JOIN family_recipients r ON r.share_id=s.id WHERE s.token_hash=? AND r.expires>?`,
        tokenHash,
        Date.now(),
      )
      .toArray()[0];
    requireCondition(
      row &&
        state &&
        state.consents.learningRecords.granted &&
        state.consents.artworkSharing.granted,
      410,
      'SHARE_REVOKED',
      '该分享已失效。',
    );
    const share = JSON.parse(row.value) as FamilyShare;
    assertFamilyContract('FamilyShare', share);
    requireCondition(
      !share.revokedAt &&
        Date.parse(share.expiresAt) > Date.now() &&
        share.familyId === state.id &&
        state.children.some((c) => c.id === share.childId),
      410,
      'SHARE_REVOKED',
      '该分享已失效。',
    );
    return { share, code: row.code_hash, session: row.session_hash };
  }
  verifyRecipient(tokenHash: string, codeHash: string, sessionHash: string): FamilyResult<number> {
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        const current = this.#sharedSource(tokenHash);
        requireCondition(
          current.code && current.code === codeHash,
          403,
          'RECIPIENT_INVALID',
          '接收码不正确或已使用。',
        );
        this.ctx.storage.sql.exec(
          'UPDATE family_recipients SET session_hash=?,code_hash=NULL WHERE share_id=?',
          sessionHash,
          current.share.id,
        );
        return Date.parse(current.share.expiresAt);
      }),
    );
  }
  readRecipient(tokenHash: string, sessionHash: string, media: boolean) {
    return this.#result(() => {
      const { share, session } = this.#sharedSource(tokenHash);
      requireCondition(
        session && session === sessionHash,
        403,
        'RECIPIENT_REQUIRED',
        '请用已验证的浏览器打开。',
      );
      const scope = share.scope ?? 'course';
      requireCondition(
        !media || scope === 'artwork',
        404,
        'RESOURCE_NOT_FOUND',
        '该分享不含绘本。',
      );
      // 不序列化内部课程、答案、身份、凭据或词义比较摘要。只按范围挑出接收人允许查看的字段。
      const items = share.objectIds.map((recordId) => {
        const row = this.ctx.storage.sql
          .exec<{ record: string; approved: string | null }>(
            'SELECT r.value AS record,a.value AS approved FROM family_learning_records r LEFT JOIN family_approved a ON a.record_id=r.id AND a.child_id=r.child_id WHERE r.id=? AND r.child_id=?',
            recordId,
            share.childId,
          )
          .toArray()[0];
        requireCondition(row, 410, 'SHARE_REVOKED', '分享内容已删除。');
        const record = JSON.parse(row.record) as LearningRecord;
        const lesson = row.approved ? (JSON.parse(row.approved) as ApprovedEvidence).lesson : null;
        const finishedAt = record.finishedAt;
        if (scope === 'artwork') {
          this.#sharedBook(share.childId, recordId);
          return { title: lesson?.titleEn ?? '' };
        }
        if (scope === 'words')
          return {
            finishedAt,
            words: record.wordEvidence.map(
              ({ word, status, independentCount, supportedCount }) => ({
                word,
                status,
                independentCount,
                supportedCount,
              }),
            ),
          };
        return {
          finishedAt,
          title: lesson?.titleEn ?? '',
          sentences: lesson?.sentences.map(({ en, zh }) => ({ en, zh })) ?? [],
          status: record.status,
          attemptCount: record.attempts.length,
        };
      });
      if (media)
        return this.#files.read(this.#sharedBook(share.childId, share.objectIds[0]!)).buffer;
      return { scope, items, expiresAt: share.expiresAt };
    });
  }

  revokeShare(identity: unknown, shareId: string): FamilyResult<FamilyShare> {
    return this.#result(() => {
      const principal = this.#principal(identity);
      const row = this.ctx.storage.sql
        .exec<{ value: string }>('SELECT value FROM family_shares WHERE id=?', shareId)
        .toArray()[0];
      requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到分享。');
      const share = JSON.parse(row.value) as FamilyShare;
      this.#child(principal, share.childId, 'artworkSharing');
      if (!share.revokedAt) share.revokedAt = new Date().toISOString();
      assertFamilyContract('FamilyShare', share);
      this.ctx.storage.sql.exec(
        'UPDATE family_shares SET value=? WHERE id=?',
        JSON.stringify(share),
        share.id,
      );
      return share;
    });
  }

  listShares(identity: unknown, childId: string): FamilyResult<FamilyShare[]> {
    return this.#result(() => {
      const principal = this.#principal(identity);
      this.#child(principal, childId, 'artworkSharing');
      const shares = this.#jsonRows<FamilyShare>(
        'family_shares',
        ' WHERE child_id=? ORDER BY rowid DESC',
        [childId],
      );
      shares.forEach((share) => assertFamilyContract('FamilyShare', share));
      return shares;
    });
  }

  async readShareToken(token: string): Promise<FamilyResult<FamilyShare>> {
    const tokenHash = await digest(token);
    return this.#result(() => {
      const row = this.ctx.storage.sql
        .exec<{ value: string }>('SELECT value FROM family_shares WHERE token_hash=?', tokenHash)
        .toArray()[0];
      requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '分享链接无效。');
      const share = JSON.parse(row.value) as FamilyShare;
      assertFamilyContract('FamilyShare', share);
      requireCondition(
        !share.revokedAt && Date.parse(share.expiresAt) > Date.now(),
        410,
        'SHARE_REVOKED',
        '分享链接已失效。',
      );
      // 共享内容必须先通过接收人验证。此方法只验证链接生命周期，不返回私人作品正文。
      throw new HttpError(403, 'RECIPIENT_VERIFICATION_REQUIRED', '请先完成接收人验证。');
    });
  }

  async createDataTask(
    identity: unknown,
    input: unknown,
    sessionHash = '',
  ): Promise<FamilyResult<{ task: DataTask; export?: FamilyExport; downloadToken?: string }>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('DataTaskCreateInput', input);
      return { principal, input };
    });
    if (!validated.ok) return validated;
    const { principal, input: taskInput } = validated.value;
    const hash = await digest(canonical({ taskInput, adultId: principal.adultId, sessionHash }));
    const downloadToken = randomToken();
    const grant = textChecksum(
      canonical({ adultId: principal.adultId, sessionHash, downloadToken }),
    );
    const result = this.#result(() =>
      this.ctx.storage.transactionSync(() => {
        this.#purgeExpiredExports();
        const state = this.#owned(principal, this.#load());
        if (sessionHash) {
          const current = this.#accounts.session(principal.familyId, sessionHash);
          requireCondition(
            current.principal.mode === 'adult' && current.principal.adultId === principal.adultId,
            403,
            'ADULT_REQUIRED',
            '请使用当前成人账号。',
          );
        }
        if (taskInput.kind === 'adultDeletion' || taskInput.kind === 'familyDeletion')
          requireCondition(
            taskInput.childId === null,
            400,
            'INPUT_INVALID',
            '注销时不能指定儿童。',
          );
        if (taskInput.kind === 'adultDeletion')
          requireCondition(
            state.adults.length > 1,
            409,
            'LAST_ADULT',
            '家庭只剩一名成人，请先邀请其他成人，或确认删除整个家庭。',
          );
        if (taskInput.kind === 'familyDeletion')
          requireCondition(
            state.adults.length === 1,
            409,
            'SHARED_FAMILY',
            '家庭有多位成人。请先注销个人账号，其他成员和儿童资料将保留。',
          );
        if (taskInput.kind === 'childDeletion' || taskInput.kind === 'export')
          requireCondition(taskInput.childId, 400, 'INPUT_INVALID', '此操作需要指定儿童档案。');
        if (taskInput.childId)
          requireCondition(
            state.children.some((child) => child.id === taskInput.childId),
            404,
            'RESOURCE_NOT_FOUND',
            '找不到儿童档案。',
          );
        const previous = this.ctx.storage.sql
          .exec<{ value: string; request_hash: string }>(
            'SELECT value, request_hash FROM family_operations WHERE operation_id=?',
            taskInput.operationId,
          )
          .toArray()[0];
        if (previous) {
          requireCondition(
            previous.request_hash === hash,
            409,
            'IDEMPOTENCY_CONFLICT',
            '同一操作编号不能提交不同内容。',
          );
          const result = JSON.parse(previous.value) as { task: DataTask; export?: FamilyExport };
          if (result.export) {
            requireCondition(
              Date.parse(result.export.downloadExpiresAt) > Date.now(),
              410,
              'EXPORT_DOWNLOAD_EXPIRED',
              '下载授权已过期，请重新导出。',
            );
            const refreshed = this.ctx.storage.sql.exec(
              'UPDATE family_exports SET payload=? WHERE id=?',
              grant,
              result.export.id,
            );
            requireCondition(refreshed.rowsWritten === 1, 410, 'EXPORT_EXPIRED', '文件已过期。');
          }
          return result;
        }
        const now = new Date();
        const task: DataTask = {
          id: crypto.randomUUID(),
          familyId: state.id,
          schemaVersion: 1,
          kind: taskInput.kind,
          childId: taskInput.childId,
          status: 'running',
          total: 0,
          completed: 0,
          errorCode: null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + 24 * 60 * 60_000).toISOString(),
        };
        let exported: FamilyExport | undefined;
        if (task.kind === 'export') {
          const childId = task.childId!;
          this.#child(principal, childId, 'learningRecords');
          const records = this.#exportRows<LearningRecord>('family_learning_records', childId);
          // 只输出所选儿童及其审核内容，剔除成人成员、比较用摘要、短期媒体链接和访问凭据。
          const approved = this.#exportRows<ApprovedEvidence>('family_approved', childId).map(
            ({ lesson, events, settings }) => ({
              ...(settings ? { settings } : {}),
              lesson: {
                ...lesson,
                sentences: lesson.sentences.map((s) => ({ ...s, imageUrl: null, audioUrl: null })),
                words: lesson.words.map((w) => ({ ...w, imageUrl: null, audioUrl: null })),
              },
              events,
            }),
          );
          const payload = JSON.stringify({
            schemaVersion: 1,
            childId,
            family: {
              id: state.id,
              consents: state.consents,
              children: state.children.filter((c) => c.id === childId),
            },
            records,
            approved,
            reviews: this.#exportRows<ReviewItem>('family_reviews', childId),
            suggestions: this.#exportRows<FamilySuggestion>('family_suggestions', childId),
          });
          exported = {
            id: crypto.randomUUID(),
            familyId: state.id,
            childId: task.childId,
            schemaVersion: 1,
            status: 'ready',
            createdAt: now.toISOString(),
            // 下载凭证的有效期短于导出产物，满足“可重新下载前先重新发起授权”的边界。
            downloadExpiresAt: new Date(now.getTime() + 30 * 60_000).toISOString(),
            expiresAt: task.expiresAt,
            sha256: textChecksum(payload),
          };
          assertFamilyContract('FamilyExport', exported);
          this.ctx.storage.sql.exec(
            'INSERT INTO family_exports(id,child_id,value,payload) VALUES(?,?,?,?)',
            exported.id,
            exported.childId,
            JSON.stringify(exported),
            grant,
          );
          this.ctx.storage.sql.exec(
            'INSERT INTO family_owners VALUES(?,?,?)',
            exported.id,
            principal.adultId,
            taskInput.operationId,
          );
          const metadata = exported;
          this.#files.archive(childId, metadata.id, metadata.sha256, (push) =>
            buildFamilyExportZip(
              metadata,
              payload,
              this.#files.list(childId, 'artwork'),
              (file) => this.#files.read(file),
              push,
            ),
          );
          task.total = records.length;
          task.completed = records.length;
        } else if (task.kind === 'adultDeletion') {
          // 个人注销只移除该成人创建的授权和凭证，共用课程与其他成人创建的导出保留。
          const sql = this.ctx.storage.sql;
          const owner = principal.adultId;
          this.#rememberDeletion('adult', owner);
          this.#accounts.queueCourses(state.id, { adult: owner });
          this.#accounts.removeAdult(owner);
          sql.exec(
            "DELETE FROM family_data_tasks WHERE id IN (SELECT json_extract(value,'$.task.id') FROM family_operations WHERE operation_id IN (SELECT operation_id FROM family_owners WHERE adult_id=?))",
            owner,
          );
          sql.exec(
            'DELETE FROM family_operations WHERE operation_id IN (SELECT operation_id FROM family_owners WHERE adult_id=?)',
            owner,
          );
          sql.exec(
            'DELETE FROM family_shares WHERE id IN (SELECT object_id FROM family_owners WHERE adult_id=?)',
            owner,
          );
          sql.exec(
            'DELETE FROM family_exports WHERE id IN (SELECT object_id FROM family_owners WHERE adult_id=?)',
            owner,
          );
          state.adults = state.adults.filter((adult) => adult.id !== owner);
          state.revision++;
          state.updatedAt = now.toISOString();
          assertFamilyContract('FamilySnapshot', state);
          sql.exec('UPDATE family SET value=? WHERE id=1', JSON.stringify(state));
          task.total = task.completed = 1;
        } else if (task.kind === 'childDeletion') {
          this.#clearChildData(state.id, task.childId!);
          state.children = state.children.filter((child) => child.id !== task.childId);
          state.revision++;
          state.updatedAt = now.toISOString();
          assertFamilyContract('FamilySnapshot', state);
          this.ctx.storage.sql.exec('UPDATE family SET value=? WHERE id=1', JSON.stringify(state));
          task.total = 1;
          task.completed = 1;
        } else {
          this.ctx.storage.sql.exec(
            'DELETE FROM family_approved; DELETE FROM family_learning_records;',
          );
          this.ctx.storage.sql.exec('DELETE FROM family_reviews');
          this.ctx.storage.sql.exec('DELETE FROM family_suggestions');
          this.ctx.storage.sql.exec('DELETE FROM family_shares');
          this.ctx.storage.sql.exec('DELETE FROM family_exports');
          if (task.kind === 'familyDeletion') this.#rememberDeletion('family', state.id);
          else {
            for (const child of state.children) this.#rememberDeletion('child', child.id);
            for (const kind of ['learningRecords', 'adultVoice', 'artworkSharing'] as const)
              this.#rememberDeletion(kind, state.id);
          }
          state.children = [];
          state.consents.learningRecords.granted = false;
          state.consents.adultVoice.granted = false;
          state.consents.artworkSharing.granted = false;
          state.revision++;
          state.updatedAt = now.toISOString();
          assertFamilyContract('FamilySnapshot', state);
          this.ctx.storage.sql.exec('UPDATE family SET value=? WHERE id=1', JSON.stringify(state));
          this.#accounts.queueCourses(state.id);
          this.#accounts.removeChild();
          this.ctx.storage.sql.exec('DELETE FROM family_operations');
          if (task.kind === 'familyDeletion') {
            this.#accounts.removeAll();
            this.ctx.storage.sql.exec(
              'DELETE FROM family_consent_events; DELETE FROM family_data_tasks; DELETE FROM family;',
            );
            this.ctx.storage.sql.exec(
              "INSERT INTO family_lifecycle(id,status) VALUES(1,'deleted') ON CONFLICT(id) DO UPDATE SET status='deleted'",
            );
          }
          task.total = 1;
          task.completed = 1;
        }
        const clearing =
          task.kind !== 'export' &&
          this.ctx.storage.sql.exec('SELECT 1 FROM family_pending_courses LIMIT 1').toArray()
            .length > 0;
        task.status = clearing ? 'running' : 'completed';
        if (clearing) task.completed = 0;
        task.updatedAt = new Date().toISOString();
        assertFamilyContract('DataTask', task);
        this.ctx.storage.sql.exec(
          'INSERT INTO family_data_tasks(id,kind,child_id,value) VALUES(?,?,?,?)',
          task.id,
          task.kind,
          task.childId,
          JSON.stringify(task),
        );
        const result = { task, ...(exported ? { export: exported } : {}) };
        this.ctx.storage.sql.exec(
          'INSERT INTO family_operations(operation_id,request_hash,value,expires_at) VALUES(?,?,?,?)',
          taskInput.operationId,
          hash,
          JSON.stringify(result),
          Date.now() + 24 * 60 * 60_000,
        );
        return result;
      }),
    );
    if (!result.ok) return result;
    if (!result.value.export) {
      await this.#drainCourses();
      await this.#scheduleCleanup();
      if (result.value.task.status === 'running') {
        const row = this.ctx.storage.sql
          .exec<{ value: string }>(
            'SELECT value FROM family_data_tasks WHERE id=?',
            result.value.task.id,
          )
          .toArray()[0];
        requireCondition(row, 409, 'CLEANUP_CHANGED', '资料范围已更新，请重新读取。');
        result.value.task = JSON.parse(row.value) as DataTask;
      }
      return result;
    }
    await this.#scheduleCleanup();
    return { ok: true, value: { ...result.value, downloadToken } };
  }

  dataTask(identity: unknown, taskId: string): FamilyResult<DataTask> {
    return this.#result(() => {
      const principal = this.#principal(identity);
      this.#owned(principal, this.#load());
      const row = this.ctx.storage.sql
        .exec<{ value: string }>('SELECT value FROM family_data_tasks WHERE id=?', taskId)
        .toArray()[0];
      requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到数据任务。');
      const task = JSON.parse(row.value) as DataTask;
      requireCondition(
        task.familyId === principal.familyId,
        404,
        'RESOURCE_NOT_FOUND',
        '找不到数据任务。',
      );
      assertFamilyContract('DataTask', task);
      return task;
    });
  }

  async readExport(
    identity: unknown,
    exportId: string,
    downloadToken: string,
    sessionHash = '',
  ): Promise<FamilyResult<{ metadata: FamilyExport; archive: ReadableStream<Uint8Array> }>> {
    const principal = this.#result(() => this.#principal(identity));
    if (!principal.ok) return principal;
    const { adultId, familyId } = principal.value;
    const grant = textChecksum(canonical({ adultId, sessionHash, downloadToken }));
    const authorize = () => {
      const row = this.ctx.storage.sql
        .exec<{ value: string; payload: string }>(
          'SELECT value,payload FROM family_exports WHERE id=?',
          exportId,
        )
        .toArray()[0];
      requireCondition(row, 404, 'RESOURCE_NOT_FOUND', '找不到导出文件。');
      const metadata = JSON.parse(row.value) as FamilyExport;
      assertFamilyContract('FamilyExport', metadata);
      requireCondition(
        metadata.familyId === familyId && metadata.childId,
        404,
        'RESOURCE_NOT_FOUND',
        '找不到导出文件。',
      );
      this.#child(principal.value, metadata.childId, 'learningRecords');
      if (sessionHash) {
        const actor = this.#accounts.session(familyId, sessionHash).principal;
        requireCondition(
          actor.mode === 'adult' && actor.adultId === adultId,
          403,
          'ADULT_REQUIRED',
          '请由原成人下载。',
        );
      }
      const now = Date.now();
      if (Date.parse(metadata.expiresAt) <= now) {
        this.ctx.storage.sql.exec('DELETE FROM family_exports WHERE id=?', exportId);
        throw new HttpError(410, 'EXPORT_EXPIRED', '导出文件已过期。');
      }
      requireCondition(
        Date.parse(metadata.downloadExpiresAt) > now,
        410,
        'EXPORT_DOWNLOAD_EXPIRED',
        '请重新发起导出。',
      );
      requireCondition(
        downloadToken?.length === 64 && row.payload === grant,
        403,
        'DOWNLOAD_AUTH_REQUIRED',
        '请使用原账号和此次下载凭证。',
      );
      return metadata;
    };
    return this.#result(() => {
      const metadata = authorize();
      const file = this.#files.info(metadata.childId!, 'export', exportId, metadata.sha256);
      requireCondition(
        file && file.id === exportId,
        500,
        'FILE_CORRUPT',
        '导出版本不一致，已停止下载。',
      );
      this.#files.verify(file);
      return { metadata, archive: this.#files.stream(file, authorize) };
    });
  }

  /** 身份适配器在完成成人验证后调用，家庭服务本身不接受请求正文中的成人身份。 */
  registerAdult(identity: unknown, adultId: string): FamilyResult<{ revision: number }> {
    return this.#result(() => {
      const principal = this.#principal(identity);
      requireCondition(
        /^[0-9a-f-]{36}$/.test(adultId),
        400,
        'INPUT_INVALID',
        '成人身份编号格式不正确。',
      );
      return this.ctx.storage.transactionSync(() => {
        const state = this.#owned(principal, this.#load());
        requireCondition(
          !state.adults.some((adult) => adult.id === adultId),
          409,
          'INVALID_TRANSITION',
          '该成人已经加入家庭。',
        );
        const timestamp = new Date().toISOString();
        state.adults.push({
          id: adultId,
          schemaVersion: 1,
          createdAt: timestamp,
          updatedAt: timestamp,
        });
        state.revision++;
        state.updatedAt = timestamp;
        assertFamilyContract('FamilySnapshot', state);
        this.ctx.storage.sql.exec('UPDATE family SET value=? WHERE id=1', JSON.stringify(state));
        return { revision: state.revision };
      });
    });
  }

  read(identity: unknown): FamilyResult<FamilySnapshot> {
    return this.#result(() => this.#owned(this.#principal(identity), this.#load()));
  }

  consentHistory(identity: unknown): FamilyResult<ConsentEvent[]> {
    return this.#result(() => {
      this.#owned(this.#principal(identity), this.#load());
      return this.ctx.storage.sql
        .exec<{ value: string }>(
          'SELECT value FROM family_consent_events ORDER BY rowid DESC LIMIT 100',
        )
        .toArray()
        .map((row) => JSON.parse(row.value) as ConsentEvent);
    });
  }

  checkAccess(identity: unknown, query: unknown): FamilyResult<{ revision: number }> {
    return this.#result(() => {
      const state = this.#owned(this.#principal(identity), this.#load());
      assertFamilyContract('FamilyAccessQuery', query);
      requireCondition(
        state.children.some((child) => child.id === query.childId),
        404,
        'RESOURCE_NOT_FOUND',
        '找不到儿童档案。',
      );
      // 每次处理都读取当前授权，旧任务创建时的快照不能继续授权。
      requireCondition(
        state.consents.learningRecords.granted && state.consents[query.kind].granted,
        403,
        'CONSENT_REQUIRED',
        '请先确认当前处理授权。',
      );
      return { revision: state.revision };
    });
  }

  async apply(identity: unknown, input: unknown): Promise<FamilyResult<MutationReceipt>> {
    const validated = this.#result(() => {
      const principal = this.#principal(identity);
      assertFamilyContract('FamilyCommand', input);
      return { principal, command: input };
    });
    if (!validated.ok) return validated;
    const { principal, command } = validated.value;
    const hash = await digest(canonical(command));
    // 摘要计算完成后重新在事务中读取归属和版本；并发请求不会覆盖较新的修改。
    const result = this.#result(() =>
      this.ctx.storage.transactionSync(() => this.#mutate(principal, command, hash)),
    );
    if (
      result.ok &&
      (command.action === 'deleteChild' || (command.action === 'setConsent' && !command.granted))
    ) {
      await this.#drainCourses();
      await this.#scheduleCleanup();
    }
    return result;
  }

  #mutate(principal: FamilyPrincipal, command: FamilyCommand, hash: string): MutationReceipt {
    let state = this.#load();
    if (state) this.#owned(principal, state);
    else
      requireCondition(
        command.action === 'createFamily',
        404,
        'RESOURCE_NOT_FOUND',
        '找不到家庭资料。',
      );
    const now = Date.now(),
      timestamp = new Date(now).toISOString();
    this.ctx.storage.sql.exec('DELETE FROM family_operations WHERE expires_at <= ?', now);
    const receipt = this.ctx.storage.sql
      .exec<{ request_hash: string; value: string }>(
        'SELECT request_hash, value FROM family_operations WHERE operation_id=?',
        command.operationId,
      )
      .toArray()[0];
    if (receipt) {
      requireCondition(
        receipt.request_hash === hash,
        409,
        'IDEMPOTENCY_CONFLICT',
        '同一操作编号不能提交不同内容。',
      );
      return JSON.parse(receipt.value) as MutationReceipt;
    }
    let childId: string | null = null;
    if (command.action === 'createFamily') {
      requireCondition(!state, 409, 'INVALID_TRANSITION', '家庭资料已经建立。');
      const consent = () => ({ granted: false, policyVersion: null, changedAt: null });
      state = {
        id: principal.familyId,
        schemaVersion: 2,
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        guardianDeclaredAt: null,
        adults: [
          {
            id: principal.adultId,
            schemaVersion: 1,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
        consents: { learningRecords: consent(), adultVoice: consent(), artworkSharing: consent() },
        children: [],
      };
    } else {
      state = this.#owned(principal, state);
      requireCondition(
        state.revision === command.expectedRevision,
        409,
        'REVISION_CONFLICT',
        '资料已更新，请重新读取。',
      );
      if (command.action === 'setConsent') {
        requireCondition(
          !command.granted || command.guardianDeclared,
          400,
          'GUARDIAN_REQUIRED',
          '请确认监护关系声明。',
        );
        if (command.granted) state.guardianDeclaredAt ??= timestamp;
        state.consents[command.kind] = {
          granted: command.granted,
          policyVersion: command.policyVersion,
          changedAt: timestamp,
        };
        if (!command.granted) this.#rememberDeletion(command.kind, state.id);
        if (command.kind === 'learningRecords' && !command.granted) {
          for (const child of state.children) this.#rememberDeletion('child', child.id);
          this.#accounts.queueCourses(state.id);
          this.#accounts.removeChild();
          // 撤回记录授权会同步关闭长期记录、复习、建议、分享和导出，防止旧回执重新返回资料。
          state.children = [];
          this.ctx.storage.sql.exec(
            'DELETE FROM family_approved; DELETE FROM family_learning_records;',
          );
          this.ctx.storage.sql.exec('DELETE FROM family_reviews');
          this.ctx.storage.sql.exec('DELETE FROM family_suggestions');
          this.ctx.storage.sql.exec('DELETE FROM family_shares');
          this.ctx.storage.sql.exec('DELETE FROM family_exports');
          this.ctx.storage.sql.exec('DELETE FROM family_operations');
        }
        if (command.kind === 'artworkSharing' && !command.granted)
          this.ctx.storage.sql.exec('DELETE FROM family_shares');
        const event: ConsentEvent = {
          id: crypto.randomUUID(),
          schemaVersion: 1,
          kind: command.kind,
          granted: command.granted,
          policyVersion: command.policyVersion,
          changedAt: timestamp,
          guardianDeclaredAt: command.guardianDeclared ? timestamp : null,
          revision: state.revision + 1,
        };
        this.ctx.storage.sql.exec(
          'INSERT INTO family_consent_events(id,value) VALUES(?,?)',
          event.id,
          JSON.stringify(event),
        );
      } else {
        requireCondition(
          state.consents.learningRecords.granted,
          403,
          'CONSENT_REQUIRED',
          '未授权学习记录，不能保存儿童档案。',
        );
        if (command.action === 'createChild' || command.action === 'updateChild')
          requireCondition(
            !hasContactInformation(command.profile.nickname),
            400,
            'INPUT_INVALID',
            '昵称不能包含联系方式。',
          );
        if (command.action === 'createChild') {
          childId = crypto.randomUUID();
          state.children.push({
            ...command.profile,
            id: childId,
            familyId: state.id,
            schemaVersion: 2,
            revision: 1,
            createdAt: timestamp,
            updatedAt: timestamp,
          });
        } else {
          const child = state.children.find((item) => item.id === command.childId);
          requireCondition(child, 404, 'RESOURCE_NOT_FOUND', '找不到儿童档案。');
          if (command.action === 'updateChild') {
            Object.assign(child, command.profile, {
              revision: child.revision + 1,
              updatedAt: timestamp,
            });
            childId = child.id;
          } else {
            this.#clearChildData(state.id, child.id);
            state.children = state.children.filter((item) => item.id !== child.id);
          }
        }
      }
      state.revision++;
      state.updatedAt = timestamp;
    }
    assertFamilyContract('FamilySnapshot', state);
    this.ctx.storage.sql.exec(
      'INSERT INTO family(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',
      JSON.stringify(state),
    );
    const result: MutationReceipt = { revision: state.revision, childId };
    // 回执仅保存编号及版本，不复制昵称或授权正文。过期请求仍受expectedRevision保护。
    this.ctx.storage.sql.exec(
      'INSERT INTO family_operations(operation_id,request_hash,value,expires_at) VALUES(?,?,?,?)',
      command.operationId,
      hash,
      JSON.stringify(result),
      now + 24 * 60 * 60_000,
    );
    return result;
  }
}
