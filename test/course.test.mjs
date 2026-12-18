import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve('apps/worker/package.json'));
const { parseSetCookie, stringifyCookie } = require('cookie');
const origin = 'http://127.0.0.1:4293';
const settings = { showChinese: true, volume: 0.8, reduceMotion: true };

async function launch(directory) {
  const worker = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'dev',
      '--local',
      // AI 绑定在本地也可能远程执行。隔离测试禁止模型请求，保持未配置时的拒绝断言。
      '--var',
      'SPEECH_PROVIDER:disabled',
      '--port',
      '4293',
      '--inspector-port',
      '0',
      '--persist-to',
      directory,
      '--show-interactive-dev-session=false',
    ],
    {
      env: {
        ...process.env,
        TMPDIR: path.resolve('.work-dev/runtime'),
        WRANGLER_SEND_METRICS: 'false',
      },
    },
  );
  let output = '';
  worker.stdout.on('data', (chunk) => {
    output += chunk;
  });
  worker.stderr.on('data', (chunk) => {
    output += chunk;
  });
  let error;
  worker.on('error', (value) => {
    error = value;
  });
  const exited = once(worker, 'exit');
  const deadline = Date.now() + 30_000;
  while (!output.includes('Ready on')) {
    if (error) throw error;
    assert.equal(worker.exitCode, null, output);
    assert(Date.now() < deadline, output);
    await delay(100);
  }
  return async () => {
    worker.kill('SIGTERM');
    await exited;
  };
}

