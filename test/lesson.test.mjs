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

  // Every duration gets an actionable seven-step route with no AI key or login.
  for (const [minutes, expected, groupSize, gradeBand] of [
    [20, [1, 4, 1, 7, 5, 2, 1], 1, '1-2'],
    [25, [1, 5, 2, 9, 5, 3, 1], 4, '3-4'],
    [30, [1, 6, 2, 11, 6, 4, 1], 20, '5-6'],
  ]) {
    const input = { theme: '春天的小鸟', gradeBand, groupSize, minutes };
    const response = await postJson(server.origin, '/api/v1/lesson/plan', {
      ...input,
      useAI: minutes !== 25,
    });
    assert.equal(response.status, 200);
    const { steps, source, ...plan } = await response.json();
    assert.equal(source, 'template');
    assert.deepEqual(plan, input);
    assert.deepEqual(
      steps.map((s) => s.minutes),
      expected,
    );
    assert.deepEqual(
      steps.map((s) => s.title),
      ['选年级', '讲故事', '生成', '听读', '3 题测验', '存绘本图', '1 分钟记录'],
    );
    assert.equal(
      steps.slice(0, 6).reduce((sum, s) => sum + s.minutes, 0),
      minutes,
    );
    assert(steps.every((s) => s.action && s.prompt && s.backup));
    assert(steps[0].prompt.includes(input.theme));
  }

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
