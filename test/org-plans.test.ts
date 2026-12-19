import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import type { OrgMember, OrgPlan } from '@telltale/contracts';
import { legacyEnvironment, OrgBudget } from '../apps/worker/src/org-budget.ts';
import { OrgPlans, requestText, TextNotSent } from '../apps/worker/src/org-plans.ts';
import { HttpError } from '../apps/worker/src/security.ts';

// 与线上卷隔离，用真实 SQLite 语句核对事务先后、成本及幂等约束。
function database(t: test.TestContext) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  return {
    exec(statement: string, ...parameters: (string | number | null)[]) {
      const rows = db.prepare(statement).all(...parameters);
      return {
        toArray: () => rows,
        one: () => {
          assert.equal(rows.length, 1);
          return rows[0];
        },
      };
    },
  } as unknown as SqlStorage;
}
const volunteer: OrgMember = { orgId: 'org1', memberId: 'v1', groupId: 'g1', role: 'volunteer' };
const admin: OrgMember = { ...volunteer, role: 'admin', memberId: 'm1' };
const config = {
  ORG_BUDGET_STAGE: 'development',
  ORG_PLAN_PRICE_FEN: '5',
  DEEPSEEK_API_KEY: 'test-only',
};
const params = { theme: '过年', grade: 2, size: 4, level: '英语起步', minutes: 20, useAI: false };
const guard = () => undefined;
const charge = {
  orgId: 'org1',
  classId: 'session1',
  operationId: 'example',
  attempt: 1,
  service: 'plan' as const,
  model: 'test',
  estimateFen: 5,
};
const code = (status: number) => (e: unknown) => e instanceof HttpError && e.status === status;

test('核价后按 UTF-8 字节、输出上限及型号检查，越界或低估时不出网', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('unexpected request');
  });
  const ask = (input: string, max = 2400, model = 'deepseek-flash') =>
    requestText('isolated', model, 'JSON', input, max);
  await assert.rejects(ask('词'.repeat(4000)), TextNotSent);
  await assert.rejects(ask('test', 2401), TextNotSent);
  await assert.rejects(ask('test', 64, 'other'), TextNotSent);
  const plans = new OrgPlans(database(t), { ...config, ORG_PLAN_PRICE_FEN: '4' });
  await plans.execute('switch', { enabled: true }, admin, crypto.randomUUID(), 0, guard);
  const result = (await plans.execute(
    'generate',
    { ...params, useAI: true },
    volunteer,
    crypto.randomUUID(),
    0,
    guard,
  )) as OrgPlan;
  assert.equal(result.source, 'fallback');
  assert.equal(fetch.mock.callCount(), 0);
});

test('文字生成和审核使用 workerd 支持的手动重定向，遇到 3xx 不转发密钥或正文', async (t) => {
  let status = 302;
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.deepseek.com/chat/completions');
    assert.equal(init.redirect, 'manual');
    return new Response('redirect', {
      status,
      headers: { Location: 'https://redirect.invalid/other' },
    });
  });
  for (status of [302, 307, 308]) {
    await assert.rejects(
      requestText('isolated', 'deepseek-flash', 'JSON', 'test', 64),
      /PLAN_PROVIDER_UNAVAILABLE/,
    );
  }
  assert.equal(fetch.mock.callCount(), 3);
});

test('启用机构的环境隔离旧入口，即使阶段未填写或拼错也不下发付费密钥', () => {
  const keys = {
    DEEPSEEK_API_KEY: 'isolated',
    OPENAI_API_KEY: 'isolated',
    OPENAI_SPEECH_API_KEY: 'isolated',
  };
  assert.equal(legacyEnvironment(keys), keys);
  for (const binding of [
    { ORG_ADMIN_SECRET: 'fixture' },
    { ORG_TOTP_SECRET: 'fixture' },
    { ORG_BUDGET_STAGE: 'develop' },
    { ORG_BUDGET_STAGE: 'pilot' },
  ]) {
    const env = { ...keys, ...binding, TELLTALE_LOCAL_ILLUSTRATIONS: '1' };
    const restricted = legacyEnvironment(env);
    assert.equal(restricted.TELLTALE_LOCAL_ILLUSTRATIONS, '1');
    assert(
      !restricted.DEEPSEEK_API_KEY &&
        !restricted.OPENAI_API_KEY &&
        !restricted.OPENAI_SPEECH_API_KEY,
    );
    assert(env.DEEPSEEK_API_KEY && env.OPENAI_API_KEY && env.OPENAI_SPEECH_API_KEY);
  }
});

