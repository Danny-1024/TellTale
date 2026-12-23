import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { unstable_readConfig as readConfig } from 'wrangler';
import { serve } from './isolated-workerd.mjs';
import workspace from '../package.json' with { type: 'json' };
import webPackage from '../apps/web/package.json' with { type: 'json' };
import workerPackage from '../apps/worker/package.json' with { type: 'json' };

test('The lesson upgrade preserves existing SQLite namespaces and only adds ImpactStore', () => {
  const config = readConfig({ config: 'wrangler.jsonc' });
  assert.deepEqual(config.migrations, [
    { tag: 'v1-courses', new_sqlite_classes: ['CourseRoom', 'TrafficQuota'] },
    { tag: 'v2-families', new_sqlite_classes: ['FamilyStore'] },
    { tag: 'v3-organizations', new_sqlite_classes: ['OrgStore'] },
    { tag: 'v4-impact', new_sqlite_classes: ['ImpactStore'] },
  ]);
  assert.deepEqual(
    Object.fromEntries(config.durable_objects.bindings.map((b) => [b.name, b.class_name])),
    {
      COURSES: 'CourseRoom',
      QUOTAS: 'TrafficQuota',
      FAMILIES: 'FamilyStore',
      ORGANIZATIONS: 'OrgStore',
      IMPACT: 'ImpactStore',
    },
  );
});

test('Worker serves SPA, health endpoints, capabilities, and rejects missing CSRF origin', async (t) => {
  const runtime = path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const dir = mkdtempSync(path.join(runtime, 'worker-test-'));
  const envFile = path.join(dir, '.env');
  writeFileSync(envFile, 'DEEPSEEK_API_KEY=\nOPENAI_API_KEY=\nPILOT_RECORD_CODE=spring2027\n');
  const server = await serve(dir, 4292, envFile, ['PILOT_RECORD_CODE:spring2027']);
  t.after(async () => {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const { origin } = server;
  const live = await fetch(`${origin}/health/live`);
  assert.equal(live.status, 200);
  const body = await live.json();
  assert.equal(body.status, 'alive');
  assert.equal(body.service, 'telltale-api');
  assert.equal(live.headers.get('cache-control'), 'no-store');
  assert.equal((await fetch(`${origin}/health/live`, { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(`${origin}/health/live`, { method: 'POST' })).status, 405);

  const capabilities = await (await fetch(`${origin}/api/v1/capabilities`)).json();
  assert.equal(capabilities.version, workspace.version);
  assert.equal(webPackage.version, workspace.version);
  assert.equal(workerPackage.version, workspace.version);
  assert.equal(capabilities.generation, false);
  assert.equal(capabilities.aiImage, false);
  assert.equal(capabilities.recordProtected, true);

  const ready = await fetch(`${origin}/health/ready`);
  assert.equal(ready.status, 503);
  assert.equal((await fetch(`${origin}/health/ready`, { method: 'POST' })).status, 405);

  for (const route of ['/api', '/api/v1/missing', '/health/other']) {
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 404, route);
  }

  // Missing Origin / X-TellTale-Request on write endpoints must be rejected
  const noOrigin = await fetch(`${origin}/api/v1/lesson/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      theme: '春天',
      gradeBand: '1-2',
      groupSize: 4,
      minutes: 20,
      useAI: false,
    }),
  });
  assert.equal(noOrigin.status, 403);

  // SPA routes serve index.html
  for (const route of ['/', '/course', '/impact', '/guide']) {
    const page = await fetch(`${origin}${route}`, { headers: { 'Sec-Fetch-Mode': 'navigate' } });
    assert.equal(page.status, 200);
    assert((await page.text()).includes('<title>TellTale English</title>'));
  }

  const scripts = readdirSync('apps/web/dist/assets').filter((name) => name.endsWith('.js'));
  assert(scripts.length > 0);
  for (const filename of scripts) {
    const response = await fetch(`${origin}/assets/${filename}`);
    assert.equal(response.status, 200);
  }
});
