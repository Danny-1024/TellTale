import { hmac } from '@noble/hashes/hmac.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { OrgMember } from '@telltale/contracts';
import { z } from 'zod';
import { equalToken, randomToken, requireCondition, HttpError } from './security';

const MINUTE = 60_000;
const INVITE_LIFETIME = 15 * MINUTE;
const SESSION_LIFETIME = 4 * 60 * MINUTE;
const scope = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const adminInput = z.strictObject({
  orgId: scope,
  secret: z.string().min(1).max(512),
  otp: z.string().regex(/^\d{6}$/),
});
const inviteInput = z.strictObject({ groupId: scope });
const redeemInput = z.strictObject({ inviteCode: z.string().regex(/^TI-[a-f0-9]{64}$/) });
const loginInput = z.strictObject({ loginCode: z.string().regex(/^TV-[a-f0-9]{64}$/) });
const revokeInput = z.strictObject({ memberId: z.uuid() });
const noArgs = z.strictObject({});

type IdentityEnv = { ORG_ADMIN_SECRET?: string; ORG_TOTP_SECRET?: string };
type MemberRow = {
  orgId: string;
  memberId: string;
  role: 'admin' | 'volunteer';
  groupId: string;
};
const fields = 'm.org_id AS orgId,m.member_id AS memberId,m.role,m.group_id AS groupId';

function parse<T>(schema: z.ZodType<T>, data: unknown) {
  const result = schema.safeParse(data);
  requireCondition(result.success, 400, 'ORG_INPUT', '请检查机构操作参数。');
  return result.data;
}

function hash(value: string) {
  return bytesToHex(sha256(utf8ToBytes(value)));
}

// 兼容标准验证器的六位动态码。密钥由部署者在带外分发，应用不提供查询入口。
function totp(secret: string, counter: number) {
  const key = new Uint8Array(20);
  let bits = 0;
  let pending = 0;
  let position = 0;
  for (const ch of secret) {
    pending = (pending << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      key[position++] = pending >>> bits;
    }
  }
  const input = new Uint8Array(8);
  new DataView(input.buffer).setBigUint64(0, BigInt(counter));
  const mac = hmac(sha1, key, input);
  const offset = mac[mac.length - 1]! & 15;
  const code = new DataView(mac.buffer, mac.byteOffset).getUint32(offset) & 0x7fffffff;
  return String(code % 1_000_000).padStart(6, '0');
}

/**
 * 在同一个机构对象中串行执行。调用者用 transactionSync 包裹一条命令，
 * 身份检查全程不 await。邀请、个人码及会话使用不同命名空间，数据库只保存摘要。
 */
export class OrgIdentity {
  constructor(
    private readonly sql: SqlStorage,
    private readonly env: IdentityEnv,
  ) {
    sql.exec(`
      CREATE TABLE IF NOT EXISTS institutions(org_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS org_members(
        org_id TEXT NOT NULL, member_id TEXT NOT NULL, role TEXT NOT NULL,
        group_id TEXT NOT NULL, login_hash TEXT UNIQUE, revoked_at INTEGER,
        PRIMARY KEY(org_id,member_id),
        CHECK ((role='admin' AND group_id='') OR (role='volunteer' AND group_id<>''))
      );
      CREATE UNIQUE INDEX IF NOT EXISTS org_admin ON org_members(org_id) WHERE role='admin';
      CREATE TABLE IF NOT EXISTS org_invites(
        digest TEXT PRIMARY KEY,org_id TEXT NOT NULL,issuer TEXT NOT NULL,
        group_id TEXT NOT NULL,expires_at INTEGER NOT NULL,redeemed_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS org_invites_expiry ON org_invites(expires_at);
      CREATE TABLE IF NOT EXISTS org_logins(
        digest TEXT PRIMARY KEY,org_id TEXT NOT NULL,member_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,config_hash TEXT
      );
      CREATE INDEX IF NOT EXISTS org_login_member ON org_logins(org_id,member_id);
      CREATE INDEX IF NOT EXISTS org_login_expiry ON org_logins(expires_at);
      CREATE TABLE IF NOT EXISTS org_admin_counter(factor TEXT PRIMARY KEY,tick INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS org_attempts(
        bucket TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS org_attempt_expiry ON org_attempts(expires_at);
      CREATE TABLE IF NOT EXISTS org_identity_log(
        org_id TEXT NOT NULL,member_id TEXT NOT NULL,event TEXT NOT NULL,
        subject TEXT NOT NULL,occurred_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS org_event_time ON org_identity_log(org_id,occurred_at);
      CREATE TABLE IF NOT EXISTS org_identity_receipts(
        org_id TEXT NOT NULL,member_id TEXT NOT NULL,operation_id TEXT NOT NULL,
        fingerprint TEXT NOT NULL,PRIMARY KEY(org_id,member_id,operation_id)
      );
    `);
  }