test('台账超 100 笔按稳定游标翻页，期间插入新账不漏旧账。中断预留保持占额直到核实账单', async (t) => {
  const db = database(t);
  const budget = new OrgBudget(db, 'development', true);
  const plans = new OrgPlans(db, config);
  budget.setEnabled('org1', true, 0);
  const interrupted = budget.reserve(charge, Date.now() - 610000)!;
  const now = Date.now();
  for (let i = 0; i < 100; i++) {
    const id = budget.reserve({ ...charge, operationId: 'simultaneous-' + i }, now)!;
    budget.finish(id, 'estimated', 'untrusted id', 10);
  }
  assert.equal(budget.summary('org1').reservedFen, 5);
  const ledger = (before?: string, user = admin) =>
    plans.execute('ledger', before ? { before } : {}, user, 'l', 0, guard);
  const first = await ledger();
  assert.equal(first.entries.length, 100);
  assert.equal(first.entries[0].operationId, 'simultaneous-99');
  assert.equal(first.entries.at(-1).operationId, 'simultaneous-0');
  assert(first.entries.every((row) => row.requestId === null && row.units === 10));
  assert(first.next);
  await assert.rejects(ledger(first.next, volunteer), code(403));
  await assert.rejects(ledger(first.next, { ...admin, orgId: 'org2' }), code(400));
  assert.throws(() => new OrgBudget(db, 'pilot', true).ledger('org1', first.next), code(400));
  budget.reserve({ ...charge, operationId: 'newer' }, now);
  const last = await ledger(first.next);
  assert.equal(last.next, undefined);
  assert.equal(last.entries.length, 1);
  assert.equal(last.entries[0].receiptId, interrupted);
  assert.equal(last.entries[0].state, 'uncertain');
  assert.equal(budget.summary('org1').usedFen, 510);
  budget.reconcile('org1', interrupted, 2);
  budget.finish(interrupted, 'cancelled');
  const { actualFen, pendingFen, reservedFen, usedFen } = budget.summary('org1');
  assert.deepEqual([actualFen, pendingFen, reservedFen, usedFen], [2, 500, 5, 507]);
});

test('开发期按平台共享上限累计，并发到达 70/90/100%，停精美图和所有新付费', async (t) => {
  const db = database(t);
  const a = new OrgBudget(db, 'development', true);
  const b = new OrgBudget(db, 'development', true);
  const jan = Date.parse('2027-01-31T23:59:59+08:00');
  const feb = jan + 1000;
  assert.equal(a.reserve(charge), null);
  a.setEnabled('org1', true, 0);
  b.setEnabled('org2', true, 0);
  function parallel(count: number) {
    return Promise.all(
      Array.from({ length: count }, async (_, i) =>
        (i % 2 ? a : b).reserve(
          {
            ...charge,
            orgId: i % 2 ? 'org1' : 'org2',
            operationId: crypto.randomUUID(),
            estimateFen: 500,
          },
          jan,
        ),
      ),
    );
  }
  assert.equal((await parallel(7)).filter(Boolean).length, 7);
  assert.equal(a.summary('org1', feb).level, 70);
  assert.equal((await parallel(2)).filter(Boolean).length, 2);
  assert.equal(b.summary('org2', feb).level, 90);
  assert.equal(b.reserve({ ...charge, service: 'deluxe' }, feb), null);
  assert.equal((await parallel(5)).filter(Boolean).length, 1);
  assert.equal(a.summary('org1', feb).level, 100);
  assert.equal(a.summary('org1', feb).usedFen, 5000);
  assert.equal(a.reserve(charge), null);
  assert.equal(a.entries('org1').length + b.entries('org2').length, 10);
});

