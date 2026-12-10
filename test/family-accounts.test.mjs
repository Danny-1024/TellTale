import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { verifyAccounts } from './family-browser-client.mjs';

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
