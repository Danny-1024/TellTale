import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac, randomUUID, randomInt } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { serve } from './isolated-workerd.mjs';
import { client, verifyEphemeralSample } from './family-browser-client.mjs';
import { sampleBook } from '../packages/contracts/dist/storybook.js';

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
        '\nORG_TOTP_SECRET=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ\nORG_BUDGET_STAGE=development\n' +
        'DEEPSEEK_API_KEY=isolated\nOPENAI_API_KEY=isolated\nOPENAI_SPEECH_API_KEY=isolated\n',
      { mode: 0o600 },
    );
    const port = Number(process.env.TELLTALE_ORG_HTTP_PORT ?? 4498);
    let app;
    t.after(async () => {
      if (app) await app.close();
      rmSync(root, { recursive: true, force: true });
    });
    app = await serve(root + '/state', port, env);
    const { origin } = app;
    // 已配置机构和隔离测试凭据，旧入口不得绕过机构预算。服务端直接调用也要拒绝。
    const legacy = client(origin);
    const capabilities = await legacy.request('capabilities');
    assert.equal(capabilities.generation, false);
    assert.equal(capabilities.speech, false);
    assert.notEqual(capabilities.illustrationSource, 'openai');
    assert.equal(capabilities.family, true);
    const opened = await legacy.request(
      'session',
      {
        kind: 'class',
        adultCode: String(randomInt(100000, 1000000)),
        settings: { gradeBand: '3-4', showChinese: true, volume: 0.7, reduceMotion: true },
        groupSize: 4,
      },
      201,
    );
    assert(!opened.session.classVoice);
    const blocked = await legacy.request(
      'course/generate',
      {
        operationId: randomUUID(),
        source: '公园里的小狗和小猫一起找到了一个红色的球。',
        difficulty: 'L',
        confirmed: true,
      },
      503,
    );
    assert.equal(blocked.error.code, 'PROVIDER_NOT_CONFIGURED');
    await legacy.request('course/close', {});
    assert((await verifyEphemeralSample(origin)).closed);
    t.diagnostic('机构配置下旧入口隐藏收费能力，直调生成被拦截，示范完整学习及清理通过');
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
    const summary = await send(v, 'budget');
    assert(!summary.enabled && !summary.configured);
    assert.deepEqual(
      [summary.usedFen, summary.actualFen, summary.pendingFen, summary.reservedFen],
      [0, 0, 0, 0],
    );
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
    await send(v, 'consent', { ...grant(ref), purpose: 'save' });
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
    const draft = {
      sessionId,
      entry: 'life',
      book: sampleBook('cake'),
      consent: true,
      pretest: true,
    };
    await deny(other, 'book', { sessionId });
    await deny(v, 'book-approve', { ...draft, consent: false }, 400);
    await deny(
      v,
      'book-generate',
      { sessionId, entry: 'life', text: '我叫小白，在小学上课。', consent: true },
      400,
    );
    await deny(
      v,
      'book-generate',
      { sessionId, entry: 'life', text: '我和奶奶做红桃粿。', consent: true },
      409,
    );
    const approvalId = randomUUID();
    const initialBook = await send(v, 'book-approve', draft, 0, approvalId);
    assert.deepEqual(await send(v, 'book-approve', draft, 0, approvalId), initialBook);
    await deny(v, 'book-approve', { ...draft, entry: 'picture' }, 409);
    await deny(v, 'book-image', { sessionId, index: -1, consent: true }, 409, 1);
    await deny(v, 'book-voice', { sessionId, index: 0, consent: true }, 409, 1);
    const revoked = await send(v, 'book-reset', { sessionId }, 1);
    assert.equal(revoked.book, null);
    await deny(v, 'book-approve', draft, 409, 1);
    draft.book.focus = ['mold', 'press'];
    const approved = await send(v, 'book-approve', draft, 2);
    assert.equal(approved.version, 3);
    assert.deepEqual(approved.book.focus, draft.book.focus);
    assert.equal((await send(v, 'budget')).usedFen, 0);
    let current = s;
    const advance = async (command, extra = {}) => {
      current = await send(v, 'advance', { sessionId, command, ...extra }, current.version);
    };
    await advance('confirm');
    await deny(v, 'impact-report', {});
    await deny(v, 'service-list', {});
    await deny(v, 'book-reset', { sessionId }, 403, 3);
    assert.deepEqual(await send(v, 'book', { sessionId }), approved);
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
    assert.deepEqual(await send(v, 'book', { sessionId }), approved);
    await advance('resume');
    await advance('finish', { pin: lesson.pin, games: 3 });
    const firstCard = await send(v, 'impact-card', { sessionId });
    assert.equal(firstCard.games, 3);
    assert.equal(firstCard.words.length, 5);
    assert.equal(firstCard.rows.length, 2);
    await deny(other, 'impact-card', { sessionId });
    await deny(other, 'impact-report', { group: 'g1' });
    await deny(a, 'impact-card', { sessionId });
    const note = {
      size: 4,
      minutes: 25,
      mode: 'personal',
      early: false,
      issue: '',
      observations: ['yes', 'yes', 'unknown', 'declined'],
      stories: 1,
      works: 1,
      paper: false,
    };
    const entry = { sessionId, note, reason: '' };
    const noteOp = randomUUID();
    const written = await send(v, 'impact-note', entry, 0, noteOp);
    assert.equal(written.version, 1);
    assert.equal((await send(v, 'impact-note', entry, 0, noteOp)).version, 1);
    const rows = firstCard.rows.map(({ ref }, i) => ({
      ref,
      pre: i ? '11000' : '10000',
      post: '11110',
      role: i ? 'partner' : 'lead',
      order: 'first',
      delayed: '',
      followId: '',
      reason: '',
    }));
    const response = {
      sessionId,
      words: firstCard.words,
      wordVersion: firstCard.wordVersion,
      rows,
      reason: '',
    };
    const scores = await send(v, 'impact-scores', response, 1);
    assert.equal(scores.version, 2);
    const personal = { sessionId, ref };
    const one = await send(v, 'impact-personal', personal);
    const two = await send(v, 'impact-personal', { sessionId, ref: 'L02' });
    assert.equal(one.story.title, approved.book.title);
    assert.equal(one.pre, '10000');
    assert.equal(two.story, null);
    assert.equal(two.pre, '11000');
    assert(!JSON.stringify(one).includes('L02') && !JSON.stringify(two).includes('L01'));
    await deny(other, 'impact-personal', personal);
    await deny(a, 'impact-personal', personal);
    await deny(v, 'impact-personal', { sessionId, ref: 'not-on-roster' });
    await send(v, 'consent', { ...grant(ref), purpose: 'save', granted: false }, 1);
    assert.equal((await send(v, 'impact-personal', personal)).story, null);
    t.diagnostic('两份个人报告分离、独立作品保存许可、撤回和错组拒绝通过');
    assert.equal((await send(v, 'impact-scores', response, 2)).version, 2);
    await deny(
      v,
      'impact-scores',
      { ...response, rows: rows.map((r) => ({ ...r, delayed: '11100', followId: sessionId })) },
      400,
      2,
    );
    const report = await send(a, 'impact-report');
    assert.equal(report.report.learning.immediate.mean, 2.5);
    assert.equal(report.report.learning.delayed.mean, null);
    assert.equal(report.report.visits, 4);
    assert.equal(report.report.anonymous, 2);
    assert.equal(report.publicSummary, null);
    assert(!JSON.stringify(report).includes('L01'));
    const review = { sessionId, review: 'demo', overlap: 0 };
    await deny(v, 'impact-review', review, 403, 2);
    await send(a, 'impact-review', review, 2);
    assert.equal((await send(a, 'impact-report')).report.visits, 0);
    await send(a, 'impact-review', { ...review, review: 'verified' }, 3);
    const fb = { sessionId, from: 'volunteer', text: '小组需要更清楚的切换提示' };
    const suggestion = await send(v, 'service-feedback', fb);
    assert.equal((await send(v, 'service-feedback', fb)).id, suggestion.id);
    await deny(other, 'service-feedback', fb);
    assert.equal((await send(a, 'impact-report')).service.pending, 1);
    t.diagnostic('实测课中锁、两张五词卡、4人次、增益2.5、未到期、重复录入、演示排除与反馈合并');
    const post = {
      sessionId,
      grantId,
      answers: ['correct', 'wrong', 'assisted', 'missing', 'correct'],
    };
    await send(v, 'posttest', post);
    assert.equal((await send(v, 'evidence', { grantId })).items.length, 1);
    await deny(other, 'evidence', { grantId });
    await advance('clean');
    assert.equal((await send(v, 'impact-card', { sessionId })).words.length, 5);
    await deny(v, 'book', { sessionId });
    t.diagnostic('绘本确认、改稿失效、课中锁、重启、跨机构隔离与课后清理通过');
    assert.deepEqual((await send(v, 'sessions')).sessions, []);
    const checkIn = {
      memberId: actor.member.memberId,
      minutes: 45,
      practice: 'passed',
      role: 'lead',
      attended: true,
      ended: Math.floor(Date.now() / 60000) * 60000 - 3600000,
    };
    const solo = { sessionId, independent: true };
    await deny(v, 'service-train', checkIn);
    await deny(a, 'service-independent', solo, 409);
    await send(a, 'service-train', checkIn);
    await send(a, 'service-train', checkIn);
    assert.equal((await send(a, 'service-list')).training.length, 1);
    assert.deepEqual((await send(a, 'impact-report')).service, {
      trained: 1,
      independent: 0,
      pending: 1,
      verified: 0,
    });
    await send(a, 'service-independent', solo);
    const change = { id: suggestion.id, analysis: '换组说明需要更清晰', release: 'r-01' };
    await send(a, 'service-change', change, 1);
    const check = { id: suggestion.id, sessionId, result: '两组都能按提示完成切换' };
    await deny(a, 'service-verify', check, 409, 2);
    assert.equal((await send(a, 'impact-report')).service.verified, 0);
    const cancelled = await send(v, 'start', { ...lesson, activityId: 'test-cancel' });
    await send(
      v,
      'advance',
      { sessionId: cancelled.sessionId, command: 'clean' },
      cancelled.version,
    );
    const afterCancel = await send(a, 'impact-report');
    assert.equal(afterCancel.cancelled, 1);
    assert.equal(afterCancel.report.visits, 4);
    assert.equal((await send(a, 'impact-report', { group: 'g2' })).cancelled, 0);
    // 第二次活动是改版复验，不满一天不能用作五词复测。
    const next = await send(v, 'start', { ...lesson, activityId: 'test-retest', learnerRefs: [] });
    const nid = next.sessionId;
    await send(v, 'book-approve', { ...draft, sessionId: nid });
    const running = await send(v, 'advance', { sessionId: nid, command: 'confirm' }, next.version);
    await delay(20);
    const closed = await send(
      v,
      'advance',
      { sessionId: nid, command: 'finish', pin: lesson.pin },
      running.version,
    );
    await send(v, 'impact-note', { ...entry, sessionId: nid });
    await send(a, 'service-verify', { ...check, sessionId: nid }, 2);
    assert.deepEqual((await send(a, 'impact-report')).service, {
      trained: 1,
      independent: 1,
      pending: 0,
      verified: 1,
    });
    assert.equal((await send(a, 'impact-report', { activity: 'test-spring' })).service.verified, 0);
    assert.equal((await send(v, 'impact-card', { sessionId })).rows[0].due, false);
    await send(v, 'advance', { sessionId: nid, command: 'clean' }, closed.version);
    await send(a, 'impact-review', { ...review, sessionId: nid, review: 'history' }, 1);
    assert.equal((await send(a, 'impact-report')).service.verified, 0);
    t.diagnostic('实测培训签到去重、独立授课另核、取消分列、版本待验、另场复验及历史课排除');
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
    await deny(outsider, 'impact-card', { sessionId });
    assert.equal((await send(b, 'impact-report')).report.participants, 0);
    await deny(outsider, 'plan', { planId });
    await deny(b, 'revoke', { memberId: actor.member.memberId });
    await send(v, 'consent', { ...grant(ref), granted: false }, 1);
    await deny(v, 'impact-personal', personal);
    assert.equal((await send(v, 'impact-card', { sessionId })).rows.length, 1);
    assert.equal((await send(a, 'impact-report')).report.learning.immediate.mean, 2);
    await deny(v, 'evidence', { grantId });
    await deny(v, 'posttest', post);
    const newGrant = await send(v, 'consent', grant(ref), 2);
    assert.deepEqual((await send(v, 'evidence', { grantId: newGrant.grantId })).items, []);
    await send(a, 'revoke', { memberId: actor.member.memberId });
    await deny(v, 'sessions', {}, 401);
    await deny(v, 'impact-report', {}, 401);
    await deny(v, 'service-list', {}, 401);
    await deny('', 'login', { loginCode: actor.loginCode }, 401);
    assert((await send(a, 'audit')).entries.some((r) => r.event === 'revoke'));
    t.diagnostic('跨机构、家庭导出、授权撤回与重新授权、撤职和审计通过');
  },
);
