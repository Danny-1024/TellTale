import { workerModules } from './worker-modules.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { unzipSync, strFromU8 } from '../apps/worker/node_modules/fflate/lib/node.cjs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

function setup(t) {
  const runtime = process.env.TELLTALE_RELEASE_TMP ?? path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const directory = mkdtempSync(path.resolve('.work-dev/family-full-http-'));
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
  return mf;
}

function requestHeaders(role, extra = {}) {
  return {
    Cookie: `telltale_family_fixture=${role}`,
    Origin: 'http://localhost',
    'Content-Type': 'application/json',
    'X-Telltale-Request': '1',
    'X-CSRF-Token': `family-fixture-csrf-${role}`,
    ...extra,
  };
}

async function call(mf, role, pathSuffix, method = 'GET', input, extra = {}) {
  const response = await mf.dispatchFetch(`http://localhost/api/v1/family${pathSuffix}`, {
    method,
    headers: requestHeaders(role, extra),
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const contentType = response.headers.get('content-type') ?? '';
  return {
    response,
    body: contentType.includes('application/json') ? await response.json() : null,
    bytes: contentType.includes('application/zip')
      ? new Uint8Array(await response.arrayBuffer())
      : null,
  };
}

test(
  '完整版家庭HTTP路由通过真实workerd串联记录、复习、建议、导出和删除',
  { timeout: 60000 },
  async (t) => {
    const mf = setup(t);
    const role = 'a';
    const otherRole = 'b';
    const read = () => call(mf, role, '');
    const command = async (action, fields = {}) => ({
      action,
      ...(action === 'createFamily'
        ? {}
        : { expectedRevision: (await read()).body.family?.revision ?? 0 }),
      operationId: randomUUID(),
      ...fields,
    });

    assert.equal(
      (await call(mf, role, '/commands', 'POST', await command('createFamily'))).response.status,
      200,
    );
    for (const kind of ['learningRecords', 'adultVoice', 'artworkSharing']) {
      const result = await call(
        mf,
        role,
        '/commands',
        'POST',
        await command('setConsent', {
          kind,
          granted: true,
          guardianDeclared: true,
          policyVersion: 'family-2026-12-10',
        }),
      );
      assert.equal(result.response.status, 200);
    }
    const profile = {
      nickname: '记录小猫',
      gradeBand: '1-2',
      englishStart: 'new',
      avatarId: 'cat',
    };
    const child = await call(
      mf,
      role,
      '/commands',
      'POST',
      await command('createChild', { profile }),
    );
    assert.equal(child.response.status, 200);
    const childId = child.body.childId;
    const secondChild = await call(
      mf,
      role,
      '/commands',
      'POST',
      await command('createChild', { profile: { ...profile, nickname: '隔离小熊' } }),
    );
    assert.equal(secondChild.response.status, 200);
    const past = new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString();
    const recordInput = {
      operationId: randomUUID(),
      childId,
      courseId: randomUUID(),
      contentVersionId: randomUUID(),
      status: 'completed',
      startedAt: past,
      finishedAt: past,
      attempts: [
        {
          exerciseId: randomUUID(),
          targetId: randomUUID(),
          result: 'incorrect',
          evidence: 'supported',
          createdAt: past,
          support: ['hint'],
        },
      ],
      wordEvidence: [
        {
          wordKey: 'apple|fruit',
          word: 'apple',
          status: 'needs_retry',
          firstSeenAt: past,
          lastSeenAt: past,
          independentCount: 0,
          supportedCount: 1,
        },
      ],
    };
    const recorded = await call(mf, role, '/records', 'POST', recordInput);
    assert.equal(recorded.response.status, 200);
    assert.match(recorded.body.recordId, /^[0-9a-f-]{36}$/);
    const duplicate = await call(mf, role, '/records', 'POST', recordInput);
    assert.equal(duplicate.response.status, 200);
    assert.equal(duplicate.body.recordId, recorded.body.recordId);
    const records = await call(mf, role, `/records?childId=${childId}`);
    assert.equal(records.response.status, 200);
    assert.equal(records.body.length, 1);
    const reviews = await call(mf, role, `/reviews?childId=${childId}`);
    assert.equal(reviews.response.status, 200);
    assert.equal(reviews.body.length, 1);
    const completed = await call(mf, role, '/reviews/complete', 'POST', {
      operationId: randomUUID(),
      reviewId: reviews.body[0].id,
      status: 'completed',
    });
    assert.equal(completed.response.status, 200);
    const suggestion = await call(mf, role, `/suggestion?childId=${childId}`);
    assert.equal(suggestion.response.status, 200);
    assert.equal(suggestion.body.kind, 'word-practice');
    const adopted = await call(mf, role, '/suggestions', 'POST', {
      operationId: randomUUID(),
      suggestionId: suggestion.body.id,
      action: 'adopt',
    });
    assert.equal(adopted.response.status, 200);
    assert(adopted.body.adoptedAt);
    const invalidShare = await call(mf, role, '/shares', 'POST', {
      operationId: randomUUID(),
      childId,
      objectIds: [randomUUID()],
      recipientHint: '虚构接收人',
      expiresInDays: 2,
    });
    assert.equal(invalidShare.response.status, 404);
    const share = await call(mf, role, '/shares', 'POST', {
      operationId: randomUUID(),
      childId,
      objectIds: [recorded.body.recordId],
      recipientHint: '虚构接收人',
      expiresInDays: 2,
    });
    assert.equal(share.response.status, 200);
    assert.match(share.body.token, /^[A-Za-z0-9_-]{32,}$/);
    const shares = await call(mf, role, `/shares?childId=${childId}`);
    assert.equal(shares.response.status, 200);
    assert.equal(shares.body.length, 1);
    assert.equal(shares.body[0].id, share.body.share.id);
    const revoked = await call(mf, role, `/shares/${share.body.share.id}`, 'DELETE');
    assert.equal(revoked.response.status, 200);
    assert(revoked.body.revokedAt);
    const exported = await call(mf, role, '/data-tasks', 'POST', {
      operationId: randomUUID(),
      kind: 'export',
      childId,
      confirmation: true,
    });
    assert.equal(exported.response.status, 200);
    assert.equal(exported.body.task.status, 'completed');
    assert.match(exported.body.export.sha256, /^[0-9a-f]{64}$/);
    const task = await call(mf, role, `/data-tasks/${exported.body.task.id}`);
    assert.equal(task.response.status, 200);
    assert.equal(task.body.id, exported.body.task.id);
    const path = '/exports/' + exported.body.export.id + '/download';
    assert.equal((await call(mf, role, path)).response.status, 403);
    const download = await call(mf, role, path, 'GET', undefined, {
      'X-Download-Token': exported.body.downloadToken,
    });
    assert.equal(download.response.status, 200);
    assert.equal(download.response.headers.get('content-type'), 'application/zip');
    const files = unzipSync(download.bytes);
    assert.deepEqual(Object.keys(files).sort(), [
      'artworks/index.json',
      'attempts.csv',
      'consents.json',
      'content-versions.json',
      'data.json',
      'field-descriptions.json',
      'lessons.json',
      'manifest.json',
      'profile.json',
      'records.csv',
      'reviews.json',
      'suggestions.json',
      'word-evidence.csv',
    ]);
    const manifest = JSON.parse(strFromU8(files['manifest.json']));
    assert.equal(manifest.payloadSha256, exported.body.export.sha256);
    assert.equal(manifest.fileCount, Object.keys(files).length);
    assert.deepEqual(manifest.files.sort(), Object.keys(files).sort());
    assert.match(strFromU8(files['data.json']), /记录小猫/);
    assert.doesNotMatch(strFromU8(files['data.json']), /隔离小熊/);
    assert.match(strFromU8(files['records.csv']), /recordId,childId,courseId/);
    assert.match(strFromU8(files['attempts.csv']), /exerciseId/);
    assert.match(strFromU8(files['word-evidence.csv']), /wordKey/);
    assert.equal((await call(mf, otherRole, `/records?childId=${childId}`)).response.status, 404);
    const deletion = await call(mf, role, '/data-tasks', 'POST', {
      operationId: randomUUID(),
      kind: 'childDeletion',
      childId,
      confirmation: true,
    });
    assert.equal(deletion.response.status, 200);
    assert.equal(deletion.body.task.status, 'completed');
    assert.equal((await call(mf, role, `/records?childId=${childId}`)).response.status, 404);
    assert.equal(
      (await call(mf, role, `/records?childId=${secondChild.body.childId}`)).body.length,
      0,
    );
  },
);

test('完整版家庭HTTP写请求拒绝跨源、错误CSRF和缺失儿童归属', { timeout: 60000 }, async (t) => {
  const mf = setup(t);
  const role = 'a';
  const create = {
    action: 'createFamily',
    operationId: randomUUID(),
  };
  assert.equal((await call(mf, role, '/commands', 'POST', create)).response.status, 200);
  const state = await call(mf, role, '');
  const consent = await call(mf, role, '/commands', 'POST', {
    action: 'setConsent',
    expectedRevision: state.body.family.revision,
    operationId: randomUUID(),
    kind: 'learningRecords',
    granted: true,
    guardianDeclared: true,
    policyVersion: 'family-2026-12-10',
  });
  assert.equal(consent.response.status, 200);
  const invalid = await mf.dispatchFetch('http://localhost/api/v1/family/records', {
    method: 'POST',
    headers: requestHeaders(role, {
      Origin: 'https://attacker.example',
      'X-CSRF-Token': state.body.csrf,
    }),
    body: JSON.stringify({ childId: randomUUID() }),
  });
  assert.equal(invalid.status, 403);
  assert.equal((await invalid.json()).error.code, 'ORIGIN_INVALID');
  const csrf = await mf.dispatchFetch('http://localhost/api/v1/family/records', {
    method: 'POST',
    headers: requestHeaders(role, { 'X-CSRF-Token': 'wrong' }),
    body: JSON.stringify({ childId: randomUUID() }),
  });
  assert.equal(csrf.status, 403);
  assert.equal((await csrf.json()).error.code, 'CSRF_INVALID');
  const missingChild = await call(mf, role, '/records?childId=not-an-id');
  assert.equal(missingChild.response.status, 404);
});
