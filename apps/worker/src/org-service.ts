import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { checkNarrative, type OrgMember } from '@telltale/contracts';
import { z } from 'zod';
import { HttpError, requireCondition } from './security';

const note = z
  .string()
  .trim()
  .min(5)
  .max(160)
  .transform((s) => {
    try {
      return checkNarrative(s);
    } catch {
      throw new HttpError(400, 'SERVICE_NOTE', '请先删除身份线索，仅保留问题和实际观察。');
    }
  });
const version = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9_.-]{1,39}$/i)
  .refine((s) => !/[0-9]{8,}/.test(s) || /^[a-f0-9]{40}$/i.test(s));
const train = z.strictObject({
  memberId: z.uuid(),
  ended: z.int().positive(),
  minutes: z.int().min(1).max(240),
  role: z.enum(['lead', 'assistant']),
  practice: z.enum(['absent', 'retry', 'passed']),
  attended: z.literal(true),
});
const sign = z.strictObject({ sessionId: z.uuid(), independent: z.literal(true) });
const feedback = z.strictObject({
  sessionId: z.uuid(),
  from: z.enum(['child', 'volunteer', 'partner']),
  text: note,
});
const change = z.strictObject({ id: z.uuid(), analysis: note, release: version });
const verify = z.strictObject({ id: z.uuid(), sessionId: z.uuid(), result: note });

type Lesson = {
  id: string;
  activity: string;
  owner: string;
  groupId: string;
  start: number;
  end: number;
};
type Feedback = {
  id: string;
  sessionId: string;
  origin: string;
  text: string;
  analysis: string | null;
  release: string | null;
  changed: number | null;
  retest: string | null;
  result: string | null;
  version: number;
};
function requireScope(ok: unknown): asserts ok {
  requireCondition(ok, 403, 'SERVICE_SCOPE', '无权查看或登记这条记录。');
}
function requireVersion(ok: unknown) {
  requireCondition(ok, 409, 'SERVICE_VERSION', '记录已变更或重复提交内容不一致。');
}
function digest(value: unknown) {
  return bytesToHex(sha256(utf8ToBytes(JSON.stringify(value))));
}

