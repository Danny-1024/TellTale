import assert from 'node:assert/strict';
import { randomUUID, randomInt } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Miniflare, convertV4MiniflareOptions, Response as Reply, Log, LogLevel } from 'miniflare';
import { client } from './family-browser-client.mjs';
import { workerModules } from './worker-modules.mjs';
import { completion } from './fixtures/isolated-completion.mjs';

// 本脚本只对进程内隔离 workerd 发请求。外部模型由固定负载替身接管，禁止指定真实服务地址或凭据。
const short = process.argv.includes('--smoke');
const duration = short ? 12 : 900;
const every = short ? 6000 : 45000;
const origin = 'https://telltale-load.test';
const settings = { showChinese: true, volume: 0.7, reduceMotion: true };
const percent = (samples, p) =>
  Math.round([...samples].sort((a, b) => a - b)[Math.ceil(p * samples.length) - 1] * 100) / 100;
const results = [],
  unshaped = [],
  lag = [],
  generation = [],
  failures = [];
const kinds = {};
const performanceNow = () => performance.now();
const until = (ms) => delay(Math.max(0, ms - performanceNow()));
const toBytes = (t) => Buffer.byteLength(t);
let active = 0,
  peak = 0,
  count = 0,
  concurrent = 0,
  ready = 0,
  checked = 0;
