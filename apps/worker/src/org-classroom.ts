import type { OrgMember, OrgPlan, OrgSession } from '@telltale/contracts';
import { z } from 'zod';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { createClassLock, validateClassLock, type ClassroomLock } from './class-code';
import { HttpError, randomToken, requireCondition } from './security';

const code = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const pin = z.string().regex(/^\d{6}$/);
const grant = z.strictObject({
  learnerRef: code,
  purpose: z.enum(['learning', 'save', 'publish']),
  granted: z.boolean(),
  proof: code,
});
const start = z.strictObject({
  activityId: code,
  planId: z.string().min(1).max(100),
  planVersion: z.int().positive(),
  learnerRefs: z.array(code).max(5),
  pin,
});
const advance = z.strictObject({
  sessionId: z.uuid(),
  command: z.enum(['confirm', 'rotate', 'pause', 'resume', 'finish', 'clean']),
  pin: pin.optional(),
  games: z.int().min(0).max(3).optional(),
});
const record = z.strictObject({
  sessionId: z.uuid(),
  grantId: z.uuid(),
  answers: z.array(z.enum(['correct', 'wrong', 'assisted', 'missing'])).length(5),
});
const empty = z.strictObject({});
type Stored = { view: string; lock_state: string; owner: string };
type Grant = {
  grant_id: string;
  group_id: string;
  version: number;
  granted: number;
  review_at: number;
};
function allowed(ok: unknown): asserts ok {
  requireCondition(ok, 403, 'ORG_SCOPE', '无权访问，或授权已失效。');
}
function conflict(ok: unknown): asserts ok {
  requireCondition(ok, 409, 'ORG_VERSION', '操作重复或版本冲突，请重新读取。');
}
function reviewAt(now: number) {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.getTime();
}

