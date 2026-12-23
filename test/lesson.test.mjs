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

test('Lesson endpoints handle zero-login plan templates, PII rejection, and disabled optional AI image', async (t) => {
  const runtime = path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const dir = mkdtempSync(path.join(runtime, 'lesson-test-'));
  const envFile = path.join(dir, '.env');
  writeFileSync(envFile, 'DEEPSEEK_API_KEY=\nOPENAI_API_KEY=\nPILOT_RECORD_CODE=spring2027\n');
  const server = await serve(dir, 4293, envFile);
  t.after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  // 20-min template plan works without login or AI key
  const planResp = await postJson(server.origin, '/api/v1/lesson/plan', {
    theme: '春天的小鸟',
    gradeBand: '1-2',
    groupSize: 4,
    minutes: 20,
    useAI: true,
  });
  assert.equal(planResp.status, 200);
  const plan = await planResp.json();
  assert.equal(plan.source, 'template');
  assert.equal(plan.steps.length, 4);
  assert.equal(
    plan.steps.reduce((sum, step) => sum + step.minutes, 0),
    20,
  );

  // Privacy check rejects phone numbers in lesson plan theme
  const piiPlan = await postJson(server.origin, '/api/v1/lesson/plan', {
    theme: '联系电话13800138000',
    gradeBand: '1-2',
    groupSize: 4,
    minutes: 20,
    useAI: false,
  });
  assert.equal(piiPlan.status, 400);

  // Generate lesson returns clear 503 when DEEPSEEK_API_KEY is not configured
  const disabledGen = await postJson(server.origin, '/api/v1/lesson/generate', {
    story: '一只小猫在阳光下和皮球开心玩耍。',
    gradeBand: '1-2',
  });
  assert.equal(disabledGen.status, 503);
  assert.equal((await disabledGen.json()).error.code, 'GENERATION_DISABLED');

  // Generate lesson rejects contact info before checking provider
  const piiGen = await postJson(server.origin, '/api/v1/lesson/generate', {
    story: '小猫的电话是13812345678请找它。',
    gradeBand: '1-2',
  });
  assert.equal(piiGen.status, 400);
  assert.equal((await piiGen.json()).error.code, 'PERSONAL_INFORMATION');

  // Optional AI image returns 503 AI_IMAGE_DISABLED when OPENAI_API_KEY is unset
  const disabledImg = await postJson(server.origin, '/api/v1/lesson/image', {
    titleEn: 'The Happy Cat',
    storyHint: 'A small cat plays with a ball.',
  });
  assert.equal(disabledImg.status, 503);
  assert.equal((await disabledImg.json()).error.code, 'AI_IMAGE_DISABLED');
});