// 所有调用由机构对象在同一同步事务内完成，来源由部署端决定。
export class OrgService {
  constructor(
    private sql: SqlStorage,
    private source: 'pilot' | 'test' = 'test',
  ) {
    sql.exec(`CREATE TABLE IF NOT EXISTS org_training (
 org TEXT,stage TEXT,member TEXT,group_id TEXT,ended INTEGER,minutes INTEGER,role TEXT,practice TEXT,reviewer TEXT,
 PRIMARY KEY(org,stage,member,ended))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_independent (
 org TEXT,stage TEXT,lesson TEXT,teacher TEXT,reviewer TEXT,at INTEGER,PRIMARY KEY(org,stage,lesson))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_improvement (
 org TEXT,stage TEXT,id TEXT PRIMARY KEY,lesson TEXT,origin TEXT,issue TEXT,author TEXT,created INTEGER,
 fingerprint TEXT,analysis TEXT,release TEXT,changed INTEGER,reviewer TEXT,retest TEXT,result TEXT,verified INTEGER,
 version INTEGER,UNIQUE(org,stage,lesson,fingerprint))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_service_op (
 org TEXT,stage TEXT,actor TEXT,op TEXT,digest TEXT,receipt TEXT,PRIMARY KEY(org,stage,actor,op))`);
  }
  private lessons(orgId: string, groupId?: string, owner?: string) {
    return this.sql
      .exec<Lesson>(
        `SELECT c.id,c.activity_id AS activity,c.owner,c.group_id AS groupId,
 i.started AS start,c.closed_at AS end FROM org_classes c JOIN org_activities a
 ON a.org_id=c.org_id AND a.activity_id=c.activity_id JOIN impact_lessons i ON i.id=c.id
 WHERE c.org_id=? AND a.source=? AND i.review NOT IN ('demo','history')
 AND c.phase IN ('closed','cleaned') AND c.closed_at>i.started AND json_extract(c.view,'$.elapsedMs')>0
 AND (? IS NULL OR c.group_id=?) AND (? IS NULL OR c.owner=?) ORDER BY c.closed_at DESC`,
        orgId,
        this.source,
        groupId ?? null,
        groupId ?? null,
        owner ?? null,
        owner ?? null,
      )
      .toArray();
  }
  private training(orgId: string, groupId?: string, member?: string) {
    return this.sql
      .exec<{
        memberId: string;
        groupId: string;
        minutes: number;
        role: string;
        practice: string;
        ended: number;
      }>(
        `SELECT member AS memberId,group_id AS groupId,minutes,role,practice,ended FROM org_training
 WHERE org=? AND stage=? AND (? IS NULL OR group_id=?) AND (? IS NULL OR member=?) ORDER BY ended DESC`,
        orgId,
        this.source,
        groupId ?? null,
        groupId ?? null,
        member ?? null,
        member ?? null,
      )
      .toArray();
  }
  private records(orgId: string, lessons: Lesson[]) {
    const scope = new Set(lessons.map((s) => s.id));
    const independent = this.sql
      .exec<{ sessionId: string; teacher: string }>(
        `SELECT lesson AS sessionId,teacher FROM org_independent WHERE org=? AND stage=?`,
        orgId,
        this.source,
      )
      .toArray()
      .filter((row) => scope.has(row.sessionId));
    const feedback = this.sql
      .exec<Feedback>(
        `SELECT id,lesson AS sessionId,origin,issue AS text,analysis,release,changed,retest,result,version FROM org_improvement WHERE org=? AND stage=? ORDER BY created DESC`,
        orgId,
        this.source,
      )
      .toArray()
      .filter((row) => scope.has(row.sessionId));
    return { independent, feedback };
  }
  summary(orgId: string, sessionIds: string[], groupId?: string) {
    const requested = new Set(sessionIds);
    const lessons = this.lessons(orgId, groupId).filter((row) => requested.has(row.id));
    const scope = new Set(lessons.map((row) => row.id));
    const { independent, feedback } = this.records(orgId, lessons);
    const verified = new Set(
      feedback
        .filter((row) => row.retest && row.result && row.release && scope.has(row.retest))
        .map((row) => row.release),
    );
    return {
      trained: new Set(
        this.training(orgId, groupId)
          .filter((row) => row.minutes >= 45)
          .map((row) => row.memberId),
      ).size,
      independent: new Set(independent.map((row) => row.teacher)).size,
      verified: verified.size,
      pending: feedback.filter((row) => !row.result).length,
    };
  }
  execute(
    action: string,
    data: unknown,
    member: OrgMember,
    operationId: string,
    expectedVersion: number,
    now = Date.now(),
  ): unknown {
    const { orgId, memberId, role } = member;
    const admin = role === 'admin';
    const group = admin ? undefined : member.groupId;
    const actor = admin ? undefined : memberId;
    requireScope(
      this.sql
        .exec(
          'SELECT 1 FROM org_members WHERE org_id=? AND member_id=? AND role=? AND group_id=? AND revoked_at IS NULL',
          orgId,
          memberId,
          role,
          member.groupId,
        )
        .toArray().length,
    );
    const lessons = this.lessons(orgId, group, actor);
    const training = this.training(orgId, group, actor);
    const entries = this.records(orgId, lessons);
    if (action === 'service-list') {
      z.strictObject({}).parse(data);
      const volunteers = admin
        ? this.sql
            .exec(
              "SELECT member_id AS memberId, group_id AS groupId FROM org_members WHERE org_id=? AND role='volunteer' AND revoked_at IS NULL ORDER BY group_id,member_id",
              orgId,
            )
            .toArray()
        : [];
      return { source: this.source, lessons, training, volunteers, ...entries };
    }
    const op = [orgId, this.source, memberId, operationId];
    const key = digest([action, data, expectedVersion]);
    const replay = this.sql
      .exec<{ digest: string; receipt: string }>(
        'SELECT digest,receipt FROM org_service_op WHERE org=? AND stage=? AND actor=? AND op=?',
        ...op,
      )
      .toArray()[0];
    if (replay) {
      requireVersion(key === replay.digest);
      return JSON.parse(replay.receipt);
    }
    const done = (id: string, v: number) => {
      const receipt = { id, version: v };
      this.sql.exec(
        'INSERT INTO org_service_op VALUES(?,?,?,?,?,?)',
        ...op,
        key,
        JSON.stringify(receipt),
      );
      return receipt;
    };
    if (action !== 'service-feedback') requireScope(admin);
    const lesson = (id: string) => {
      const s = lessons.find((row) => row.id === id);
      requireScope(s);
      return s;
    };
    const scope = [orgId, this.source];
    if (action === 'service-train') {
      requireVersion(expectedVersion === 0);
      const d = train.parse(data);
      const trainee = this.sql
        .exec<{ groupId: string }>(
          "SELECT group_id AS groupId FROM org_members WHERE org_id=? AND member_id=? AND role='volunteer' AND revoked_at IS NULL",
          orgId,
          d.memberId,
        )
        .toArray()[0];
      requireScope(trainee);
      requireCondition(
        d.ended <= now && d.ended % 60000 === 0,
        400,
        'TRAIN_TIME',
        '请选择已结束培训的实际时间，精确到分钟。',
      );
      const prior = training.find((row) => row.memberId === d.memberId && row.ended === d.ended);
      if (prior)
        requireVersion(
          d.minutes === prior.minutes && d.practice === prior.practice && d.role === prior.role,
        );
      else
        this.sql.exec(
          'INSERT INTO org_training VALUES(?,?,?,?,?,?,?,?,?)',
          ...scope,
          d.memberId,
          trainee.groupId,
          d.ended,
          d.minutes,
          d.role,
          d.practice,
          memberId,
        );
      return done(d.memberId, 1);
    }
    if (action === 'service-independent') {
      requireVersion(expectedVersion === 0);
      const s = lesson(sign.parse(data).sessionId);
      requireCondition(
        training.some(
          (t) =>
            t.memberId === s.owner &&
            t.groupId === s.groupId &&
            t.minutes >= 45 &&
            t.practice === 'passed' &&
            t.ended <= s.start,
        ),
        409,
        'TRAIN_REQUIRED',
        '请先核实开课前的45分钟培训与模拟通过记录。',
      );
      this.sql.exec(
        'INSERT OR IGNORE INTO org_independent VALUES(?,?,?,?,?,?)',
        ...scope,
        s.id,
        s.owner,
        memberId,
        now,
      );
      return done(s.id, 1);
    }
    if (action === 'service-feedback') {
      requireVersion(expectedVersion === 0);
      const d = feedback.parse(data);
      const s = lesson(d.sessionId);
      const fingerprint = digest([
        d.from,
        d.text
          .normalize('NFKC')
          .toLowerCase()
          .replace(/[\s\p{P}]+/gu, ''),
      ]);
      const existing = this.sql
        .exec<{ id: string; version: number }>(
          'SELECT id,version FROM org_improvement WHERE org=? AND stage=? AND lesson=? AND fingerprint=?',
          ...scope,
          s.id,
          fingerprint,
        )
        .toArray()[0];
      if (existing) return done(existing.id, existing.version);
      const id = crypto.randomUUID();
      this.sql.exec(
        'INSERT INTO org_improvement(org,stage,id,lesson,origin,issue,author,created,fingerprint,version) VALUES(?,?,?,?,?,?,?,?,?,1)',
        ...scope,
        id,
        s.id,
        d.from,
        d.text,
        memberId,
        now,
        fingerprint,
      );
      return done(id, 1);
    }
    if (action === 'service-change' || action === 'service-verify') {
      const { id } = z.object({ id: z.uuid() }).parse(data);
      const row = entries.feedback.find((f) => f.id === id);
      requireScope(row);
      requireVersion(expectedVersion === row.version && !row.result);
      if (action === 'service-change') {
        const d = change.parse(data);
        requireVersion(!row.changed);
        this.sql.exec(
          'UPDATE org_improvement SET analysis=?,release=?,reviewer=?,changed=?,version=version+1 WHERE id=?',
          d.analysis,
          d.release.toLowerCase(),
          memberId,
          now,
          row.id,
        );
      } else {
        const d = verify.parse(data);
        const follow = lesson(d.sessionId),
          original = lesson(row.sessionId);
        requireCondition(
          row.changed !== null &&
            follow.activity !== original.activity &&
            follow.groupId === original.groupId &&
            follow.start > row.changed &&
            follow.start > original.end &&
            follow.end <= now,
          409,
          'RETEST_REQUIRED',
          '请选取同组在改版登记之后开展并结课的另一场活动。',
        );
        this.sql.exec(
          'UPDATE org_improvement SET retest=?,result=?,verified=?,version=version+1 WHERE id=?',
          follow.id,
          d.result,
          now,
          row.id,
        );
      }
      return done(row.id, row.version + 1);
    }
    throw new HttpError(404, 'SERVICE_ACTION', '没有这项服务记录操作。');
  }
}
