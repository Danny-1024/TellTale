import type { FamilyPrincipal } from '@telltale/contracts/family';
import { equalToken, requireCondition } from './security';

export const SESSION_SECONDS = 7 * 24 * 3600;
export const INVITE_SECONDS = 15 * 60;
const DAY = 86400000;

export interface LoginRequest {
  kind: 'register' | 'join' | 'login';
  familyId: string;
  credential: string;
  newCredential: string;
  sessionHash: string;
  csrf: string;
}
export interface AccountSession {
  principal: FamilyPrincipal;
  sessionHash: string;
  csrf: string;
  expiresAt: number;
  courseId: string | null;
  childId: string | null;
}
type Entry = {
  adult_id: string;
  csrf: string;
  expires: number;
  course_id: string | null;
  child_id: string | null;
  mode: 'adult' | 'child';
};

/** 成人登录码、邀请和会话分表，只存随机凭据的摘要。所有写入与家庭归属变更共用一个 SQLite 事务。 */
export class FamilyAccounts {
  constructor(private sql: SqlStorage) {
    sql.exec(`
      CREATE TABLE IF NOT EXISTS adult_credentials (adult_id TEXT PRIMARY KEY, digest TEXT UNIQUE NOT NULL);
      CREATE TABLE IF NOT EXISTS adult_invitations (digest TEXT PRIMARY KEY, issuer TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS adult_sessions (
        digest TEXT PRIMARY KEY, adult_id TEXT NOT NULL, csrf TEXT NOT NULL, expires INTEGER NOT NULL,
        idle INTEGER NOT NULL, mode TEXT NOT NULL DEFAULT 'adult', course_id TEXT, child_id TEXT,
        view_hash TEXT, view_child TEXT, view_expires INTEGER
      );
      CREATE INDEX IF NOT EXISTS adult_sessions_by_member ON adult_sessions(adult_id);
      CREATE TABLE IF NOT EXISTS family_pending_courses(course_id TEXT PRIMARY KEY, family_id TEXT NOT NULL,queued_at INTEGER NOT NULL);
    `);
  }
  cleanup(now = Date.now()) {
    this.sql.exec('DELETE FROM adult_sessions WHERE expires<=? OR idle<=?', now, now);
    this.sql.exec('DELETE FROM adult_invitations WHERE expires<=?', now);
  }
  login(input: LoginRequest, create: (principal: FamilyPrincipal, issuer?: string) => void) {
    const now = Date.now();
    this.cleanup(now);
    let adultId: string;
    if (input.kind === 'login') {
      const row = this.sql
        .exec<{ adult_id: string }>(
          'SELECT adult_id FROM adult_credentials WHERE digest=?',
          input.credential,
        )
        .toArray()[0];
      requireCondition(row, 401, 'LOGIN_INVALID', '登录码不正确或已经失效。');
      adultId = row.adult_id;
    } else {
      let issuer: string | undefined;
      if (input.kind === 'join') {
        const invite = this.sql
          .exec<{ issuer: string }>(
            'SELECT issuer FROM adult_invitations WHERE digest=? AND expires>?',
            input.credential,
            now,
          )
          .toArray()[0];
        requireCondition(invite, 401, 'INVITE_EXPIRED', '邀请码无效、已使用或已过期。');
        issuer = invite.issuer;
        this.sql.exec('DELETE FROM adult_invitations WHERE digest=?', input.credential);
      }
      adultId = crypto.randomUUID();
      create({ familyId: input.familyId, adultId, mode: 'adult' }, issuer);
      this.sql.exec('INSERT INTO adult_credentials VALUES(?,?)', adultId, input.newCredential);
    }
    const expiresAt = now + SESSION_SECONDS * 1000;
    this.sql.exec(
      'INSERT INTO adult_sessions(digest,adult_id,csrf,expires,idle) VALUES(?,?,?,?,?)',
      input.sessionHash,
      adultId,
      input.csrf,
      expiresAt,
      now + DAY,
    );
    return this.session(input.familyId, input.sessionHash);
  }
  session(familyId: string, sessionHash: string): AccountSession {
    const now = Date.now();
    const row = this.sql
      .exec<Entry>(
        'SELECT adult_id,csrf,expires,mode,course_id,child_id FROM adult_sessions WHERE digest=? AND idle>? AND expires>?',
        sessionHash,
        now,
        now,
      )
      .toArray()[0];
    requireCondition(row, 401, 'SESSION_EXPIRED', '请重新登录家庭。');
    this.sql.exec('UPDATE adult_sessions SET idle=? WHERE digest=?', now + DAY, sessionHash);
    return {
      principal: { familyId, adultId: row.adult_id, mode: row.mode },
      sessionHash,
      csrf: row.csrf,
      expiresAt: row.expires,
      courseId: row.course_id,
      childId: row.child_id,
    };
  }
  checkKey(session: AccountSession, credential: string) {
    const current = this.sql
      .exec<{ digest: string }>(
        'SELECT digest FROM adult_credentials WHERE adult_id=?',
        session.principal.adultId,
      )
      .toArray()[0];
    requireCondition(
      current && equalToken(current.digest, credential),
      403,
      'REVERIFY_REQUIRED',
      '请使用当前成人的个人登录码再次验证。',
    );
  }
  invite(session: AccountSession, tokenHash: string) {
    // 一名成人同时只有一个有效邀请。重新签发和手动撤销均立即停用上一份。
    this.sql.exec('DELETE FROM adult_invitations WHERE issuer=?', session.principal.adultId);
    if (tokenHash)
      this.sql.exec(
        'INSERT INTO adult_invitations VALUES(?,?,?)',
        tokenHash,
        session.principal.adultId,
        Date.now() + INVITE_SECONDS * 1000,
      );
  }
  // 撤销操作先在同一事务登记待清理的课堂。正常结课由课堂对象自身处理，无需再次排队。
  queueCourses(
    familyId: string,
    selection: { adult?: string; child?: string; session?: string } = {},
  ) {
    this.sql.exec(
      `INSERT OR IGNORE INTO family_pending_courses
      SELECT course_id,?,? FROM adult_sessions WHERE course_id IS NOT NULL
      AND (? IS NULL OR adult_id=?) AND (? IS NULL OR child_id=?) AND (? IS NULL OR digest=?)`,
      familyId,
      Date.now(),
      selection.adult ?? null,
      selection.adult ?? null,
      selection.child ?? null,
      selection.child ?? null,
      selection.session ?? null,
      selection.session ?? null,
    );
  }
  removeAdult(adultId: string) {
    this.sql.exec('DELETE FROM adult_sessions WHERE adult_id=?', adultId);
    this.sql.exec('DELETE FROM adult_credentials WHERE adult_id=?', adultId);
    this.sql.exec('DELETE FROM adult_invitations WHERE issuer=?', adultId);
  }
  logout(sessionHash: string) {
    this.sql.exec('DELETE FROM adult_sessions WHERE digest=?', sessionHash);
  }
  grantView(sessionHash: string, childId: string, viewHash: string) {
    this.sql.exec(
      'UPDATE adult_sessions SET view_hash=?, view_child=?, view_expires=? WHERE digest=?',
      viewHash,
      childId,
      Date.now() + 600000,
      sessionHash,
    );
  }
  requireView(sessionHash: string, childId: string, viewHash: string) {
    requireCondition(
      viewHash &&
        this.sql
          .exec(
            "SELECT 1 FROM adult_sessions WHERE digest=? AND mode='adult' AND view_hash=? AND view_child=? AND view_expires>?",
            sessionHash,
            viewHash,
            childId,
            Date.now(),
          )
          .toArray().length,
      403,
      'RECORD_VIEW_REQUIRED',
      '请再次验证后查看本儿童的记录。',
    );
  }
  bindCourse(sessionHash: string, courseId: string, childId: string) {
    // 两个标签同时开课时只有第一个绑定成功，不能用新档案覆盖仍在准备的课堂。
    const result = this.sql.exec(
      "UPDATE adult_sessions SET course_id=?,child_id=?,view_hash=NULL,view_child=NULL,view_expires=NULL WHERE digest=? AND mode='adult' AND course_id IS NULL",
      courseId,
      childId,
      sessionHash,
    );
    requireCondition(
      result.rowsWritten === 1,
      409,
      'COURSE_ACTIVE',
      '请先回到当前课堂并结束本课，然后再切换档案。',
    );
  }
  releaseCourse(sessionHash: string, courseId: string) {
    // 必须匹配旧课堂编号。迟到的闹钟不能清除新课堂，过期的儿童页也不能自动升级为成人页。
    this.sql.exec(
      "DELETE FROM adult_sessions WHERE digest=? AND course_id=? AND mode='child'",
      sessionHash,
      courseId,
    );
    this.sql.exec(
      "UPDATE adult_sessions SET course_id=NULL,child_id=NULL WHERE digest=? AND course_id=? AND mode='adult'",
      sessionHash,
      courseId,
    );
  }
  setMode(sessionHash: string, courseId: string, mode: 'adult' | 'child') {
    const result = this.sql.exec(
      'UPDATE adult_sessions SET mode=?,view_hash=NULL,view_child=NULL,view_expires=NULL WHERE digest=? AND course_id=? AND idle>? AND expires>?',
      mode,
      sessionHash,
      courseId,
      Date.now(),
      Date.now(),
    );
    requireCondition(result.rowsWritten === 1, 401, 'SESSION_EXPIRED', '家庭课堂已过期。');
  }
  removeChild(childId?: string) {
    // 记录视图和正在准备的课程可能对应不同儿童，分别清除匹配的权限。
    this.sql.exec(
      "UPDATE adult_sessions SET child_id=NULL,course_id=NULL WHERE mode='adult' AND (? IS NULL OR child_id=?)",
      childId ?? null,
      childId ?? null,
    );
    this.sql.exec(
      "UPDATE adult_sessions SET view_hash=NULL,view_child=NULL,view_expires=NULL WHERE mode='adult' AND (? IS NULL OR view_child=?)",
      childId ?? null,
      childId ?? null,
    );
    // 学习中撤回授权时直接注销儿童会话，不能让儿童自动获得成人权限。
    this.sql.exec(
      "DELETE FROM adult_sessions WHERE mode='child' AND (? IS NULL OR child_id=?)",
      childId ?? null,
      childId ?? null,
    );
  }
  removeAll() {
    this.sql.exec(
      'DELETE FROM adult_credentials; DELETE FROM adult_invitations; DELETE FROM adult_sessions;',
    );
  }
}