  private event(actor: OrgMember, event: string, subject = '') {
    this.sql.exec(
      'INSERT INTO org_identity_log VALUES(?,?,?,?,?)',
      actor.orgId,
      actor.memberId,
      event,
      subject,
      Date.now(),
    );
  }

  private authenticate(action: string, ip: string, now: number) {
    this.sql.exec('DELETE FROM org_attempts WHERE expires_at<=?', now);
    this.sql.exec('DELETE FROM org_logins WHERE expires_at<=?', now);
    this.sql.exec('DELETE FROM org_invites WHERE expires_at<=?', now);
    const bucket = hash(action + ':' + ip);
    const { attempts } = this.sql
      .exec<{ attempts: number }>(
        `INSERT INTO org_attempts VALUES(?,?,1)
      ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`,
        bucket,
        now + 5 * MINUTE,
      )
      .one();
    requireCondition(
      attempts <= (action === 'admin' ? 8 : 30),
      429,
      'ORG_RATE_LIMIT',
      '操作过于频繁，请稍后重试。',
    );
  }

  private adminFingerprint() {
    const { ORG_ADMIN_SECRET: secret, ORG_TOTP_SECRET: seed } = this.env;
    return secret &&
      secret.length >= 32 &&
      secret.length <= 512 &&
      seed &&
      /^[A-Z2-7]{32}$/.test(seed) &&
      seed !== secret
      ? hash(JSON.stringify([secret, seed]))
      : null;
  }

  private login(member: OrgMember, now: number) {
    const token = randomToken();
    this.sql.exec(
      'INSERT INTO org_logins VALUES(?,?,?,?,?)',
      hash(token),
      member.orgId,
      member.memberId,
      now + (member.role === 'admin' ? 15 * MINUTE : SESSION_LIFETIME),
      member.role === 'admin' ? this.adminFingerprint() : null,
    );
    this.event(member, 'login');
    return { token, member };
  }

  require(token: string): OrgMember {
    const row = this.sql
      .exec<MemberRow & { config_hash: string | null }>(
        `SELECT ${fields},s.config_hash FROM org_logins s JOIN org_members m
        ON s.org_id=m.org_id AND s.member_id=m.member_id
        WHERE s.digest=? AND s.expires_at>? AND m.revoked_at IS NULL`,
        hash(token),
        Date.now(),
      )
      .toArray()[0];
    requireCondition(
      row &&
        (row.role !== 'admin' || (row.config_hash && row.config_hash === this.adminFingerprint())),
      401,
      'ORG_SESSION',
      '请重新登录机构工作台。',
    );
    const { orgId, memberId, groupId, role } = row;
    return { orgId, memberId, groupId, role };
  }

  active(member: OrgMember): boolean {
    return (
      this.sql
        .exec(
          'SELECT 1 FROM org_members WHERE org_id=? AND member_id=? AND role=? AND group_id=? AND revoked_at IS NULL',
          member.orgId,
          member.memberId,
          member.role,
          member.groupId,
        )
        .toArray().length === 1
    );
  }

