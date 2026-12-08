import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import { OrgIdentity } from '../apps/worker/src/org-identity.ts';
import { HttpError } from '../apps/worker/src/security.ts';

// RFC 6238 附录 B 的两条相邻时间向量，截取六位。仅用于隔离的内存数据库。
const first = 1_111_111_109_000;
const next = 1_111_111_111_000;
const seed = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const secret = crypto.randomUUID();
const adminA = { orgId: 'org-a', secret, otp: '081804' };
const adminB = { orgId: 'org-b', secret, otp: '050471' };
function fixture(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date'], now: first });
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  // 复用真实 SQLite 语句，适配 DO 同步游标。HTTP 和事务边界另在 workerd 验证。
  const sql = {
    exec(query: string, ...args: (string | number | null)[]) {
      if (query.trim().startsWith('CREATE')) return db.exec(query);
      const stmt = db.prepare(query);
      if (!stmt.columns().length) return { rowsWritten: stmt.run(...args).changes };
      const rows = stmt.all(...args).map((row) => ({ ...row }));
      return {
        toArray: () => rows,
        one: () => {
          assert.equal(rows.length, 1);
          return rows[0];
        },
      };
    },
  } as unknown as ConstructorParameters<typeof OrgIdentity>[0];
  const env = { ORG_ADMIN_SECRET: secret, ORG_TOTP_SECRET: seed };
  const auth = new OrgIdentity(sql, env);
  function call(action: string, data: unknown = {}, token = '', op: string = crypto.randomUUID()) {
    return auth.execute(action, data, token, 'test', op) as {
      member: ReturnType<OrgIdentity['require']>;
      members: ReturnType<OrgIdentity['require']>[];
      loginCode: string;
      inviteCode: string;
      token: string;
      expiresAt: number;
      entries: { event: string; subject: string }[];
    };
  }
  return { db, env, auth, call };
}

function denied(fn: () => unknown, status: number) {
  assert.throws(fn, (e) => e instanceof HttpError && e.status === status);
}

test('管理员须通过独立动态验证，不能跨机构重用，轮换后原会话失效', (t) => {
  const { db, call, auth, env } = fixture(t);
  denied(() => call('admin', { ...adminA, secret: crypto.randomUUID() }), 401);
  denied(() => call('admin', { ...adminA, otp: '050471' }), 401);
  denied(() => call('admin', { secret, orgId: 'org-a' }), 400);
  assert.equal(db.prepare('SELECT count(*) AS n FROM institutions').get()!.n, 0);
  const a = call('admin', adminA);
  denied(() => call('admin', { ...adminA, orgId: 'org-b' }), 401);
  assert.equal(auth.require(a.token).role, 'admin');
  t.mock.timers.setTime(next);
  const b = call('admin', adminB);
  assert.notEqual(a.member.memberId, b.member.memberId);
  assert.deepEqual(call('members', {}, a.token).members, [a.member]);
  env.ORG_ADMIN_SECRET = crypto.randomUUID();
  denied(() => auth.require(a.token), 401);
  env.ORG_TOTP_SECRET = '';
  denied(() => call('admin', adminA), 503);
});

test('单次邀请、账号和会话不能混用，不能伪造角色，撤职立即阻止所有会话', async (t) => {
  const { db, call, auth } = fixture(t);
  const a = call('admin', adminA);
  const { inviteCode } = call('invite', { groupId: 'g1' }, a.token);
  const racing = await Promise.allSettled([1, 2].map(async () => call('redeem', { inviteCode })));
  assert.equal(racing.filter((r) => r.status === 'fulfilled').length, 1);
  const accepted = racing.find((r) => r.status === 'fulfilled');
  assert.ok(accepted);
  const user = accepted.value;
  assert.equal(user.member.groupId, 'g1');
  assert.equal(user.member.role, 'volunteer');
  assert.equal(auth.active(user.member), true);
  assert.equal(auth.active({ ...user.member, groupId: 'g2' }), false);
  denied(() => call('login', { loginCode: inviteCode }), 400);
  denied(() => call('login', { loginCode: '123456' }), 400);
  denied(() => auth.require(user.loginCode), 401);
  denied(() => call('invite', { groupId: 'g2' }, user.token), 403);
  denied(() => call('audit', {}, user.token), 403);
  denied(() => call('members', { orgId: 'org-b' }, a.token), 400);
  denied(() => call('login', { loginCode: user.loginCode, role: 'admin' }), 400);
  const second = call('login', { loginCode: user.loginCode });
  assert.deepEqual(second.member, user.member);
  assert.notEqual(second.token, user.token);
  t.mock.timers.setTime(next);
  const b = call('admin', adminB);
  denied(() => call('revoke', { memberId: user.member.memberId }, b.token), 403);
  assert.deepEqual(call('members', {}, b.token).members, [b.member]);
  assert.equal(call('audit', {}, b.token).entries.length, 1);
  assert.equal(auth.active(user.member), true);
  const persisted = JSON.stringify(
    ['org_members', 'org_invites', 'org_logins', 'org_identity_log', 'org_admin_counter'].flatMap(
      (name) => db.prepare('SELECT * FROM ' + name).all(),
    ),
  );
  for (const value of [user.token, user.loginCode, inviteCode, seed, secret, a.token])
    assert.ok(!persisted.includes(value));
  call('revoke', { memberId: user.member.memberId }, a.token);
  assert.equal(auth.active(user.member), false);
  denied(() => auth.require(user.token), 401);
  denied(() => auth.require(second.token), 401);
  denied(() => call('login', { loginCode: user.loginCode }), 401);
  const audit = call('audit', {}, a.token).entries;
  assert.deepEqual(
    audit.map((e) => e.event),
    ['revoke', 'login', 'login', 'redeem', 'invite', 'login'],
  );
  call('logout', {}, a.token);
  denied(() => auth.require(a.token), 401);
});