test('试点随上海月份切换，旧账按调用月对账，未知价、重试、取消和迟到回调单独计费', (t) => {
  const db = database(t);
  const budget = new OrgBudget(db, 'pilot', true);
  const jan = Date.parse('2027-01-31T23:59:59+08:00');
  const feb = jan + 1000;
  budget.setEnabled('org1', true, 0);
  assert.equal(budget.reserve({ ...charge, estimateFen: null }, jan), null);
  const first = budget.reserve({ ...charge, estimateFen: 7000 }, jan)!;
  assert(first);
  assert.throws(() => budget.reconcile('org1', first, 0), code(409));
  assert.equal(budget.reserve(charge, jan), null);
  budget.finish(first, 'uncertain');
  assert.equal(budget.summary('org1', jan).level, 70);
  const retry = budget.reserve({ ...charge, attempt: 2, estimateFen: 2000 }, jan)!;
  assert.equal(budget.summary('org1', jan).level, 90);
  budget.finish(retry, 'estimated', 'trace-02', 100);
  const last = budget.reserve({ ...charge, attempt: 3, estimateFen: 1000 }, jan)!;
  assert.equal(budget.summary('org1', jan).level, 100);
  budget.finish(last, 'cancelled');
  assert.equal(budget.summary('org1', jan).usedFen, 9000);
  assert.equal(budget.summary('org1', feb).period, 'pilot-2027-02');
  assert.equal(budget.summary('org1', feb).usedFen, 0);
  assert.throws(() => budget.reconcile('org2', first, 5000), code(403));
  assert.throws(
    () => new OrgBudget(db, 'development', true).reconcile('org1', first, 0),
    code(403),
  );
  budget.reconcile('org1', first, 5000);
  budget.reconcile('org1', first, 5000);
  budget.finish(first, 'uncertain');
  assert.throws(() => budget.reconcile('org1', first, 5001), code(409));
  assert.equal(budget.summary('org1', jan).usedFen, 7000);
  assert.equal(budget.summary('org1', feb).usedFen, 0);
  assert.equal(budget.entries('org1').find((x) => x.receiptId === first)?.differenceFen, -2000);
  assert.equal(budget.entries('org2').length, 0);
  budget.setEnabled('org1', false, 1);
  assert.equal(budget.reserve({ ...charge, attempt: 4 }, feb), null);
});

test('过年二年级四人三档教案计时准确，拒绝越权、错时、错版本和不同内容重放', async (t) => {
  const db = database(t);
  const plans = new OrgPlans(db, config);
  for (const [duration, times] of [
    [20, [2, 4, 5, 4, 4, 1]],
    [25, [3, 5, 5, 5, 5, 2]],
    [30, [3, 6, 6, 6, 6, 3]],
  ] as const) {
    const op = crypto.randomUUID();
    const create = () =>
      plans.execute(
        'generate',
        { ...params, minutes: duration },
        volunteer,
        op,
        0,
        guard,
      ) as Promise<OrgPlan>;
    const first = await create();
    assert.equal(first.source, 'preset');
    assert.deepEqual(
      first.steps.map((x) => x.minutes),
      times,
    );
    assert(first.steps.every((x) => x.prompt && x.backup && x.action));
    assert.equal(
      first.steps.reduce((sum, x) => sum + x.minutes, 0),
      duration,
    );
    assert.deepEqual(await create(), first);
    await assert.rejects(
      plans.execute('generate', { ...params, theme: '另一个主题' }, volunteer, op, 0, guard),
      code(409),
    );
    assert.throws(() => plans.get({ ...volunteer, orgId: 'org2' }, first.planId), code(403));
    assert.throws(() => plans.get({ ...volunteer, groupId: 'g2' }, first.planId), code(403));
    const save = (steps: OrgPlan['steps'], version: number, operationId = crypto.randomUUID()) =>
      plans.execute(
        'edit',
        { planId: first.planId, steps },
        volunteer,
        operationId,
        version,
        guard,
      );
    const steps = structuredClone(first.steps);
    steps[0]!.minutes++;
    await assert.rejects(save(steps, 1), code(400));
    steps[0]!.minutes--;
    steps[0]!.prompt = '最喜欢哪种年货？';
    const editId = crypto.randomUUID();
    const edited = await save(steps, 1, editId);
    assert.deepEqual(edited, await save(steps, 1, editId));
    await assert.rejects(save(steps, 1), code(409));
    assert.deepEqual(new OrgPlans(db, config).get(volunteer, first.planId), {
      ...first,
      steps,
      version: 2,
    });
  }
  await assert.rejects(
    plans.execute('generate', { ...params, theme: '电话13912345678' }, volunteer, 'p', 0, guard),
  );
  assert.deepEqual(await plans.execute('ledger', {}, admin, 'l', 0, guard), { entries: [] });
});

test('未核价或停用时不产生请求，模拟断网回退预置课并保留最坏预估', async (t) => {
  const db = database(t);
  const unpriced = new OrgPlans(db, { ...config, ORG_PLAN_PRICE_FEN: '' });
  const ready = new OrgPlans(db, config);
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('offline');
  });
  const run = (target: OrgPlans) =>
    target.execute(
      'generate',
      { ...params, useAI: true },
      volunteer,
      crypto.randomUUID(),
      0,
      guard,
    ) as Promise<OrgPlan>;
  assert.equal((await run(ready)).source, 'fallback');
  await assert.rejects(
    ready.execute('switch', { enabled: true }, volunteer, 'bad', 0, guard),
    code(403),
  );
  await ready.execute('switch', { enabled: true }, admin, 'ok', 0, guard);
  assert.equal((await run(unpriced)).source, 'fallback');
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await run(ready)).source, 'fallback');
  assert.equal(fetch.mock.callCount(), 1);
  const state = await ready.execute('budget', {}, volunteer, 'b', 0, guard);
  assert.equal(state.usedFen, 5);
  const { entries } = await ready.execute('ledger', {}, admin, 'l', 0, guard);
  assert.equal(entries[0].state, 'uncertain');
  assert(!JSON.stringify(entries).includes(params.theme));
  await ready.execute(
    'reconcile',
    { receiptId: entries[0].receiptId, actualFen: 2 },
    admin,
    'r',
    0,
    guard,
  );
  assert.equal((await ready.execute('budget', {}, volunteer, 'b', 0, guard)).usedFen, 2);
});

