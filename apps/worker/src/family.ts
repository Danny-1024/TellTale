import { DurableObject } from 'cloudflare:workers';
import { hasContactInformation } from '@telltale/contracts';
import {
  assertFamilyContract,
  FamilyContractValidationError,
  validateFamilyContract,
} from '@telltale/contracts/family';
import type { FamilyPrincipal, FamilySnapshot, FamilyCommand } from '@telltale/contracts/family';
import { digest, HttpError, requireCondition } from './security';

export type FamilyResult<T> =
  { ok: true; value: T } | { ok: false; error: { status: number; code: string; message: string } };
export interface MutationReceipt {
  revision: number;
  childId: string | null;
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
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS family (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS family_operations (
        operation_id TEXT PRIMARY KEY, request_hash TEXT NOT NULL, value TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_consent_events (
        id TEXT PRIMARY KEY, value TEXT NOT NULL
      );
    `);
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
    const value: unknown = JSON.parse(row.value);
    if (!validateFamilyContract('FamilySnapshot', value)) throw new Error('家庭持久资料合同损坏。');
    return value;
  }

  #owned(principal: FamilyPrincipal, state: FamilySnapshot | null): FamilySnapshot {
    requireCondition(
      state && state.id === principal.familyId && state.adultId === principal.adultId,
      404,
      'RESOURCE_NOT_FOUND',
      '找不到家庭资料。',
    );
    return state;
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
    return this.#result(() =>
      this.ctx.storage.transactionSync(() => this.#mutate(principal, command, hash)),
    );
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
        adultId: principal.adultId,
        schemaVersion: 1,
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        guardianDeclaredAt: null,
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
        if (command.kind === 'learningRecords' && !command.granted) {
          // 此阶段只有档案数据；同步清理档案及旧回执，防止重试重新返回已撤回的资料。
          state.children = [];
          this.ctx.storage.sql.exec('DELETE FROM family_operations');
        }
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
            adultId: state.adultId,
            schemaVersion: 1,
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
            state.children = state.children.filter((item) => item.id !== child.id);
            this.ctx.storage.sql.exec('DELETE FROM family_operations');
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