test('邀请码和管理会话在十五分钟整失效，志愿者会话最长四小时', (t) => {
  const { call, auth } = fixture(t);
  const a = call('admin', adminA);
  const pending = call('invite', { groupId: 'g1' }, a.token);
  const { inviteCode } = call('invite', { groupId: 'g1' }, a.token);
  const volunteer = call('redeem', { inviteCode });
  t.mock.timers.setTime(first + 15 * 60_000);
  assert.equal(pending.expiresAt, Date.now());
  denied(() => auth.require(a.token), 401);
  denied(() => call('redeem', { inviteCode: pending.inviteCode }), 401);
  assert.deepEqual(auth.require(volunteer.token), volunteer.member);
  t.mock.timers.setTime(first + 4 * 3_600_000);
  denied(() => auth.require(volunteer.token), 401);
  assert.deepEqual(call('login', { loginCode: volunteer.loginCode }).member, volunteer.member);
});

test('机构后台身份尝试有独立限额，切换机构不重置窗口', (t) => {
  const { call } = fixture(t);
  for (let i = 0; i < 8; i++) denied(() => call('admin', { ...adminA, otp: '123456' }), 401);
  denied(() => call('admin', adminB), 429);
  denied(() => call('redeem', { inviteCode: 'TI-' + '0'.repeat(64) }), 401);
  t.mock.timers.setTime(first + 5 * 60_000);
  denied(() => call('admin', adminA), 401);
});

test('同编号邀请重放不续期或增发，撤职回执可重放，变更参数和跨操作冲突', (t) => {
  const { call, db } = fixture(t);
  const { token } = call('admin', adminA);
  const inviteOp = crypto.randomUUID();
  const invite = call('invite', { groupId: 'g1' }, token, inviteOp);
  t.mock.timers.setTime(next);
  assert.deepEqual(call('invite', { groupId: 'g1' }, token, inviteOp), invite);
  denied(() => call('invite', { groupId: 'g2' }, token, inviteOp), 409);
  const { member } = call('redeem', { inviteCode: invite.inviteCode });
  denied(() => call('invite', { groupId: 'g1' }, token, inviteOp), 409);
  const params = { memberId: member.memberId };
  denied(() => call('revoke', params, token, inviteOp), 409);
  const op = crypto.randomUUID();
  const receipt = call('revoke', params, token, op);
  assert.deepEqual(call('revoke', params, token, op), receipt);
  denied(() => call('revoke', { memberId: crypto.randomUUID() }, token, op), 409);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM org_invites').get()!.n, 1);
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM org_identity_log WHERE event='revoke'").get()!.n,
    1,
  );
});

test('管理员重新登录仍可取回有效邀请，到期后不能再次取得邀请码', (t) => {
  const { call } = fixture(t);
  const { token } = call('admin', adminA);
  const op = crypto.randomUUID();
  const invite = call('invite', { groupId: 'g1' }, token, op);
  t.mock.timers.setTime(next);
  const fresh = call('admin', { ...adminA, otp: adminB.otp });
  assert.deepEqual(call('invite', { groupId: 'g1' }, fresh.token, op), invite);
  t.mock.timers.setTime(invite.expiresAt);
  denied(() => call('invite', { groupId: 'g1' }, fresh.token, op), 409);
  denied(() => call('redeem', { inviteCode: invite.inviteCode }), 401);
});
