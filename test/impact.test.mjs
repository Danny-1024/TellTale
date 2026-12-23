import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { serve } from './isolated-workerd.mjs';

function postJson(origin, pathname, body) {
  return fetch(`${origin}${pathname}`, {
    method: 'POST',
    headers: {
      Origin: origin,
      'X-TellTale-Request': '1',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

test('Impact endpoints enforce activity passphrase, reject PII, and compute all 4 application metrics', async (t) => {
  const runtime = path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const dir = mkdtempSync(path.join(runtime, 'impact-test-'));
  const envFile = path.join(dir, '.env');
  writeFileSync(envFile, 'DEEPSEEK_API_KEY=\nOPENAI_API_KEY=\nPILOT_RECORD_CODE=spring2027\n');
  const server = await serve(dir, 4294, envFile, ['PILOT_RECORD_CODE:spring2027']);
  t.after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  // Initial summary is public and empty
  const initResp = await fetch(`${server.origin}/api/v1/impact/summary`);
  assert.equal(initResp.status, 200);
  const init = await initResp.json();
  assert.deepEqual(init.totals, { children: 0, classes: 0, stories: 0 });
  assert.equal(init.trainedVolunteers, 0);
  assert.equal(init.iterations.count, 0);

  // Wrong passphrase is rejected
  const badCode = await postJson(server.origin, '/api/v1/impact/records', {
    code: 'wrong-code',
    gradeBand: '1-2',
    childCount: 4,
    storyCount: 1,
  });
  assert.equal(badCode.status, 403);
  assert.equal((await badCode.json()).error.code, 'INVALID_RECORD_CODE');

  // Privacy check rejects phone number in note
  const piiNote = await postJson(server.origin, '/api/v1/impact/records', {
    code: 'spring2027',
    gradeBand: '1-2',
    childCount: 4,
    storyCount: 1,
    note: '联系家长 13900139000',
  });
  assert.equal(piiNote.status, 400);
  assert.equal((await piiNote.json()).error.code, 'PERSONAL_INFORMATION');

  // Valid record 1
  const r1 = await postJson(server.origin, '/api/v1/impact/records', {
    code: 'spring2027',
    gradeBand: '1-2',
    childCount: 4,
    storyCount: 2,
    preAvg: 1.5,
    postAvg: 4.0,
    note: '孩子对乌鸦喝水很感兴趣。',
  });
  assert.equal(r1.status, 201);

  // Valid record 2
  const r2 = await postJson(server.origin, '/api/v1/impact/records', {
    code: 'spring2027',
    gradeBand: '3-4',
    childCount: 5,
    storyCount: 1,
    preAvg: 2.0,
    postAvg: 4.5,
    note: '配对游戏全员积极举手。',
  });
  assert.equal(r2.status, 201);

  // Update trained volunteer count & add iteration log
  const metaResp = await postJson(server.origin, '/api/v1/impact/meta', {
    code: 'spring2027',
    trainedVolunteers: 6,
    iteration: {
      version: 'v2.0',
      feedback: '志愿者反馈登录和口令步骤太繁琐。',
      changeSummary: '改为零登录打开即上课，新增 1 分钟记录页。',
    },
  });
  assert.equal(metaResp.status, 200);
  const final = await metaResp.json();

  assert.deepEqual(final.totals, { children: 9, classes: 2, stories: 3 });
  assert.equal(final.wordGain.measuredClasses, 2);
  assert.equal(final.wordGain.preAvg, 1.8);
  assert.equal(final.wordGain.postAvg, 4.3);
  assert.equal(final.wordGain.delta, 2.5);
  assert.equal(final.trainedVolunteers, 6);
  assert.equal(final.iterations.count, 1);
  assert.equal(final.records.length, 2);
});