  private manage(
    actor: OrgMember,
    action: 'invite' | 'revoke',
    data: unknown,
    operationId: string,
    now: number,
  ) {
    const op = parse(z.uuid(), operationId);
    const target =
      action === 'invite' ? parse(inviteInput, data).groupId : parse(revokeInput, data).memberId;
    const fingerprint = hash(JSON.stringify([action, target]));
    const keys = [actor.orgId, actor.memberId, op];
    const prior = this.sql
      .exec<{ fingerprint: string }>(
        'SELECT fingerprint FROM org_identity_receipts WHERE org_id=? AND member_id=? AND operation_id=?',
        ...keys,
      )
      .toArray()[0];
    requireCondition(
      !prior || prior.fingerprint === fingerprint,
      409,
      'ORG_VERSION',
      '操作编号已使用，请重新读取。',
    );

    let receipt;
    if (action === 'invite') {
      // 用用途隔离的服务端密钥派生可重放的随机邀请，数据库不留明文。
      const value = hmac(
        sha256,
        utf8ToBytes(this.env.ORG_ADMIN_SECRET!),
        utf8ToBytes(JSON.stringify(['org-invite-v1', ...keys])),
      );
      const inviteCode = 'TI-' + bytesToHex(value);
      const digest = hash(inviteCode);
      if (prior) {
        const invite = this.sql
          .exec<{ expires_at: number }>(
            `SELECT expires_at FROM org_invites WHERE digest=? AND org_id=? AND issuer=? AND group_id=?
           AND redeemed_at IS NULL AND expires_at>?`,
            digest,
            actor.orgId,
            actor.memberId,
            target,
            now,
          )
          .toArray()[0];
        requireCondition(invite, 409, 'ORG_INVITE_USED', '邀请已失效，请重新签发。');
        return { inviteCode, expiresAt: invite.expires_at };
      }
      const expiresAt = now + INVITE_LIFETIME;
      this.sql.exec(
        'INSERT INTO org_invites VALUES(?,?,?,?,?,NULL)',
        digest,
        actor.orgId,
        actor.memberId,
        target,
        expiresAt,
      );
      receipt = { inviteCode, expiresAt };
    } else {
      if (prior) return { ok: true };
      const changed = this.sql.exec(
        `UPDATE org_members SET revoked_at=?,login_hash=NULL
        WHERE org_id=? AND member_id=? AND role='volunteer' AND revoked_at IS NULL RETURNING member_id`,
        now,
        actor.orgId,
        target,
      );
      requireCondition(changed.toArray().length === 1, 403, 'ORG_MEMBER', '无权操作此成员。');
      this.sql.exec('DELETE FROM org_logins WHERE org_id=? AND member_id=?', actor.orgId, target);
      receipt = { ok: true };
    }
    this.sql.exec('INSERT INTO org_identity_receipts VALUES(?,?,?,?)', ...keys, fingerprint);
    this.event(actor, action, target);
    return receipt;
  }

