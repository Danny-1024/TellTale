import { createHash, randomUUID } from 'node:crypto';
import { contractTransport } from './contract-transport.mjs';
import { completion } from './fixtures/isolated-completion.mjs';
import { workerModules } from './worker-modules.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  Miniflare,
  convertV4MiniflareOptions,
  Response as WorkerResponse,
  WebSocketPair,
} from 'miniflare';
import { createRequire } from 'node:module';
import {
  client,
  verifyLearning,
  verifyAccounts,
  verifyClass,
  verifyEphemeralSample,
} from './family-browser-client.mjs';

// 打包正式入口，避免使用本地固定身份的演示适配器。
export function createFamilyWorker(t, extras = {}) {
  const runtime = path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const directory = mkdtempSync(path.resolve('.work-dev/real-family-'));
  const build = spawnSync(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'deploy',
      '--dry-run',
      '--config',
      'wrangler.jsonc',
      '--outdir',
      directory,
    ],
    { encoding: 'utf8', env: { ...process.env, TMPDIR: runtime, WRANGLER_SEND_METRICS: 'false' } },
  );
  if (build.error) throw build.error;
  assert.equal(build.status, 0, build.stderr);
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: workerModules(directory, 'index.js'),
      compatibilityDate: '2026-10-22',
      durableObjects: {
        FAMILIES: { className: 'FamilyStore', useSQLite: true },
        COURSES: { className: 'CourseRoom', useSQLite: true },
        QUOTAS: { className: 'TrafficQuota', useSQLite: true },
      },
      resourcePersistencePath: path.join(directory, 'sqlite'),
      ...extras,
    }),
  );
  t.after(async () => {
    await mf.dispose();
    rmSync(directory, { recursive: true });
  });
  return mf;
}
test(
  '正式入口使用服务端会话完成双家庭注册、邀请、重新登录、儿童记录隔离及注销',
  { timeout: 90000 },
  async (t) => {
    const mf = createFamilyWorker(t);
    await verifyAccounts('https://telltale.test', contractTransport(mf, t));
  },
);
test(
  '开课、成人转写和接收码验证使用各自窗口，拒绝时显示北京时间且不调用外部服务',
  { timeout: 90000 },
  async (t) => {
    let outbound = 0;
    const mf = createFamilyWorker(t, {
      bindings: { OPENAI_SPEECH_API_KEY: 'isolated' },
      outboundService: async () => {
        outbound++;
        throw new Error('本地额度耗尽后不应调用供应商');
      },
    });
    const quotas = await mf.getDurableObjectNamespace('QUOTAS');
    const origin = 'https://telltale.test';
    const settings = { showChinese: true, volume: 0.8, reduceMotion: true };
    const adultCode = '671920';
    let retry = 0;
    const transport = async (url, options) => {
      const response = await mf.dispatchFetch(url, options);
      if (response.status === 429) {
        assert(!response.headers.has('set-cookie'));
        retry = Number(response.headers.get('retry-after'));
        assert(Number.isInteger(retry) && retry > 0 && retry <= 3600);
      } else assert(!response.headers.has('retry-after'));
      return response;
    };
    const denied = async (promise, label, until) => {
      const { error } = await promise;
      assert.equal(error.code, 'RATE_LIMITED');
      assert.match(error.message, /北京时间.*\d{2}:\d{2}:\d{2}.*重试/);
      assert(error.message.includes(label));
      assert(Math.abs(Date.now() + retry * 1000 - until) < 2500);
      return error.message;
    };
    // 仅在一次性的 SQLite 里预留额度。沿用生产入口发请求，保持各对象的正常授权与清理流程。
    const fill = async (name, scope, limit, period = 3600000) => {
      const quota = quotas.getByName(name);
      for (let i = 0; i < limit; i++)
        assert(await quota.reserve(scope, limit, period, randomUUID()));
      return quota.reserveOrRetryAt(scope, limit, period, randomUUID());
    };
    const learner = client(origin, transport);
    const classroom = await learner.request('session', { kind: 'class', settings, adultCode }, 201);
    const { WaveFile } = createRequire(path.resolve('apps/worker/package.json'))('wavefile');
    const file = new WaveFile();
    file.fromScratch(1, 16000, '16', new Int16Array(16000).fill(123));
    const asr = {
      binary: true,
      headers: { 'Content-Type': 'audio/wav', 'X-Voice-Confirmed': '1', 'X-Adult-Code': adultCode },
    };
    const classUntil = await fill('class-voice:' + classroom.session.id, 'asr', 10);
    await denied(
      learner.request('course/speech/asr', file.toBuffer(), 429, asr),
      '本课转写',
      classUntil,
    );
    await learner.request('course/close', {});
    const owner = client(origin, transport);
    await owner.request('family/session', { action: 'register' }, 201);
    try {
      const familyId = owner.code().split('.')[0];
      await owner.consent('learningRecords');
      await owner.consent('adultVoice');
      const childId = await owner.child('纸船');
      await owner.request('session', { kind: 'family', settings, childId, reviewKeys: [] }, 201);
      const familyUntil = await fill('speech:' + familyId, 'asr', 30);
      await denied(
        owner.request('family/speech/asr?childId=' + childId, file.toBuffer(), 429, {
          binary: true,
          headers: { 'Content-Type': 'audio/wav', 'X-Voice-Confirmed': '1' },
        }),
        '家庭转写',
        familyUntil,
      );
      await owner.request('course/close', {});
    } finally {
      await owner.remove();
    }
    const token = randomUUID().replaceAll('-', '').repeat(2);
    const recipient = client(origin, transport);
    const expires = await fill(
      'recipient-attempt:' + createHash('sha256').update(token).digest('hex'),
      'verify',
      8,
      600000,
    );
    await denied(
      recipient.request('shared/verify', { token, code: randomUUID().replaceAll('-', '') }, 429),
      '验证接收码',
      expires,
    );
    assert(retry <= 600);
    const ip = '192.0.2.42';
    const until = await fill(
      'creation:' + createHash('sha256').update(ip).digest('hex'),
      'creation',
      5,
    );
    const start = (kind) =>
      learner.request('session', { kind, settings, adultCode }, 429, {
        headers: { 'CF-Connecting-IP': ip },
      });
    const first = await denied(start('class'), '创建课程', until);
    await delay(1100);
    assert.equal(await denied(start('sample'), '创建课程', until), first);
    assert.equal(outbound, 0);
  },
);
test(
  '家庭创建达到十户后按原窗口返回可重试时间，重复请求不延长，已注册成员仍可登录',
  { timeout: 90000 },
  async (t) => {
    const mf = createFamilyWorker(t);
    const origin = 'https://telltale.test';
    const transport = contractTransport(mf, t);
    const first = client(origin, transport);
    await first.request('family/session', { action: 'register' }, 201);
    await first.request('family/session', undefined, 200, { method: 'DELETE' });
    // 用独立的临时 SQLite 目录验证窗口，在该目录中完整注册并注销各户，不改系统时间。
    for (let i = 1; i < 10; i++) {
      const member = client(origin, transport);
      await member.request('family/session', { action: 'register' }, 201);
      await member.remove();
    }
    const check = async () => {
      const response = await mf.dispatchFetch(origin + '/api/v1/family/session', {
        method: 'POST',
        headers: { Origin: origin, 'X-TellTale-Request': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register' }),
      });
      assert.equal(response.status, 429);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert(!response.headers.has('set-cookie'));
      const retry = Number(response.headers.get('retry-after'));
      assert(Number.isInteger(retry) && retry > 0 && retry <= 3600);
      const { error } = await response.json();
      assert.equal(error.code, 'RATE_LIMITED');
      assert.match(error.message, /创建家庭.*北京时间.*\d{2}:\d{2}:\d{2}.*重试/);
      return { retry, message: error.message };
    };
    // 另建本地短窗口，实等到期后重新准入。正式一小时窗口不变，也不操作线上配额。
    const short = (await mf.getDurableObjectNamespace('QUOTAS')).getByName('test-window');
    const earlier = await check();
    const firstOp = randomUUID();
    assert.equal(await short.reserveOrRetryAt('account', 1, 900, firstOp), 0);
    assert(await short.reserve('account', 1, 900, firstOp));
    const expires = await short.reserveOrRetryAt('account', 1, 900, randomUUID());
    assert(expires > Date.now());
    assert.equal(await short.reserveOrRetryAt('account', 1, 900, randomUUID()), expires);
    await delay(1150);
    assert(await short.reserve('account', 1, 900, randomUUID()));
    const later = await check();
    assert(later.retry < earlier.retry);
    assert.equal(later.message, earlier.message);
    await first.request('family/session', { action: 'login', code: first.code() }, 201);
    await first.remove();
  },
);
test(
  '拒绝长期学习记录后可上独立示例课，不写入档案、不接受录音或自编故事',
  { timeout: 90000 },
  async (t) => {
    const mf = createFamilyWorker(t, {
      bindings: { OPENAI_SPEECH_API_KEY: 'isolated' },
      outboundService: async () => {
        throw new Error('不留档示例不能调用外部服务');
      },
    });
    await verifyEphemeralSample('https://telltale.test', contractTransport(mf, t));
  },
);
test('课程真实作答写入指定儿童，拒绝手工完成及跨档案继承', { timeout: 90000 }, async (t) => {
  const mf = createFamilyWorker(t);
  await verifyLearning('https://telltale.test', contractTransport(mf, t));
});
test('容器传入的本地 HTTP 请求仍然设置 Secure 及主机限制', { timeout: 90000 }, async (t) => {
  const mf = createFamilyWorker(t, { bindings: { TELLTALE_SECURE_COOKIES: '1' } });
  const origin = 'http://127.0.0.1';
  for (const [route, input] of [
    ['family/session', { action: 'register' }],
    [
      'session',
      {
        kind: 'class',
        adultCode: '523017',
        settings: { showChinese: true, volume: 1, reduceMotion: true },
      },
    ],
  ]) {
    const response = await mf.dispatchFetch(origin + '/api/v1/' + route, {
      method: 'POST',
      headers: { Origin: origin, 'X-Telltale-Request': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    assert.equal(response.status, 201);
    const cookie = response.headers.get('set-cookie');
    assert(
      cookie.startsWith('__Host-') && cookie.includes('Secure') && cookie.includes('HttpOnly'),
    );
  }
});

test(
  '正式课堂对模拟语音检查审批、缺失媒体重试、运行令牌和结束清理',
  { timeout: 90000 },
  async (t) => {
    let calls = 0,
      invalid = true;
    const mf = createFamilyWorker(t, {
      bindings: { OPENAI_SPEECH_API_KEY: 'test', DEEPSEEK_API_KEY: 'isolated' },
      outboundService: async (req) => {
        if (new URL(req.url).hostname === 'api.deepseek.com') return completion(WorkerResponse);
        assert.equal(new URL(req.url).hostname, 'api.openai.com');
        const pair = new WebSocketPair();
        const socket = pair[1];
        socket.accept();
        socket.addEventListener('message', ({ data }) => {
          const input = JSON.parse(data).response.input[0].content[0].text;
          const emit = (event) => socket.send(JSON.stringify(event));
          calls++;
          const samples = new Int16Array(12000).fill(1024);
          emit({
            type: 'response.output_audio.delta',
            delta: Buffer.from(samples.buffer).toString('base64'),
          });
          emit({ type: 'response.output_audio.done' });
          emit({
            type: 'response.output_audio_transcript.done',
            transcript: invalid && input.length < 7 ? 'other words' : input,
          });
          emit({ type: 'response.done', response: { status: 'completed' } });
        });
        return new WorkerResponse(null, { status: 101, webSocket: pair[0] });
      },
    });
    const origin = 'https://telltale.test';
    await verifyLearning(origin, contractTransport(mf, t), {
      async prepare({ req, command }) {
        // 用自编内容验证合成和失败重试，示例在任何配置下都不调用实时服务。
        await command('generate', {
          source: '小猫和小狗在公园玩球。他们坐在树旁休息。',
          difficulty: 'L',
          confirmed: true,
        });
        for (let poll = 0; poll < 120; poll++) {
          const {
            session: { job },
          } = await req('session');
          if (job.status === 'ready') return;
          assert.notEqual(job.status, 'failed', job.error);
          await delay(100);
        }
        assert.fail('generation timeout');
      },
      async audio({ lesson, review, req, command, settings }) {
        assert.equal(review.narration, 'required');
        const { revision, id: lessonId } = lesson,
          checks = Array(5).fill(true);
        await command('approve', { revision, checks, settings }, 409);
        await command('audio', { revision, checks, lessonId, confirmed: true, text: 'other' }, 400);
        await command('audio', { revision: revision + 1, checks, lessonId, confirmed: true }, 409);
        const execute = async () => {
          await command('audio', { revision, checks, lessonId, confirmed: true });
          for (let poll = 0; poll < 150; poll++) {
            await delay(100);
            const {
              session: { job },
            } = await req('session');
            if (!['running', 'queued'].includes(job.status)) return job;
          }
          assert.fail('audio job timeout');
        };
        const failed = await execute();
        assert.equal(failed.error, 'OPENAI_TTS_TEXT_MISMATCH');
        assert(failed.audioProgress.checked > 0);
        await command('approve', { revision, checks, settings }, 409);
        const received = calls;
        invalid = false;
        const ready = await execute();
        assert.equal(ready.status, 'ready', ready.error);
        assert.equal(calls - received, ready.audioProgress.total - failed.audioProgress.checked);
        await req('course/audio/' + lesson.words[0].id, undefined, 403);
      },
      async child({ lesson, req }) {
        for (const target of [...lesson.sentences, ...lesson.words]) {
          assert.equal(target.audioUrl, '/api/v1/course/audio/' + target.id);
          const path = 'course/audio/' + target.id;
          const bytes = await req(path);
          assert(bytes.length > 4096);
          await req(path, undefined, 403, { headers: { 'X-Runtime-Token': '' } });
        }
        await req('course/audio/' + crypto.randomUUID(), undefined, 404);
      },
      async unlocked({ req, lesson }) {
        await req('course/audio/' + lesson.words[0].id, undefined, 403);
      },
    });
  },
);

test(
  '机构课堂转写需要本课成人确认，集体作答摘要在验证后可见，结束清理',
  { timeout: 90000 },
  async (t) => {
    const { WaveFile } = createRequire(path.resolve('apps/worker/package.json'))('wavefile');
    const file = new WaveFile();
    file.fromScratch(1, 16000, '16', new Int16Array(16000).fill(123));
    let asr = 0;
    const mf = createFamilyWorker(t, {
      bindings: { OPENAI_SPEECH_API_KEY: 'isolated' },
      outboundService: async (req) => {
        const url = new URL(req.url);
        assert.equal(url.hostname, 'api.openai.com');
        if (url.pathname === '/v1/audio/transcriptions') {
          asr++;
          return WorkerResponse.json({ text: '仅用于隔离测试的虚构故事。' });
        }
        assert.fail('预置示例不应调用实时合成');
      },
    });
    await verifyClass(
      'https://telltale.test',
      contractTransport(mf, t),
      file.toBuffer(),
      async ({ command, lesson, review }) => {
        assert.equal(review.narration, undefined);
        const err = await command(
          'audio',
          {
            lessonId: lesson.id,
            revision: lesson.revision,
            checks: Array(5).fill(true),
            confirmed: true,
          },
          409,
        );
        assert.equal(err.error.code, 'SAMPLE_AUDIO_INCLUDED');
      },
      async ({ lesson }) => {
        for (const item of [...lesson.sentences, ...lesson.words])
          assert.match(item.audioUrl, /^\/samples\/narration\/[0-9a-f]{64}\.mp3$/);
      },
    );
    assert.equal(asr, 1);
  },
);

test(
  '公开操作核对健康、会话、邀请撤销、家庭录音、取消、编辑、重点词与配图',
  { timeout: 90000 },
  async (t) => {
    // 使用真实 Worker 和课堂门禁，模型仅以受控响应复现取消竞态。不能作为供应商连通证据。
    const mf = createFamilyWorker(t, {
      bindings: {
        DEEPSEEK_API_KEY: 'isolated',
        OPENAI_SPEECH_API_KEY: 'isolated',
        TELLTALE_LOCAL_ILLUSTRATIONS: '1',
      },
      outboundService: async (request) => {
        if (request.url === 'https://api.openai.com/v1/audio/transcriptions')
          return WorkerResponse.json({ text: '公园里有一只小猫和一只小狗。' });
        assert.equal(request.url, 'https://api.deepseek.com/chat/completions');
        const payload = await request.json();
        if (payload.temperature === 0)
          return WorkerResponse.json({
            id: 'check',
            choices: [
              {
                finish_reason: 'stop',
                message: { content: JSON.stringify({ input: 'pass', lesson: 'pass' }) },
              },
            ],
          });
        await delay(200);
        return completion(WorkerResponse);
      },
    });
    const transport = contractTransport(mf, t);
    const origin = 'https://telltale.test';
    for (const route of ['live', 'ready'])
      for (const method of ['GET', 'HEAD']) {
        const reply = await transport(origin + '/health/' + route, { method });
        assert.equal(reply.status, 200);
        await reply.arrayBuffer();
      }
    const parent = client(origin, transport),
      req = parent.request;
    const action = (name, data) => req('course/' + name, { operationId: randomUUID(), ...data });
    const ready = async () => {
      for (let i = 0; i < 120; i++) {
        const {
          session: { job },
        } = await req('session');
        if (job.status === 'ready') return;
        assert(!['failed', 'cancelled'].includes(job.status), job.error);
        await delay(100);
      }
      assert.fail('任务未及时完成');
    };
    await req('capabilities');
    await req('family/session', { action: 'register' }, 201);
    try {
      await req('family/session');
      await req('family/invitations', {}, 200, { verify: true });
      const result = await req('family/invitations', undefined, 200, {
        method: 'DELETE',
        verify: true,
      });
      assert(result.revoked);
      await parent.consent('learningRecords');
      await parent.consent('adultVoice');
      const childId = await parent.child('公园示例');
      await req(
        'session',
        {
          kind: 'family',
          settings: { showChinese: true, volume: 0.3, reduceMotion: true },
          childId,
        },
        201,
      );
      await req('course/heartbeat', {});
      const { WaveFile } = createRequire(path.resolve('apps/worker/package.json'))('wavefile');
      const file = new WaveFile();
      file.fromScratch(1, 16000, '16', new Int16Array(16000).fill(190));
      const draft = await req('family/speech/asr', file.toBuffer(), 200, {
        binary: true,
        headers: {
          'Content-Type': 'audio/wav',
          'X-Voice-Confirmed': '1',
          'X-Audio-Duration-Ms': '1000',
        },
      });
      const start = await action('generate', {
        source: draft.text + '它们一起去找球。',
        confirmed: true,
        difficulty: 'L',
      });
      const stop = await action('cancel', { jobId: start.session.job.id });
      assert.equal(stop.session.job.status, 'cancelled');
      await action('generate', {
        source: draft.text + '它们又一起去找大树下面的球。',
        confirmed: true,
        difficulty: 'L',
      });
      await ready();
      const original = await req('course/review');
      await action('edit', {
        revision: original.lesson.revision,
        raw: { ...original.raw, title: '新的公园游戏' },
      });
      const edited = await req('course/review');
      await action('focus', {
        revision: edited.lesson.revision,
        wordIds: edited.lesson.words.slice(0, 3).map((w) => w.id),
      });
      const focused = await req('course/review');
      await action('illustrate', { revision: focused.lesson.revision, confirmed: true });
      await ready();
      const reviewed = await req('course/review');
      const picture = reviewed.lesson.sentences[0].imageUrl;
      const image = await req(picture.slice('/api/v1/'.length));
      assert(image.byteLength > 1024);
      await req('course/close', {});
    } finally {
      await parent.remove();
    }
  },
);
