import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac, randomUUID, randomInt } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { serve } from './isolated-workerd.mjs';
import { client } from './family-browser-client.mjs';

const { unzipSync } = createRequire(new URL('../apps/worker/package.json', import.meta.url))(
  'fflate',
);
const step = () => Math.floor(Date.now() / 30000);
function otp() {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(step()));
  const mac = createHmac('sha1', '12345678901234567890').update(b).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}
test(
  '机构工作台经真实 workerd 隔离两机构、双组与家庭，恢复同课并撤回记录',
  { timeout: 95000 },
  async (t) => {
    mkdirSync('.work-dev/runtime', { recursive: true });
    const root = mkdtempSync(resolve('.work-dev/org-test-'));
    const env = root + '/fixture.env';
    const secret = randomUUID();
    writeFileSync(
      env,
      'ORG_ADMIN_SECRET=' +
        secret +
        '\nORG_TOTP_SECRET=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ\nORG_BUDGET_STAGE=development\n',
      { mode: 0o600 },
    );
    const port = 4498;
    let app;
    t.after(async () => {
      if (app) await app.close();
      rmSync(root, { recursive: true, force: true });
    });
    app = await serve(root + '/state', port, env);
    const { origin } = app;
    const send = async (
      token,
      action,
      data = {},
      expectedVersion = 0,
      operationId = randomUUID(),
      expected = 200,
    ) => {
      const response = await fetch(origin + '/api/v1/org/' + action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: origin,
          'X-Telltale-Request': '1',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ operationId, expectedVersion, data }),
      });
      const result = await response.json().catch(() => ({}));
      if (expected !== null)
        assert.equal(
          response.status,
          expected,
          action + ' ' + response.status + ' ' + (result.error?.code ?? ''),
        );
      assert.equal(response.headers.get('cache-control'), 'no-store');
      return expected === null ? { status: response.status, result } : result;
    };
    const deny = (token, action, data, status = 403, version = 0) =>
      send(token, action, data, version, randomUUID(), status);
    const admin = async (orgId) => {
      if (Date.now() % 30000 > 29000) await delay(1100);
      return (await send('', 'admin', { orgId, secret, otp: otp() })).token;
    };
    const invite = async (a, groupId) => (await send(a, 'invite', { groupId })).inviteCode;
    const join = async (a, groupId) => send('', 'redeem', { inviteCode: await invite(a, groupId) });
    await deny('', 'invite', { groupId: 'g1' }, 401);
    await deny('', 'admin', { orgId: 'test-a', secret, otp: 'missing' }, 400);
    const a = await admin('test-a');
    const firstStep = step();
    const code = await invite(a, 'g1');
    const both = await Promise.all(
      [1, 2].map(() => send('', 'redeem', { inviteCode: code }, 0, randomUUID(), null)),
    );
    assert.deepEqual(both.map((x) => x.status).sort(), [200, 401]);
    const actor = both.find((r) => r.status === 200).result;
    const v = actor.token;
    const other = (await join(a, 'g2')).token;
    await deny(v, 'invite', { groupId: 'g1' });
    await deny('', 'login', { loginCode: code }, 400);
    await deny('', 'login', { loginCode: '123456' }, 400);
    t.diagnostic('管理员验证、凭证隔离和并发单次兑换通过');
    const plans = [];
    for (const minutes of [20, 25, 30]) {
      const input = {
        theme: '过年',
        grade: 2,
        size: 4,
        level: '英语起步',
        minutes,
        useAI: minutes === 20,
      };
      const op = randomUUID();
      const plan = await send(v, 'generate', input, 0, op);
      assert.deepEqual(await send(v, 'generate', input, 0, op), plan);
      await send(v, 'generate', { ...input, size: 3 }, 0, op, 409);
      assert.equal(plan.source, input.useAI ? 'fallback' : 'preset');
      assert.equal(
        plan.steps.reduce((sum, s) => sum + s.minutes, 0),
        minutes,
      );
      assert(plan.steps.every((s) => s.prompt && s.action && s.backup));
      plans.push(plan);
      if (process.env.TELLTALE_SHOW_TEST_PLANS === '1')
        t.diagnostic(
          'SAMPLE ' + JSON.stringify({ minutes, steps: plan.steps, source: plan.source }),
        );
    }
    const { planId, steps } = plans[0];
    await deny(other, 'plan', { planId });
    steps[0].prompt = '你喜欢怎样迎接新年？';
    const edited = await send(v, 'edit', { planId, steps }, 1);
    assert.equal(edited.version, 2);
    await deny(v, 'edit', { planId, steps }, 409, 1);
    assert.equal((await send(v, 'plan', { planId })).steps[0].prompt, steps[0].prompt);
    assert.equal((await send(v, 'budget')).usedFen, 0);
    assert.deepEqual((await send(a, 'ledger')).entries, []);
    await deny(v, 'switch', { enabled: true });
    const grant = (learnerRef) => ({
      purpose: 'learning',
      learnerRef,
      proof: 'test-proof',
      granted: true,
    });
    const ref = 'L01';
    const { grantId } = await send(v, 'consent', grant(ref));
    await send(v, 'consent', grant('L02'));
    const lesson = {
      activityId: 'test-spring',
      learnerRefs: [ref, 'L02'],
      pin: String(randomInt(100000, 1000000)),
      planId,
      planVersion: 2,
    };
    await deny(v, 'start', { ...lesson, learnerRefs: ['L03'] });
    const openId = randomUUID();
    const [s, replay] = await Promise.all([1, 2].map(() => send(v, 'start', lesson, 0, openId)));
    assert.deepEqual(s, replay);
    assert.equal(s.size, 4);
    assert.equal((await send(v, 'sessions')).sessions.length, 1);
    await send(v, 'start', { ...lesson, activityId: 'test-other' }, 0, openId, 409);
    const { sessionId } = s;
    await deny(other, 'session', { sessionId });
    let current = s;
    const advance = async (command, extra = {}) => {
      current = await send(v, 'advance', { sessionId, command, ...extra }, current.version);
    };
    await advance('confirm');
    await deny(v, 'consents', {});
    await deny(v, 'plans', {});
    await deny(v, 'advance', { sessionId, command: 'finish', pin: '000000' }, 403, current.version);
    for (let i = 1; i <= 4; i++) {
      await advance('rotate');
      assert.equal(current.turn, i);
    }
    await advance('pause');
    assert.equal(current.runningSince, null);
    assert(!JSON.stringify(current).includes(ref));
    await app.close();
    app = undefined;
    app = await serve(root + '/state', port, env);
    assert.deepEqual(await send(v, 'session', { sessionId }), current);
    await advance('resume');
    await advance('finish', { pin: lesson.pin });
    const post = {
      sessionId,
      grantId,
      answers: ['correct', 'wrong', 'assisted', 'missing', 'correct'],
    };
    await send(v, 'posttest', post);
    assert.equal((await send(v, 'evidence', { grantId })).items.length, 1);
    await deny(other, 'evidence', { grantId });
    await advance('clean');
    assert.deepEqual((await send(v, 'sessions')).sessions, []);
    t.diagnostic('两编号与两未编号、四次轮值、口令、暂停、重启续课及清理通过');
    const family = client(origin);
    await family.request('family/session', { action: 'register' }, 201);
    try {
      await family.consent('learningRecords');
      const childId = await family.child(ref);
      await family.request(
        'org/evidence',
        { operationId: randomUUID(), expectedVersion: 0, data: { grantId } },
        403,
      );
      const exported = await family.request(
        'family/data-tasks',
        { kind: 'export', childId, operationId: randomUUID(), confirmation: true },
        200,
        { verify: true },
      );
      const archive = await family.request(
        'family/exports/' + exported.export.id + '/download',
        undefined,
        200,
        { headers: { 'X-Download-Token': exported.downloadToken } },
      );
      const contents = Object.values(unzipSync(archive))
        .map((f) => Buffer.from(f).toString())
        .join('');
      assert(
        contents.length > 0 &&
          !contents.includes(sessionId) &&
          !contents.includes(grantId) &&
          !contents.includes('test-spring'),
      );
    } finally {
      await family.remove();
    }
    if (step() === firstStep) await delay(30200 - (Date.now() % 30000));
    const b = await admin('test-b');
    const outsider = (await join(b, 'g1')).token;
    await send(outsider, 'consent', grant(ref));
    await deny(outsider, 'evidence', { grantId });
    await deny(outsider, 'session', { sessionId });
    await deny(outsider, 'plan', { planId });
    await deny(b, 'revoke', { memberId: actor.member.memberId });
    await send(v, 'consent', { ...grant(ref), granted: false }, 1);
    await deny(v, 'evidence', { grantId });
    await deny(v, 'posttest', post);
    const newGrant = await send(v, 'consent', grant(ref), 2);
    assert.deepEqual((await send(v, 'evidence', { grantId: newGrant.grantId })).items, []);
    await send(a, 'revoke', { memberId: actor.member.memberId });
    await deny(v, 'sessions', {}, 401);
    await deny('', 'login', { loginCode: actor.loginCode }, 401);
    assert((await send(a, 'audit')).entries.some((r) => r.event === 'revoke'));
    t.diagnostic('跨机构、家庭导出、授权撤回与重新授权、撤职和审计通过');
  },
);
