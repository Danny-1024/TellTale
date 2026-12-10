import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { verifyLearning, verifyAccounts } from './family-browser-client.mjs';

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
      modules: true,
      scriptPath: path.join(directory, 'index.js'),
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
    await verifyAccounts('https://telltale.test', (url, options) => mf.dispatchFetch(url, options));
  },
);
test('课程真实作答写入指定儿童，拒绝手工完成及跨档案继承', { timeout: 90000 }, async (t) => {
  const mf = createFamilyWorker(t);
  await verifyLearning('https://telltale.test', (url, options) => mf.dispatchFetch(url, options));
});
test('容器传入的本地 HTTP 请求仍然设置 Secure 及主机限制', { timeout: 90000 }, async (t) => {
  const mf = createFamilyWorker(t, { bindings: { TELLTALE_SECURE_COOKIES: '1' } });
  const origin = 'http://127.0.0.1';
  for (const [route, input] of [
    ['family/session', { action: 'register' }],
    ['session', { kind: 'class', settings: { showChinese: true, volume: 1, reduceMotion: true } }],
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