function client() {
  let cookie = '',
    csrf = '',
    runtime = '';
  return {
    setRuntime(value) {
      runtime = value;
    },
    async request(route, body, expected = 200, overrides = {}) {
      const response = await fetch(`${origin}/api/v1/${route}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          Origin: origin,
          'Content-Type': 'application/json',
          'X-Telltale-Request': '1',
          Cookie: cookie,
          'X-CSRF-Token': csrf,
          'X-Runtime-Token': runtime,
          ...(route === 'course/unlock' ? { 'X-Adult-Code': '523017' } : {}),
          ...overrides,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const result = await response.json();
      assert.equal(response.status, expected, JSON.stringify(result));
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const header = response.headers.get('set-cookie');
      if (header) {
        const parsed = parseSetCookie(header);
        cookie = stringifyCookie({ [parsed.name]: parsed.value });
      }
      if (result.csrf) csrf = result.csrf;
      if (result.runtime) runtime = result.runtime;
      return result;
    },
    async command(action, data = {}, expected = 200) {
      return this.request(
        `course/${action}`,
        { operationId: crypto.randomUUID(), ...data },
        expected,
      );
    },
  };
}

test('real Workers course flow protects answers, persists state, grades attempts and cleans up', async (t) => {
  mkdirSync('.work-dev/runtime', { recursive: true });
  const directory = mkdtempSync(path.resolve('.work-dev/course-test-'));
  let stop = await launch(directory);
  t.after(async () => {
    await stop();
    rmSync(directory, { recursive: true });
  });
  // 公开静态资源找不到时可能回退到首页。逐字节核对许可，避免只检查 HTTP 状态。
  for (const file of ['OFL-Nunito', 'LICENSE-APACHE-2.0']) {
    const path = '/licenses/' + file;
    const license = await fetch(origin + path);
    assert.equal(license.status, 200);
    assert.deepEqual(
      Buffer.from(await license.arrayBuffer()),
      readFileSync('apps/web/public' + path),
    );
  }
  const adult = client();
  await adult.request('session', { kind: 'class', adultCode: '523017', settings }, 403, {
    Origin: 'https://untrusted.example',
  });
  await adult.request('session', { kind: 'class', adultCode: '523017', settings }, 201);
  const catalog = client();
  await catalog.request('session', { kind: 'class', adultCode: '523017', settings }, 201);
  const classics = ['hare-tortoise', 'lion-mouse', 'crow-pitcher', 'fox-grapes'];
  const sampleIds = [
    'park-morning',
    'family-dinner',
    'school-day',
    'small-pet',
    'after-rain',
    'happy-weekend',
    ...classics,
  ];
  const titles = [];
  for (const sampleId of sampleIds) {
    await catalog.command('sample', { sampleId });
    const item = await catalog.request('course/review');
    assert.equal(item.lesson.source, 'sample');
    assert.equal(item.lesson.words.length, 5);
    assert.equal(item.narration, undefined);
    for (const target of [...item.lesson.sentences, ...item.lesson.words]) {
      const digest = createHash('sha256')
        .update(target.en ?? target.word)
        .digest('hex');
      assert.equal(target.audioUrl, '/samples/narration/' + digest + '.mp3');
      const voice = await fetch(origin + target.audioUrl);
      assert.equal(voice.status, 200);
      assert.match(voice.headers.get('content-type'), /^audio\/mpeg/);
      assert((await voice.arrayBuffer()).byteLength > 1000);
      assert(target.imageUrl);
      const picture = await fetch(origin + target.imageUrl);
      assert.equal(picture.status, 200);
      assert.match(picture.headers.get('content-type'), /^image\//);
      if (target.imageUrl.endsWith('.svg')) {
        const vector = await picture.text();
        assert.match(vector, /<svg\b/);
        assert(!/answers|correctIndex|<script|<foreignObject|<image[ >]/i.test(vector));
      }
    }
    assert.equal(item.lesson.exercises.length, 3);
    assert(item.lesson.sentences.length >= 3 && item.lesson.sentences.length <= 5);
    if (classics.includes(sampleId)) {
      assert.equal(item.lesson.classicStoryId, sampleId);
      assert.equal(item.lesson.sentences[0].imageUrl, `/stories/${sampleId}.jpg`);
      const cover = await fetch(`${origin}${item.lesson.sentences[0].imageUrl}`);
      assert.equal(cover.status, 200);
      assert.equal(cover.headers.get('content-type'), 'image/jpeg');
      assert((await cover.arrayBuffer()).byteLength > 0);
      assert.equal(item.illustrations, 'disabled');
    }
    titles.push(item.lesson.titleEn);
    const revision = item.lesson.revision;
    const approved = await catalog.command('approve', {
      revision,
      settings,
      checks: Array(5).fill(true),
    });
    if (classics.includes(sampleId)) {
      assert.equal(approved.session.lesson.classicStoryId, sampleId);
      assert.equal('answers' in approved.session.lesson, false);
    }
    assert.deepEqual(approved.session.favoriteWordIds, []);
    assert.deepEqual(approved.session.mistakes, []);
    for (const sentence of item.lesson.sentences)
      await catalog.command('event', { kind: 'sentence', targetId: sentence.id });
    const wordId = item.lesson.words[0].id;
    await catalog.command('event', { kind: 'word', targetId: wordId });
    await catalog.command('event', { kind: 'favorite', targetId: wordId });
    for (const exercise of item.lesson.exercises) {
      // 每类题都经过真实错误、回顾和原题完成，配对逐项核对。
      for (const leftId of exercise.type === 'match'
        ? exercise.left.map((left) => left.id)
        : [null]) {
        const correct = leftId ? item.answers[exercise.id][leftId] : item.answers[exercise.id];
        const options = leftId ? exercise.right : exercise.options;
        const base = { revision, exerciseId: exercise.id, leftId, skip: false };
        assert.equal(
          (
            await catalog.command('answer', {
              ...base,
              optionId: options.find((o) => o.id !== correct).id,
            })
          ).attempt.result,
          'incorrect',
        );
        const result = await catalog.command('answer', {
          ...base,
          optionId: correct,
          review: true,
        });
        assert.equal(
          result.mistakes.find((entry) => entry.targetId === (leftId ?? exercise.id)).lastResult,
          'correct',
        );
        await catalog.command('answer', { ...base, optionId: correct });
      }
    }
    const finished = await catalog.command('finish', { reason: 'completed' });
    const { summary } = await catalog.request('course/report');
    assert.deepEqual(finished.session.favoriteWordIds, [wordId]);
    assert.equal(summary.sentences, item.lesson.sentences.length);
    assert.equal(summary.attempts.length, 2 * summary.completed);
    assert.equal(summary.wordResults.length, 5);
    assert.equal(finished.session.mistakes.length, summary.completed);
    await catalog.request('course/unlock', {});
  }
  assert.equal(new Set(titles).size, sampleIds.length);
  assert.equal(
    (await catalog.command('sample', { sampleId: 'unknown-story' }, 400)).error.code,
    'INPUT_INVALID',
  );
  await catalog.request('course/close', {});
  await catalog.request('course/report', undefined, 401);
  const sampleOperation = crypto.randomUUID();
  await adult.command('sample', { operationId: sampleOperation });
  const review = await adult.request('course/review');
  assert.equal(review.lesson.sentences.length, 5);
  assert.equal(review.lesson.words.length, 5);
  assert.equal(review.lesson.exercises.length, 3);
  assert.equal(review.lesson.exercises[0].options.length, 3);
  await adult.command('sample', { operationId: sampleOperation });
  assert.equal((await adult.request('course/review')).lesson.id, review.lesson.id);
  await stop();
  stop = await launch(directory);
  assert.equal(
    (await adult.request('course/review')).lesson.id,
    review.lesson.id,
    'SQLite state survives a process restart',
  );
  await adult.command('approve', { revision: 99, checks: Array(5).fill(true), settings }, 409);
  await adult.command('approve', { revision: 1, checks: Array(5).fill(false), settings }, 400);
  const approvalId = crypto.randomUUID();
  const started = await adult.command('approve', {
    operationId: approvalId,
    revision: 1,
    checks: Array(5).fill(true),
    settings,
  });
  assert(started.runtime);
  const repeatedApproval = await adult.command('approve', {
    operationId: approvalId,
    revision: 1,
    checks: Array(5).fill(true),
    settings,
  });
  assert.equal(repeatedApproval.runtime, started.runtime);
  assert(
    !/correctOption|correctPairs|answers|hints|sourceSnapshot/.test(
      JSON.stringify(started.session),
    ),
  );
  await adult.request('course/review', undefined, 403);
  await adult.command('sample', {}, 403);
  adult.setRuntime('');
  assert.equal((await adult.request('session')).session.lesson, null);
  await adult.command('event', { kind: 'rest', targetId: '' }, 403);
  adult.setRuntime(started.runtime);
  const second = client();
  await second.request('session', { kind: 'class', adultCode: '523017', settings }, 201);
  await second.command('sample');
  await second.command('approve', { revision: 1, checks: Array(5).fill(true), settings });
  second.setRuntime(started.runtime);
  await second.command('event', { kind: 'rest', targetId: '' }, 403);
  const [choice, match, cloze] = started.session.lesson.exercises;
  const wordId = started.session.lesson.words[0].id;
  const favorite = { kind: 'favorite', targetId: wordId, operationId: crypto.randomUUID() };
  await adult.command('event', favorite);
  await adult.command('event', favorite);
  assert.deepEqual((await adult.request('session')).session.favoriteWordIds, [wordId]);
  await adult.command('event', { kind: 'unfavorite', targetId: wordId });
  assert.deepEqual((await adult.request('session')).session.favoriteWordIds, []);
  await adult.command('event', { kind: 'favorite', targetId: wordId });
  assert.deepEqual((await second.request('session')).session.favoriteWordIds, []);
  await adult.command('event', { kind: 'favorite', targetId: choice.id }, 400);
  await adult.command(
    'answer',
    {
      revision: 2,
      exerciseId: choice.id,
      leftId: null,
      optionId: choice.options[0].id,
      skip: false,
    },
    409,
  );
  const incorrect = choice.options.find((option) => option.id !== review.answers[choice.id]);
  const answerId = crypto.randomUUID();
  const wrongData = {
    operationId: answerId,
    revision: 1,
    exerciseId: choice.id,
    leftId: null,
    optionId: incorrect.id,
    skip: false,
  };
  const wrong = await adult.command('answer', wrongData);
  assert.deepEqual(wrong.mistakes, [
    { exerciseId: choice.id, targetId: choice.id, reviews: 0, lastResult: null },
  ]);
  const replay = { ...wrongData, operationId: crypto.randomUUID(), review: true };
  const reviewWrong = await adult.command('answer', replay);
  assert.equal(reviewWrong.mistakes[0].lastResult, 'incorrect');
  assert.equal((await adult.command('answer', replay)).mistakes[0].reviews, 1);
  const reviewed = await adult.command('answer', {
    ...replay,
    operationId: crypto.randomUUID(),
    optionId: review.answers[choice.id],
  });
  assert.deepEqual(reviewed.mistakes[0], {
    exerciseId: choice.id,
    targetId: choice.id,
    reviews: 2,
    lastResult: 'correct',
  });
  await adult.command('answer', { ...replay, operationId: crypto.randomUUID() }, 409);
  await adult.command(
    'answer',
    {
      ...replay,
      operationId: crypto.randomUUID(),
      exerciseId: cloze.id,
      optionId: cloze.options[0].id,
    },
    409,
  );
  assert.equal(wrong.attempt.result, 'incorrect');
  assert.equal((await adult.command('answer', wrongData)).attempt.id, wrong.attempt.id);
  await adult.command('answer', { ...wrongData, skip: true }, 409);
  const hint = await adult.command('event', { kind: 'hint', targetId: choice.id });
  assert.equal(typeof hint.hint, 'string');
  const corrected = await adult.command('answer', {
    revision: 1,
    exerciseId: choice.id,
    leftId: null,
    optionId: review.answers[choice.id],
    skip: false,
  });
  assert.equal(corrected.attempt.result, 'correct');
  assert.equal(corrected.attempt.evidence, 'retry');
  await adult.command('event', { kind: 'adultHelp', targetId: match.id });
  for (const left of match.left) {
    const result = await adult.command('answer', {
      revision: 1,
      exerciseId: match.id,
      leftId: left.id,
      optionId: review.answers[match.id][left.id],
      skip: false,
    });
    assert.equal(result.attempt.result, 'correct');
    assert.equal(result.attempt.evidence, 'supported');
  }
  await adult.command('finish', { reason: 'completed' }, 409);
  await adult.command('answer', {
    revision: 1,
    exerciseId: cloze.id,
    leftId: null,
    optionId: null,
    skip: true,
  });
  for (const sentence of started.session.lesson.sentences)
    await adult.command('event', { kind: 'sentence', targetId: sentence.id });
  await adult.command('event', { kind: 'word', targetId: started.session.lesson.words[0].id });
  await adult.command('event', { kind: 'rest', targetId: '' });
  const finished = await adult.command('finish', { reason: 'completed' });
  assert.deepEqual(
    [
      finished.session.summary.sentences,
      finished.session.summary.words,
      finished.session.summary.completed,
      finished.session.summary.skipped,
      finished.session.summary.attempts.length,
    ],
    [5, 1, 3, 1, 5],
  );
  assert(finished.session.summary.suggestion.includes('休息'));
  assert.deepEqual(finished.session.mistakes, reviewed.mistakes);
  await adult.command(
    'answer',
    { revision: 1, exerciseId: cloze.id, leftId: null, optionId: null, skip: true },
    409,
  );
  assert.deepEqual((await adult.request('course/report')).mistakes, finished.session.mistakes);
  adult.setRuntime('');
  assert.deepEqual((await adult.request('session')).session.favoriteWordIds, []);
  assert.deepEqual((await adult.request('course/unlock', {})).session.favoriteWordIds, [wordId]);
  await adult.request('course/close', {});
  await adult.request('session', undefined, 401);
  await second.request('course/unlock', {});
  await second.request('course/close', {});
});
