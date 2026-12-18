import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from './isolated-workerd.mjs';
import { client, verifyLearning } from './family-browser-client.mjs';
import { serviceConfig, startService } from '../apps/worker/operations/service.mjs';
import { readRelease, releaseIdentity } from '../apps/worker/operations/release.mjs';
import { inspectState } from '../apps/worker/operations/maintenance.mjs';
import { listBackups, verifySnapshot } from '../apps/worker/operations/family-backups.mjs';

test(
  '既有 Wrangler 持久卷切换服务后保留家庭，重启后可登录，审计输出不含用户内容',
  { timeout: 120000 },
  async (t) => {
    mkdirSync('.work-dev/runtime', { recursive: true });
    const base = mkdtempSync(resolve('.work-dev/upgrade-'));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const root = join(base, 'original'),
      vault = join(base, 'vault'),
      bundle = join(base, 'bundle');
    const envPath = join(base, '.dev.vars');
    writeFileSync(envPath, 'TELLTALE_LOCAL_ILLUSTRATIONS=1\n', { mode: 0o600 });
    const legacy = await serve(root, 4667, envPath);
    const previous = client(legacy.origin);
    let childId;
    const sampleName = '迁移试用猫';
    try {
      await previous.request('family/session', { action: 'register' }, 201);
      await previous.consent('learningRecords');
      childId = await previous.child(sampleName);
    } finally {
      await legacy.close();
    }
    mkdirSync(vault);
    // 与容器构建使用同一条 dry-run 生成函数及 wasm 模块，禁止读取线上配置。
    await promisify(execFile)(
      process.execPath,
      [
        'node_modules/wrangler/bin/wrangler.js',
        'deploy',
        '--dry-run',
        '--config',
        'wrangler.jsonc',
        '--outdir',
        bundle,
      ],
      { env: { ...process.env, TMPDIR: base, WRANGLER_SEND_METRICS: 'false' } },
    );
    const env = {
      TELLTALE_STATE_DIR: root,
      TELLTALE_BACKUP_DIR: vault,
      TELLTALE_BACKUP_KEY: randomBytes(32).toString('hex'),
      TELLTALE_WORKER_DIR: bundle,
      PORT: 4668,
      TELLTALE_LISTEN_ADDRESS: '127.0.0.1',
      DEEPSEEK_API_KEY: randomUUID(),
      OPENAI_SPEECH_API_KEY: randomUUID(),
    };
    assert.throws(
      () => serviceConfig({ ...env, OPENAI_SPEECH_API_KEY: '' }),
      /RUNTIME_CONFIG_MISSING/,
    );
    assert.throws(
      () => serviceConfig({ ...env, TELLTALE_BACKUP_DIR: root }),
      /RUNTIME_VOLUME_MISSING/,
    );
    // 演练镜像构建传入与未传入公开提交号的两种情况。测试用固定编号不代表真实 Git 记录。
    const commit = 'c'.repeat(40);
    assert.throws(() => releaseIdentity('bad-input'), /RELEASE_COMMIT_INVALID/);
    assert.throws(() => readRelease(bundle), /RELEASE_REQUIRED/);
    const identity = releaseIdentity(commit);
    assert.equal(readRelease(bundle, false).buildId, identity.buildId);
    assert.equal(releaseIdentity().commitSha, null);
    const manifest = join(bundle, 'release.json');
    writeFileSync(manifest, JSON.stringify({ ...identity, schemaVersion: 'wrong' }));
    assert.throws(() => readRelease(bundle), /RELEASE_INCONSISTENT/);
    await promisify(execFile)(process.execPath, [
      'apps/worker/operations/release.mjs',
      commit,
      manifest,
    ]);
    assert.deepEqual(readRelease(bundle), identity);
    const origin = 'http://127.0.0.1:' + env.PORT;
    const secret = randomUUID();
    for (let boot = 1; boot <= 2; boot++) {
      const stop = await startService(env);
      try {
        const ready = await fetch(origin + '/health/ready');
        assert.equal(ready.status, 200);
        assert.equal(ready.headers.get('x-telltale-recovery'), 'current');
        for (const [name, value] of Object.entries({
          build: identity.buildId,
          schema: identity.schemaVersion,
          prompt: identity.promptVersion,
          config: identity.configDigest,
          revision: commit,
        }))
          assert.equal(ready.headers.get('x-telltale-' + name), value);
        assert.equal((await fetch(origin + '/health/ready', { method: 'HEAD' })).status, 200);
        assert.equal((await fetch(origin + '/family')).status, 200);
        const cap = await fetch(origin + '/api/v1/capabilities?marker=' + secret);
        assert.equal(cap.status, 200);
        assert.equal(cap.headers.get('x-request-id').length, 36);
        const current = client(origin);
        await current.request('family/session', { action: 'login', code: previous.code() }, 201);
        const family = await current.family();
        assert(family.children.some((row) => row.id === childId && row.nickname === sampleName));
        await current.authorize(childId);
        assert.deepEqual(await current.request('family/records?childId=' + childId), []);
        if (boot === 2) {
          await current.remove();
          // 测试服务具备语音绑定但使用无效测试值。完整示例、绘本和压缩包均不可依赖外部合成。
          // 模拟浏览器分多段上传。workerd 会在收到全部录音之前拒绝错误档案，响应必须仍是完整的 JSON。
          let uploaded = 0;
          const slowUpload = (url, options) => {
            if (!(options.body instanceof Uint8Array)) return fetch(url, options);
            const bytes = options.body;
            return fetch(url, {
              ...options,
              headers: { ...options.headers, 'Content-Length': String(bytes.length) },
              body: (async function* () {
                for (let start = 0; start < bytes.length; start += 16384) {
                  const chunk = bytes.subarray(start, start + 16384);
                  uploaded += chunk.byteLength;
                  yield chunk;
                  await delay(12);
                }
              })(),
              duplex: 'half',
            });
          };
          const oversized = await fetch(origin + '/api/v1/family/speech/asr', {
            method: 'POST',
            body: new Uint8Array(3_000_001),
          });
          assert.equal(oversized.status, 413);
          assert.equal((await oversized.json()).error.code, 'VOICE_TOO_LARGE');
          const summary = await verifyLearning(origin, slowUpload, {
            async before({ parent, second, req }) {
              const audio = new Uint8Array(153678);
              const opts = {
                binary: true,
                headers: {
                  'Content-Type': 'audio/wav',
                  'X-Voice-Confirmed': '1',
                  'X-Audio-Duration-Ms': '4800',
                },
              };
              const wrong = await req('family/speech/asr?childId=' + second, audio, 404, opts);
              assert.equal(wrong.error.code, 'RESOURCE_NOT_FOUND');
              assert.equal(uploaded, audio.length, '代理收到整段录音之前不能提前断开上传');
              const chunked = await fetch(origin + '/api/v1/course/speech/asr', {
                method: 'POST',
                headers: { Origin: origin, 'X-Telltale-Request': '1', 'Content-Type': 'audio/wav' },
                body: (async function* () {
                  yield audio;
                  yield audio;
                })(),
                duplex: 'half',
              });
              assert.equal(chunked.status, 401);
              await parent.consent('adultVoice', false);
              await req('family/speech/asr', audio, 403, opts);
              await parent.consent('adultVoice', true);
              await req('family/speech/asr', audio, 403, {
                ...opts,
                headers: { ...opts.headers, 'X-Voice-Confirmed': '' },
              });
            },
          });
          assert.equal(summary.book[0], 1080);
          assert(summary.zipFiles >= 10);
        }
        assert.deepEqual(inspectState(root), { alerts: [], queued: 0 });
      } finally {
        await stop();
      }
    }
    const snapshots = listBackups(vault);
    assert.equal(snapshots.length, 1);
    assert.equal(
      verifySnapshot({ vault, id: snapshots[0].id, key: serviceConfig(env).key }).families,
      1,
    );
    const dir = join(root, 'operations');
    const logs = readdirSync(dir)
      .map((file) => readFileSync(join(dir, file), 'utf8'))
      .join('');
    assert(logs.includes(identity.buildId.slice(0, 16)) && logs.includes(identity.promptVersion));
    assert(logs.includes('"stage":"request"') && logs.includes('"route":"account"'));
    for (const value of [
      secret,
      previous.code(),
      childId,
      sampleName,
      '/api/',
      env.TELLTALE_BACKUP_KEY,
      env.OPENAI_SPEECH_API_KEY,
      env.DEEPSEEK_API_KEY,
    ])
      assert(!logs.includes(value));
  },
);