test('并发请求在生成时已同时预留审核费，重放和余额不足不出网，停用后释放未发送的审核', async (t) => {
  const db = database(t);
  const plans = new OrgPlans(db, { ...config, ORG_PLAN_PRICE_FEN: '2000' });
  await plans.execute('switch', { enabled: true }, admin, 'allow', 0, guard);
  const begun = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const mock = t.mock.method(globalThis, 'fetch', async () => {
    begun.resolve();
    await finish.promise;
    return Response.json({
      id: 'isolated',
      choices: [
        {
          finish_reason: 'stop',
          message: {
            content: JSON.stringify({
              questions: Array.from({ length: 6 }, () => ({
                prompt: '喜欢什么年货？',
                backup: '画一画好吗？',
              })),
            }),
          },
        },
      ],
    });
  });
  const run = (op: string) =>
    plans.execute(
      'generate',
      { ...params, useAI: true },
      volunteer,
      op,
      0,
      guard,
    ) as Promise<OrgPlan>;
  const first = run('pending');
  await begun.promise;
  const reserved = await plans.execute('budget', {}, volunteer, 'b', 0, guard);
  assert.equal(reserved.usedFen, 4000);
  assert.equal(reserved.level, 70);
  await assert.rejects(run('pending'), code(409));
  assert.equal((await run('different')).source, 'fallback');
  assert.equal(mock.mock.callCount(), 1);
  await plans.execute('switch', { enabled: false }, admin, 'stop', 1, guard);
  finish.resolve();
  const completed = await first;
  assert.equal(completed.source, 'fallback');
  assert.deepEqual(await run('pending'), completed);
  assert.equal(mock.mock.callCount(), 1);
  assert.equal((await plans.execute('budget', {}, volunteer, 'b', 0, guard)).usedFen, 2000);
  const { entries } = await plans.execute('ledger', {}, admin, 'l', 0, guard);
  assert.equal(entries.find((x) => x.service === 'safety').state, 'cancelled');
});

test('隔离模拟生成与安全检查分别预留，撤职、审核拒绝或输入越界不展示模型内容', async (t) => {
  const db = database(t);
  const plans = new OrgPlans(db, config);
  await plans.execute('switch', { enabled: true }, admin, 'allow', 0, guard);
  let allowed = true;
  const requests: string[] = [];
  const mock = t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) => {
    requests.push(String(init.body));
    const result =
      requests.length % 2 === 1
        ? {
            questions: Array.from({ length: 6 }, () => ({
              prompt: '喜欢什么年货？',
              backup: '愿意画一画吗？',
            })),
          }
        : { safe: allowed };
    return Response.json({
      id: 'simulated',
      usage: { total_tokens: 123 },
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(result) } }],
    });
  });
  const run = (operation: string, check = guard) =>
    plans.execute(
      'generate',
      { ...params, useAI: true },
      volunteer,
      operation,
      0,
      check,
    ) as Promise<OrgPlan>;
  const accepted = await run('first');
  assert.equal(accepted.source, 'deepseek');
  assert.equal(accepted.steps[0]!.prompt, '喜欢什么年货？');
  assert.deepEqual(await run('first'), accepted);
  assert.equal(mock.mock.callCount(), 2);
  assert(!requests.join('').includes('org1'));
  assert.equal((await plans.execute('budget', {}, volunteer, 'b', 0, guard)).usedFen, 10);
  allowed = false;
  const fallback = await run('second');
  assert.equal(fallback.source, 'fallback');
  assert.notEqual(fallback.steps[0]!.prompt, '喜欢什么年货？');
  await assert.rejects(
    run('third', () => {
      if (mock.mock.callCount() === 5) throw new HttpError(403, 'REVOKED', '撤职');
    }),
    code(403),
  );
  assert.equal(mock.mock.callCount(), 5);
  assert.equal((await plans.execute('plans', {}, volunteer, 'p', 0, guard)).plans.length, 2);
});