const groups = new Map();
const subjects = ['小猫', '小狗', '小兔', '小熊', '小鸟', '小马', '小象', '小鹿', '小鱼', '小鸭'];
mkdirSync('.work-dev/runtime', { recursive: true });
const dir = mkdtempSync(resolve('.work-dev/steady-load-'));
let worker;
try {
  await promisify(execFile)(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'deploy',
      '--dry-run',
      '--outdir',
      dir,
      '--config',
      'wrangler.jsonc',
    ],
    { env: { ...process.env, TMPDIR: dir, WRANGLER_SEND_METRICS: 'false' } },
  );
  worker = new Miniflare(
    convertV4MiniflareOptions({
      name: 'telltale',
      modules: workerModules(dir, 'index.js'),
      compatibilityDate: '2026-10-22',
      log: new Log(LogLevel.NONE),
      stripCfConnectingIp: false,
      durableObjects: {
        COURSES: { className: 'CourseRoom', useSQLite: true },
        FAMILIES: { className: 'FamilyStore', useSQLite: true },
        QUOTAS: { className: 'TrafficQuota', useSQLite: true },
      },
      bindings: {
        DEEPSEEK_API_KEY: 'isolated',
        OPENAI_SPEECH_API_KEY: 'isolated',
        TELLTALE_LOCAL_ILLUSTRATIONS: '1',
      },
      resourcePersistencePath: join(dir, 'local/v3'),
      outboundService: async (request) => {
        assert.equal(request.url, 'https://api.deepseek.com/chat/completions');
        const body = await request.json();
        const question = body.messages.at(-1).content;
        if (body.temperature === 0) {
          // 独立的文字检查仍要占并发槽。此处仅确认检查发生，不据此认定真实供应商结果。
          const payload = JSON.parse(question);
          assert(payload.lesson && payload.story);
          active++;
          peak = Math.max(active, peak);
          checked++;
          try {
            await delay(short ? 40 : 240);
            return Reply.json({
              id: 'isolated-text-safety',
              choices: [
                {
                  finish_reason: 'stop',
                  message: { content: JSON.stringify({ input: 'pass', lesson: 'pass' }) },
                },
              ],
            });
          } finally {
            active--;
          }
        }
        const id = subjects.find((name) => question.includes(name));
        assert(id);
        const attempt = (groups.get(id) ?? 0) + 1;
        groups.set(id, attempt);
        count++;
        active++;
        peak = Math.max(peak, active);
        // 完整负载中每个任务模拟两次可重试的供应商故障和一次成功。保持真实闹钟、限流、超时和退避。
        try {
          await delay(short ? 1800 : attempt % 3 === 0 ? 12000 : 13400);
          if (!short && attempt % 3 !== 0)
            return Reply.json({ error: 'isolated' }, { status: 503 });
          return completion(Reply);
        } finally {
          active--;
        }
      },
    }),
  );
  await worker.ready;
  async function setup(n) {
    const actor = client(origin, (url, init) =>
      worker.dispatchFetch(url, {
        ...init,
        headers: { ...init.headers, 'CF-Connecting-IP': '192.0.2.' + (n + 1) },
      }),
    );
    const req = actor.request,
      cmd = (action, fields = {}) =>
        req('course/' + action, { operationId: randomUUID(), ...fields });
    const adultCode = String(randomInt(100000, 1000000));
    await req('session', { kind: 'class', settings, adultCode }, 201);
    const learner = n < 50;
    let lesson;
    if (learner) {
      await cmd('sample', { sampleId: 'park-morning' });
      const res = await cmd('approve', { revision: 1, settings, checks: Array(5).fill(true) });
      assert.equal(res.session.mode, 'child');
      lesson = res.session.lesson;
      assert(lesson.sentences.length === 5 && !('answers' in lesson));
    }
    return {
      req,
      cmd,
      lesson,
      close: async () => {
        if (learner)
          await req('course/unlock', {}, 200, { headers: { 'X-Adult-Code': adultCode } });
        await req('course/close', {});
        await req('session', undefined, 401);
      },
    };
  }
  const actors = [];
  for (let n = 0; n < 60; n += 5)
    actors.push(...(await Promise.all(Array.from({ length: 5 }, (_, index) => setup(n + index)))));
  console.log(
    JSON.stringify({
      phase: 'ready',
      at: new Date().toISOString(),
      learners: 50,
      producers: 10,
      duration,
    }),
  );
  const begin = performanceNow();
  const simulate = async (index, scheduled) => {
    const i = index % 50,
      turn = Math.floor(index / 50);
    const { req, cmd, lesson } = actors[i];
    const kind = (turn + i) % 10;
    const action =
      kind === 0 ? 'heartbeat' : kind === 1 ? 'sentence' : kind === 2 ? 'word' : 'session';
    kinds[action] = (kinds[action] ?? 0) + 1;
    const targetId = action === 'word' ? lesson.words[turn % 5].id : lesson.sentences[turn % 5].id;
    const payload =
      action === 'session' ? null : action === 'heartbeat' ? {} : { kind: action, targetId };
    const now = performanceNow();
    lag.push(now - scheduled);
    if (active === 5) concurrent++;
    // 应用层等效链路：上行 2Mbps、下行 10Mbps，单程 50ms。固定计入请求头 1 KiB、响应头 512 B。
    await delay(50 + (1024 + toBytes(JSON.stringify(payload))) / 250);
    const start = performanceNow();
    const result =
      action === 'session'
        ? await req('session')
        : action === 'heartbeat'
          ? await req('course/heartbeat', {})
          : await cmd('event', payload);
    unshaped.push(performanceNow() - start);
    await delay(50 + (512 + toBytes(JSON.stringify(result))) / 1250);
    if (action === 'session')
      assert(result.session.mode === 'child' && result.session.lesson.id === lesson.id);
    else if (action === 'heartbeat') assert(result.expiresAt > Date.now());
    else assert.equal(result.recorded, true);
    results.push(performanceNow() - scheduled);
  };
  const trigger = async (index, round) => {
    const id = index + 5 * (round % 2),
      person = actors[50 + id];
    await person.req('course/heartbeat', {});
    const start = performanceNow();
    await person.cmd('generate', {
      source: subjects[id] + '在公园和朋友一起踢球，大家都很开心。',
      difficulty: 'L',
      confirmed: true,
    });
    while (performanceNow() - start < 46000) {
      await delay(short ? 240 : 950);
      const {
        session: { job },
      } = await person.req('session');
      if (job.status === 'ready') {
        generation.push(performanceNow() - start);
        ready++;
        return;
      }
      assert.notEqual(job.status, 'failed', job.error);
    }
    assert.fail('generation timed out');
  };
  const tasks = [];
  const add = (p) =>
    tasks.push(
      p.catch((err) => {
        if (!failures.length) console.log('failure', err.message.split('\n')[0].slice(0, 110));
        failures.push(err.name);
      }),
    );
  for (let i = 0; i < duration * 10; i++) {
    const deadline = begin + 100 * i;
    await until(deadline);
    if (i % (every / 100) === 0) for (let j = 0; j < 5; j++) add(trigger(j, i / (every / 100)));
    if (i % 600 === 0 && i > 0)
      console.log(
        JSON.stringify({
          minute: i / 600,
          completed: results.length,
          p95: percent(results, 0.95),
          ready,
          failures: failures.length,
        }),
      );
    add(simulate(i, deadline));
  }
  await Promise.all(tasks);
  const elapsed = performanceNow() - begin;
  for (let i = 0; i < 60; i += 5) await Promise.all(actors.slice(i, i + 5).map((a) => a.close()));
  const record = {
    phase: 'done',
    at: new Date().toISOString(),
    duration,
    elapsed,
    cleanup: 60,
    ok: results.length,
    errors: failures.length,
    kinds,
    p50: percent(results, 0.5),
    p95: percent(results, 0.95),
    p99: percent(results, 0.99),
    max: percent(results, 1),
    unshapedP95: percent(unshaped, 0.95),
    schedulingP95: percent(lag, 0.95),
    fiveConcurrent: concurrent,
    peak,
    ready,
    providerCalls: count,
    checked,
    jobP95: percent(generation, 0.95),
  };
  console.log(JSON.stringify(record));
  assert.equal(failures.length, 0);
  assert.equal(results.length, duration * 10);
  assert.equal(peak, 5);
  assert.equal(checked, ready);
  assert.equal(ready, short ? 10 : 100);
  assert(record.p95 <= 800);
} finally {
  if (worker) await worker.dispose();
  rmSync(dir, { recursive: true, force: true });
}