test('临时课堂逾期、排队停滞和恢复状态由磁盘巡检检出', (t) => {
  const root = mkdtempSync(resolve('.work-dev/monitor-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.deepEqual(inspectState(root).alerts, ['STORAGE_MISSING']);
  const rooms = join(root, 'v3/do/telltale-CourseRoom');
  mkdirSync(rooms, { recursive: true });
  mkdirSync(join(root, 'v3/do/telltale-FamilyStore'));
  // 仅在这个独立库写入边界时间，真实生产时钟保持不变。
  const db = new DatabaseSync(join(rooms, 'f'.repeat(64) + '.sqlite'));
  try {
    const now = Date.now();
    db.exec('CREATE TABLE room(id INTEGER PRIMARY KEY,value TEXT)');
    db.prepare('INSERT INTO room VALUES(1,?)').run(
      JSON.stringify({
        leaseUntil: now - 900001,
        expiresAt: now + 3600000,
        job: { status: 'running', deadline: now - 6000 },
      }),
    );
    assert.deepEqual(inspectState(root, now), {
      queued: 1,
      alerts: ['CLASS_CLEANUP_OVERDUE', 'QUEUE_STALLED'],
    });
    db.exec('DELETE FROM room');
    assert.deepEqual(inspectState(root, now), { queued: 0, alerts: [] });
  } finally {
    db.close();
  }
});
