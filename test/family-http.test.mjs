import { workerModules } from './worker-modules.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('家庭HTTP适配在真实SQLite中验证身份、CSRF、版本及撤回', { timeout: 60000 }, async (t) => {
  const runtime = process.env.TELLTALE_RELEASE_TMP ?? path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const directory = mkdtempSync(path.resolve('.work-dev/family-http-'));
  const build = spawnSync(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'deploy',
      '--dry-run',
      '--config',
      'test/fixtures/family-ui-worker.jsonc',
      '--outdir',
      directory,
    ],
    { encoding: 'utf8', env: { ...process.env, TMPDIR: runtime, WRANGLER_SEND_METRICS: 'false' } },
  );
  if (build.error) throw build.error;
  assert.equal(build.status, 0, build.stderr);
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: workerModules(directory, 'family-ui-worker.js'),
      compatibilityDate: '2026-10-22',
      durableObjects: {
        FAMILIES: { className: 'FamilyStore', useSQLite: true },
        COURSES: { className: 'CourseRoom', useSQLite: true },
        QUOTAS: { className: 'TrafficQuota', useSQLite: true },
      },
      resourcePersistencePath: path.join(directory, 'sqlite'),
    }),
  );
  t.after(async () => {
    await mf.dispose();
    rmSync(directory, { recursive: true });
  });
  const call = async (role, input, headers = {}) => {
    const response = await mf.dispatchFetch(
      `http://localhost/api/v1/family${input ? '/commands' : ''}`,
      {
        method: input ? 'POST' : 'GET',
        headers: {
          Cookie: `telltale_family_fixture=${role}`,
          Origin: 'http://localhost',
          'Content-Type': 'application/json',
          'X-Telltale-Request': '1',
          'X-CSRF-Token': `family-fixture-csrf-${role}`,
          ...headers,
        },
        ...(input ? { body: JSON.stringify(input) } : {}),
      },
    );
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return { status: response.status, body: await response.json() };
  };
  const create = { action: 'createFamily', operationId: randomUUID() };
  assert.equal((await call('none')).status, 401);
  assert.equal((await call('child')).status, 403);
  assert.equal((await call('a')).body.family, null);
  assert.equal((await call('a', create, { Origin: 'https://foreign.example' })).status, 403);
  assert.equal((await call('a', create, { 'X-CSRF-Token': 'wrong' })).status, 403);
  const created = await call('a', create);
  assert.equal(created.status, 200);
  assert(Object.values(created.body.family.consents).every((item) => !item.granted));
  assert.deepEqual((await call('a', create)).body, created.body);
  const command = async (action, fields) => ({
    action,
    expectedRevision: (await call('a')).body.family.revision,
    operationId: randomUUID(),
    ...fields,
  });
  const profile = { nickname: '虚构小猫', gradeBand: '1-2', englishStart: 'new', avatarId: 'cat' };
  assert.equal((await call('a', await command('createChild', { profile }))).status, 403);
  const consent = await command('setConsent', {
    kind: 'learningRecords',
    granted: true,
    guardianDeclared: true,
    policyVersion: 'family-2026-12-10',
  });
  assert.equal((await call('a', { ...consent, policyVersion: 'old' })).status, 409);
  assert.equal((await call('a', consent)).status, 200);
  const child = await call('a', await command('createChild', { profile }));
  assert.equal(child.status, 200);
  const stale = await command('updateChild', {
    childId: child.body.childId,
    profile: { ...profile, nickname: '虚构新昵称' },
  });
  assert.equal((await call('a', stale)).status, 200);
  assert.equal(
    (await call('a', { ...stale, operationId: randomUUID() })).body.error.code,
    'REVISION_CONFLICT',
  );
  assert.equal(
    (await call('a', { ...stale, operationId: randomUUID(), familyId: 'forged' })).status,
    400,
  );
  assert.equal((await call('b')).body.family, null);
  assert.equal(
    (
      await call(
        'a',
        await command('setConsent', {
          kind: 'learningRecords',
          granted: false,
          guardianDeclared: false,
          policyVersion: 'family-2026-12-10',
        }),
      )
    ).body.family.children.length,
    0,
  );
  assert.equal((await call('a', stale)).status, 409);
});