  execute(action: string, data: unknown, token: string, ip: string, operationId: string): unknown {
    const now = Date.now();
    if (['admin', 'redeem', 'login'].includes(action)) this.authenticate(action, ip, now);
    if (action === 'admin') {
      const { orgId, secret, otp } = parse(adminInput, data);
      const seed = this.env.ORG_TOTP_SECRET;
      requireCondition(seed && this.adminFingerprint(), 503, 'ORG_SETUP', '机构管理验证尚未配置。');
      const tick = Math.floor(now / 30_000);
      const validOtp = equalToken(totp(seed, tick), otp);
      requireCondition(
        equalToken(hash(secret), hash(this.env.ORG_ADMIN_SECRET!)) && validOtp,
        401,
        'ORG_ADMIN',
        '请检查管理员凭据和当前动态码。',
      );
      // 同一管理凭据可选择不同机构，动态码也必须跨机构只使用一次。
      const claim = this.sql.exec(
        `INSERT INTO org_admin_counter VALUES(?,?) ON CONFLICT(factor)
          DO UPDATE SET tick=excluded.tick WHERE excluded.tick>tick RETURNING tick`,
        hash(seed),
        tick,
      );
      requireCondition(
        claim.toArray().length === 1,
        401,
        'ORG_ADMIN',
        '请检查管理员凭据和当前动态码。',
      );
      this.sql.exec('INSERT OR IGNORE INTO institutions VALUES(?,?)', orgId, now);
      this.sql.exec(
        "INSERT OR IGNORE INTO org_members VALUES(?,?,'admin','',NULL,NULL)",
        orgId,
        crypto.randomUUID(),
      );
      const member = this.sql
        .exec<MemberRow>(
          `SELECT ${fields} FROM org_members m WHERE org_id=? AND role='admin' AND revoked_at IS NULL`,
          orgId,
        )
        .one();
      return this.login(member, now);
    }
    if (action === 'redeem') {
      const { inviteCode } = parse(redeemInput, data);
      const invite = this.sql
        .exec<{ orgId: string; groupId: string; issuer: string }>(
          `UPDATE org_invites SET redeemed_at=? WHERE digest=? AND redeemed_at IS NULL AND expires_at>?
        RETURNING org_id AS orgId,group_id AS groupId,issuer`,
          now,
          hash(inviteCode),
          now,
        )
        .toArray()[0];
      requireCondition(invite, 401, 'ORG_INVITE', '邀请无效、已使用或已过期。');
      const member: OrgMember = {
        orgId: invite.orgId,
        memberId: crypto.randomUUID(),
        role: 'volunteer',
        groupId: invite.groupId,
      };
      const loginCode = 'TV-' + randomToken();
      this.sql.exec(
        "INSERT INTO org_members VALUES(?,?,'volunteer',?,?,NULL)",
        member.orgId,
        member.memberId,
        member.groupId,
        hash(loginCode),
      );
      this.event(member, 'redeem', invite.issuer);
      return { ...this.login(member, now), loginCode };
    }
    if (action === 'login') {
      const { loginCode } = parse(loginInput, data);
      const member = this.sql
        .exec<MemberRow>(
          `SELECT ${fields} FROM org_members m WHERE login_hash=? AND role='volunteer' AND revoked_at IS NULL`,
          hash(loginCode),
        )
        .toArray()[0];
      requireCondition(member, 401, 'ORG_LOGIN', '个人登录码无效或已失效。');
      return this.login(member, now);
    }
    const actor = this.require(token);
    if (action === 'logout') {
      parse(noArgs, data);
      this.sql.exec('DELETE FROM org_logins WHERE digest=?', hash(token));
      this.event(actor, 'logout');
      return { ok: true };
    }
    requireCondition(actor.role === 'admin', 403, 'ORG_ADMIN_REQUIRED', '需要管理员验证。');
    if (action === 'audit') {
      parse(noArgs, data);
      return {
        entries: this.sql
          .exec(
            `SELECT member_id AS memberId,event,subject,occurred_at AS occurredAt
         FROM org_identity_log WHERE org_id=? ORDER BY occurred_at DESC,rowid DESC LIMIT 100`,
            actor.orgId,
          )
          .toArray(),
      };
    }
    if (action === 'invite' || action === 'revoke')
      return this.manage(actor, action, data, operationId, now);
    if (action === 'members') {
      parse(noArgs, data);
      return {
        members: this.sql
          .exec<MemberRow>(
            `SELECT ${fields} FROM org_members m WHERE org_id=? AND revoked_at IS NULL ORDER BY role,group_id,member_id`,
            actor.orgId,
          )
          .toArray(),
      };
    }
    throw new HttpError(400, 'ORG_ACTION', '不支持此机构操作。');
  }
}