// 所有读写在同一对象的同步事务内完成。课次视图不含学习编号、授权凭证和测评。
export class OrgClassroom {
  private readonly key: Uint8Array;
  constructor(
    private sql: SqlStorage,
    private getPlan: (m: OrgMember, id: string) => OrgPlan,
    private source: 'pilot' | 'test',
  ) {
    sql.exec('CREATE TABLE IF NOT EXISTS org_keys(id INTEGER PRIMARY KEY, secret TEXT NOT NULL)');
    sql.exec('INSERT OR IGNORE INTO org_keys VALUES(1,?)', randomToken());
    this.key = utf8ToBytes(
      sql.exec<{ secret: string }>('SELECT secret FROM org_keys WHERE id=1').one().secret,
    );
    sql.exec(`CREATE TABLE IF NOT EXISTS org_grants(
      org_id TEXT,subject TEXT,group_id TEXT,purpose TEXT,learner_ref TEXT,grant_id TEXT UNIQUE,
      granted INTEGER,proof TEXT,version INTEGER,confirmed_at INTEGER,revoked_at INTEGER,review_at INTEGER,
      PRIMARY KEY(org_id,subject,purpose))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_activities(
      org_id TEXT,activity_id TEXT,source TEXT,created_at INTEGER,PRIMARY KEY(org_id,activity_id))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_classes(
      org_id TEXT,group_id TEXT,owner TEXT,id TEXT PRIMARY KEY,activity_id TEXT,view TEXT,
      phase TEXT,lock_state TEXT,created_at INTEGER,closed_at INTEGER,
      UNIQUE(org_id,group_id,activity_id))`);
    sql.exec(
      'CREATE TABLE IF NOT EXISTS org_attendance(session_id TEXT,grant_id TEXT,answers TEXT,PRIMARY KEY(session_id,grant_id))',
    );
    sql.exec(`CREATE TABLE IF NOT EXISTS org_operations(
      owner TEXT,op TEXT,fingerprint TEXT,receipt TEXT,at INTEGER,PRIMARY KEY(owner,op))`);
  }
  private hash(s: string) {
    return bytesToHex(hmac(sha256, this.key, utf8ToBytes(s)));
  }
  private find(m: OrgMember, id: string) {
    const row = this.sql
      .exec<Stored>(
        'SELECT owner,view,lock_state FROM org_classes WHERE org_id=? AND group_id=? AND id=? AND owner=?',
        m.orgId,
        m.groupId,
        id,
        m.memberId,
      )
      .toArray()[0];
    allowed(row);
    return {
      session: JSON.parse(row.view) as OrgSession,
      lock: JSON.parse(row.lock_state) as ClassroomLock | null,
    };
  }
  locked(m: OrgMember) {
    return this.sql
      .exec<{ id: string }>(
        "SELECT id FROM org_classes WHERE org_id=? AND owner=? AND phase IN ('learning','paused') LIMIT 1",
        m.orgId,
        m.memberId,
      )
      .toArray()[0]?.id;
  }
  private right(m: OrgMember, ref: string, purpose: string) {
    const row = this.sql
      .exec<Grant>(
        'SELECT grant_id,group_id,version,granted,review_at FROM org_grants WHERE org_id=? AND subject=? AND purpose=?',
        m.orgId,
        this.hash(m.orgId + ':' + ref),
        purpose,
      )
      .toArray()[0];
    if (row) allowed(row.group_id === m.groupId);
    return row;
  }
  private consent(m: OrgMember, input: unknown, expected: number, now: number) {
    const { learnerRef, purpose, granted, proof } = grant.parse(input);
    const subject = this.hash(m.orgId + ':' + learnerRef);
    const old = this.right(m, learnerRef, purpose);
    conflict(expected === (old?.version ?? 0));
    const version = expected + 1;
    const grantId = crypto.randomUUID();
    if (old) {
      if (granted && old.granted && old.review_at > now) conflict(false);
      this.sql.exec('DELETE FROM org_attendance WHERE grant_id=?', old.grant_id);
    }
    // 撤回后不保留原编号和证明值，旧许可标识永不复用。
    this.sql.exec(
      'INSERT OR REPLACE INTO org_grants VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
      m.orgId,
      subject,
      m.groupId,
      purpose,
      granted ? learnerRef : null,
      grantId,
      Number(granted),
      granted ? proof : null,
      version,
      granted ? now : null,
      granted ? null : now,
      reviewAt(now),
    );
    return { version, granted, grantId };
  }
  private create(m: OrgMember, input: unknown, now: number) {
    const d = start.parse(input);
    const plan = this.getPlan(m, d.planId);
    conflict(plan.version === d.planVersion);
    requireCondition(
      new Set(d.learnerRefs).size === d.learnerRefs.length && d.learnerRefs.length <= plan.size,
      400,
      'ROSTER',
      '请核对学习编号和人数。',
    );
    const ids = d.learnerRefs.map((ref) => {
      const g = this.right(m, ref, 'learning');
      allowed(g?.granted && g.review_at > now);
      return g.grant_id;
    });
    conflict(
      !this.sql
        .exec(
          'SELECT 1 FROM org_classes WHERE org_id=? AND group_id=? AND activity_id=?',
          m.orgId,
          m.groupId,
          d.activityId,
        )
        .toArray().length,
    );
    const s: OrgSession = {
      sessionId: crypto.randomUUID(),
      activityId: d.activityId,
      planId: d.planId,
      planVersion: d.planVersion,
      groupId: m.groupId,
      steps: plan.steps,
      minutes: plan.minutes,
      size: plan.size,
      turn: 0,
      version: 1,
      phase: 'prepared',
      elapsedMs: 0,
      runningSince: null,
    };
    const lock = createClassLock(d.pin, s.sessionId);
    this.sql.exec(
      'INSERT OR IGNORE INTO org_activities VALUES(?,?,?,?)',
      m.orgId,
      d.activityId,
      this.source,
      now,
    );
    this.sql.exec(
      'INSERT INTO org_classes VALUES(?,?,?,?,?,?,?,?,?,NULL)',
      m.orgId,
      m.groupId,
      m.memberId,
      s.sessionId,
      d.activityId,
      JSON.stringify(s),
      s.phase,
      JSON.stringify(lock),
      now,
    );
    for (const id of ids) {
      this.sql.exec('INSERT INTO org_attendance VALUES(?,?,NULL)', s.sessionId, id);
    }
    return s;
  }
  private advance(m: OrgMember, input: unknown, expected: number, now: number) {
    const { sessionId, command, pin } = advance.parse(input);
    const { session: s, lock } = this.find(m, sessionId);
    conflict(s.version === expected && s.phase !== 'cleaned');
    const active = s.phase === 'learning';
    const paused = s.phase === 'paused';
    const accrue = () => {
      if (s.runningSince !== null) s.elapsedMs += Math.max(0, now - s.runningSince);
      s.runningSince = null;
    };
    switch (command) {
      case 'confirm':
        conflict(s.phase === 'prepared' && !this.locked(m));
        s.phase = 'learning';
        s.runningSince = now;
        this.sql.exec(
          'UPDATE org_grants SET review_at=? WHERE granted=1 AND review_at>? AND grant_id IN (SELECT grant_id FROM org_attendance WHERE session_id=?)',
          reviewAt(now),
          now,
          sessionId,
        );
        break;
      case 'rotate':
        conflict(active);
        s.turn++;
        break;
      case 'pause':
        conflict(active);
        accrue();
        s.phase = 'paused';
        break;
      case 'resume':
        conflict(paused);
        s.runningSince = now;
        s.phase = 'learning';
        break;
      case 'finish':
        conflict(active || paused);
        allowed(pin && lock);
        validateClassLock(
          lock,
          pin,
          () => {
            this.sql.exec(
              'UPDATE org_classes SET lock_state=? WHERE id=?',
              JSON.stringify(lock),
              sessionId,
            );
          },
          now,
        );
        accrue();
        s.phase = 'closed';
        break;
      case 'clean':
        conflict(s.phase === 'closed' || s.phase === 'prepared');
        if (s.phase === 'prepared') {
          s.cancelled = true;
          this.sql.exec('DELETE FROM org_attendance WHERE session_id=?', sessionId);
        }
        delete s.steps;
        s.phase = 'cleaned';
        break;
    }
    s.version++;
    this.sql.exec(
      'UPDATE org_classes SET view=?,phase=?,lock_state=?,closed_at=COALESCE(closed_at,?) WHERE id=?',
      JSON.stringify(s),
      s.phase,
      s.phase === 'closed' || s.phase === 'cleaned' ? 'null' : JSON.stringify(lock),
      s.phase === 'closed' || s.phase === 'cleaned' ? now : null,
      sessionId,
    );
    return s;
  }

  // 仅能为本课有效的授权写后测。恢复通道也必须匹配当前授权和存活的出席行。
  restore(m: OrgMember, input: unknown, now = Date.now()) {
    const d = record.parse(input);
    const { session } = this.find(m, d.sessionId);
    conflict(session.phase === 'closed' || session.phase === 'cleaned');
    const g = this.sql
      .exec(
        "SELECT 1 FROM org_grants WHERE org_id=? AND group_id=? AND grant_id=? AND purpose='learning' AND granted=1 AND review_at>?",
        m.orgId,
        m.groupId,
        d.grantId,
        now,
      )
      .toArray();
    allowed(g.length);
    const result = this.sql.exec(
      'UPDATE org_attendance SET answers=? WHERE session_id=? AND grant_id=? AND answers IS NULL',
      JSON.stringify(d.answers),
      d.sessionId,
      d.grantId,
    );
    conflict(result.rowsWritten === 1);
    return { version: 1 };
  }

  execute(
    action: string,
    input: unknown,
    m: OrgMember,
    op: string,
    expected: number,
    now = Date.now(),
  ) {
    allowed(m.role === 'volunteer');
    const locked = this.locked(m);
    if (locked) {
      allowed(
        action === 'sessions' ||
          ((action === 'session' || action === 'advance') &&
            (input as { sessionId?: string } | null)?.sessionId === locked),
      );
    }
    if (action === 'sessions') {
      empty.parse(input);
      const rows = this.sql
        .exec<{ view: string }>(
          "SELECT view FROM org_classes WHERE org_id=? AND group_id=? AND owner=? AND phase!='cleaned' AND (? IS NULL OR id=?) ORDER BY created_at DESC LIMIT 50",
          m.orgId,
          m.groupId,
          m.memberId,
          locked ?? null,
          locked ?? null,
        )
        .toArray();
      return { sessions: rows.map((r) => JSON.parse(r.view) as OrgSession) };
    }
    if (action === 'session') {
      const { sessionId } = z.strictObject({ sessionId: z.uuid() }).parse(input);
      return this.find(m, sessionId).session;
    }
    if (action === 'consents') {
      empty.parse(input);
      const rows = this.sql
        .exec<{
          learnerRef: string;
          purpose: string;
          granted: number;
          version: number;
          grantId: string;
          reviewAt: number;
        }>(
          'SELECT learner_ref AS learnerRef,purpose,granted,version,grant_id AS grantId,review_at AS reviewAt FROM org_grants WHERE org_id=? AND group_id=? AND granted=1 AND review_at>?',
          m.orgId,
          m.groupId,
          now,
        )
        .toArray();
      return { items: rows.map((r) => ({ ...r, granted: r.reviewAt > now })) };
    }
    if (action === 'authorization') {
      const { learnerRef, purpose } = grant.pick({ learnerRef: true, purpose: true }).parse(input);
      return { version: this.right(m, learnerRef, purpose)?.version ?? 0 };
    }
    if (action === 'evidence' || action === 'posttest') {
      const { grantId } =
        action === 'posttest'
          ? record.parse(input)
          : z.strictObject({ grantId: z.uuid() }).parse(input);
      allowed(
        this.sql
          .exec(
            "SELECT 1 FROM org_grants WHERE org_id=? AND group_id=? AND grant_id=? AND purpose='learning' AND granted=1 AND review_at>?",
            m.orgId,
            m.groupId,
            grantId,
            now,
          )
          .toArray().length,
      );
      if (action === 'evidence')
        return {
          items: this.sql
            .exec<{ sessionId: string; answers: string }>(
              'SELECT session_id AS sessionId,answers FROM org_attendance WHERE grant_id=? AND answers IS NOT NULL',
              grantId,
            )
            .toArray()
            .map((r) => ({ ...r, answers: JSON.parse(r.answers) })),
        };
    }
    const fingerprint = this.hash(JSON.stringify([action, input, expected]));
    const prior = this.sql
      .exec<{ fingerprint: string; receipt: string }>(
        'SELECT fingerprint,receipt FROM org_operations WHERE owner=? AND op=?',
        m.memberId,
        op,
      )
      .toArray()[0];
    if (prior) {
      conflict(prior.fingerprint === fingerprint);
      const receipt = JSON.parse(prior.receipt);
      return receipt.sessionId ? this.find(m, receipt.sessionId).session : receipt;
    }
    let result;
    switch (action) {
      case 'start':
        conflict(expected === 0);
        result = this.create(m, input, now);
        break;
      case 'advance':
        result = this.advance(m, input, expected, now);
        break;
      case 'consent':
        result = this.consent(m, input, expected, now);
        break;
      case 'posttest':
        conflict(expected === 0);
        result = this.restore(m, input, now);
        break;
      default:
        throw new HttpError(404, 'ORG_ACTION', '未找到该操作。');
    }
    const receipt = 'sessionId' in result ? { sessionId: result.sessionId } : result;
    this.sql.exec(
      'INSERT INTO org_operations VALUES(?,?,?,?,?)',
      m.memberId,
      op,
      fingerprint,
      JSON.stringify(receipt),
      now,
    );
    return result;
  }
}
