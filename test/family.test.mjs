import { workerModules } from './worker-modules.mjs';
import { unzipSync, strFromU8 } from '../apps/worker/node_modules/fflate/lib/node.cjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('家庭档案及授权通过真实workerd和SQLite验收', { timeout: 90_000 }, async (t) => {
  const runtime = process.env.TELLTALE_RELEASE_TMP ?? path.resolve('.work-dev/runtime');
  mkdirSync(runtime, { recursive: true });
  const previousTmp = process.env.TMPDIR;
  process.env.TMPDIR = runtime;
  const directory = mkdtempSync(path.resolve('.work-dev/family-test-'));
  let worker;
  t.after(async () => {
    if (worker) await worker.dispose();
    if (previousTmp === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = previousTmp;
    rmSync(directory, { recursive: true });
  });
  const build = spawnSync(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'deploy',
      '--dry-run',
      '--config',
      'test/fixtures/family-worker.jsonc',
      '--outdir',
      directory,
    ],
    { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } },
  );
  if (build.error) throw build.error;
  assert.equal(build.status, 0, build.stderr);
  const logs = [];
  const launch = () =>
    new Miniflare(
      convertV4MiniflareOptions({
        name: 'telltale-family-test',
        modules: workerModules(directory, 'family-worker.js'),
        compatibilityDate: '2026-10-22',
        unsafeInspectDurableObjects: true,
        durableObjects: {
          FAMILIES: { className: 'FamilyTestStore', useSQLite: true },
          COURSES: { className: 'CourseRoom', useSQLite: true },
          QUOTAS: { className: 'TrafficQuota', useSQLite: true },
        },
        // 当前Miniflare使用统一资源持久化目录，旧兼容选项不会保存到指定磁盘位置。
        resourcePersistencePath: path.join(directory, 'sqlite'),
        handleStructuredLogs: (entry) => logs.push(entry),
        outboundService: () => {
          throw new Error('家庭服务验收不应调用外部供应商');
        },
      }),
    );
  worker = launch();
  let namespace = await worker.getDurableObjectNamespace('FAMILIES');
  const principal = { familyId: randomUUID(), adultId: randomUUID(), mode: 'adult' };
  const other = { familyId: randomUUID(), adultId: randomUUID(), mode: 'adult' };
  let family = namespace.getByName(principal.familyId);
  const profile = { nickname: '虚构小猫', gradeBand: '1-2', englishStart: 'new', avatarId: 'cat' };
  const value = (result) => {
    assert.equal(result.ok, true, JSON.stringify(result));
    return result.value;
  };
  const rejected = (result, status, code) => {
    assert.equal(result.ok, false);
    assert.equal(result.error.status, status);
    assert.equal(result.error.code, code);
  };
  const read = async () => value(await family.read(principal));
  const command = async (action, fields = {}) => ({
    action,
    operationId: randomUUID(),
    expectedRevision: (await read()).revision,
    ...fields,
  });
  const consent = async (kind, granted) =>
    value(
      await family.apply(
        principal,
        await command('setConsent', {
          kind,
          granted,
          guardianDeclared: granted,
          policyVersion: '2026-12-v1',
        }),
      ),
    );
  let childId, originalCreate, originalReceipt;

  await t.test('身份、归属及未知字段拒绝且初始授权全为否', async () => {
    rejected(await family.read(null), 401, 'SESSION_EXPIRED');
    rejected(
      await family.apply(
        { ...principal, mode: 'child' },
        { action: 'createFamily', operationId: randomUUID() },
      ),
      403,
      'ADULT_REQUIRED',
    );
    const create = { action: 'createFamily', operationId: randomUUID() };
    assert.equal(value(await family.apply(principal, create)).revision, 1);
    assert.equal(value(await family.apply(principal, create)).revision, 1);
    const state = await read();
    assert.deepEqual(
      Object.values(state.consents).map((item) => item.granted),
      [false, false, false],
    );
    assert.equal(state.guardianDeclaredAt, null);
    assert.deepEqual(state.children, []);
    const secondAdult = { ...principal, adultId: randomUUID() };
    value(await family.registerAdult(principal, secondAdult.adultId));
    assert.equal((await family.read(secondAdult)).ok, true);
    rejected(
      await family.registerAdult(secondAdult, secondAdult.adultId),
      409,
      'INVALID_TRANSITION',
    );
    rejected(await family.read(other), 404, 'RESOURCE_NOT_FOUND');
    rejected(
      await family.read({ ...principal, adultId: other.adultId }),
      404,
      'RESOURCE_NOT_FOUND',
    );
    rejected(await family.apply(other, create), 404, 'RESOURCE_NOT_FOUND');
    rejected(
      await family.apply(principal, await command('createChild', { profile })),
      403,
      'CONSENT_REQUIRED',
    );
    rejected(
      await family.apply(
        principal,
        await command('setConsent', {
          kind: 'learningRecords',
          granted: true,
          guardianDeclared: false,
          policyVersion: 'v1',
        }),
      ),
      400,
      'GUARDIAN_REQUIRED',
    );
    await consent('learningRecords', true);
    rejected(
      await family.apply(
        principal,
        await command('createChild', { profile: { ...profile, school: '不应保存' } }),
      ),
      400,
      'INPUT_INVALID',
    );
  });
  await t.test('重复创建及字段顺序不会产生多个档案，编号相同但内容不同返回冲突', async () => {
    originalCreate = await command('createChild', { profile });
    originalReceipt = value(await family.apply(principal, originalCreate));
    childId = originalReceipt.childId;
    const reordered = {
      profile: { avatarId: 'cat', englishStart: 'new', gradeBand: '1-2', nickname: '虚构小猫' },
      expectedRevision: originalCreate.expectedRevision,
      operationId: originalCreate.operationId,
      action: 'createChild',
    };
    assert.deepEqual(value(await family.apply(principal, reordered)), originalReceipt);
    rejected(
      await family.apply(principal, {
        ...originalCreate,
        profile: { ...profile, nickname: '另一个昵称' },
      }),
      409,
      'IDEMPOTENCY_CONFLICT',
    );
    assert.equal((await read()).children.length, 1);
    rejected(
      await family.apply(
        principal,
        await command('updateChild', { childId: randomUUID(), profile }),
      ),
      404,
      'RESOURCE_NOT_FOUND',
    );
  });
  await t.test('同版本并发修改只接受一次，多个家庭及儿童之间隔离', async () => {
    const revision = (await read()).revision;
    const writes = await Promise.all(
      ['虚构小熊', '虚构小狐'].map((nickname) =>
        family.apply(principal, {
          action: 'updateChild',
          operationId: randomUUID(),
          expectedRevision: revision,
          childId,
          profile: { ...profile, nickname },
        }),
      ),
    );
    assert.equal(writes.filter((item) => item.ok).length, 1);
    rejected(
      writes.find((item) => !item.ok),
      409,
      'REVISION_CONFLICT',
    );
    const second = namespace.getByName(other.familyId);
    value(await second.apply(other, { action: 'createFamily', operationId: randomUUID() }));
    assert.deepEqual(value(await second.read(other)).children, []);
    rejected(
      await second.checkAccess(other, { childId, kind: 'learningRecords' }),
      404,
      'RESOURCE_NOT_FOUND',
    );
  });
  await t.test('独立授权即时检查，撤回语音或分享保持档案及其他授权', async () => {
    for (const kind of ['adultVoice', 'artworkSharing']) {
      rejected(await family.checkAccess(principal, { childId, kind }), 403, 'CONSENT_REQUIRED');
      await consent(kind, true);
      value(await family.checkAccess(principal, { childId, kind }));
      await consent(kind, false);
      rejected(await family.checkAccess(principal, { childId, kind }), 403, 'CONSENT_REQUIRED');
      assert.equal((await read()).children.length, 1);
      assert.equal((await read()).consents.learningRecords.granted, true);
    }
    const events = value(await family.consentHistory(principal));
    assert.equal(events.length, 5);
    assert(events.every((event) => event.policyVersion && event.changedAt.endsWith('Z')));
    rejected(await family.consentHistory(other), 404, 'RESOURCE_NOT_FOUND');
  });
  await t.test('进程重启后SQLite档案、事件和幂等回执保持', async () => {
    const before = await read();
    await worker.dispose();
    worker = launch();
    namespace = await worker.getDurableObjectNamespace('FAMILIES');
    family = namespace.getByName(principal.familyId);
    assert.deepEqual(await read(), before);
    assert.deepEqual(value(await family.apply(principal, originalCreate)), originalReceipt);
    assert.equal(value(await family.consentHistory(principal)).length, 5);
  });
  await t.test('真实SQLite写入故障回滚授权、事件及回执清理', async () => {
    const before = await read(),
      stored = await family.inspectForTest();
    const revoke = await command('setConsent', {
      kind: 'learningRecords',
      granted: false,
      guardianDeclared: false,
      policyVersion: 'v2',
    });
    await family.failWriteForTest(true);
    let fault;
    try {
      fault = await family.captureFailureForTest(principal, revoke);
    } finally {
      await family.failWriteForTest(false);
    }
    assert.equal(fault.failed, true);
    assert.match(fault.message, /isolated-family-storage-failure/);
    assert.deepEqual(await read(), before);
    assert.equal(await family.inspectForTest(), stored);
    value(await family.apply(principal, revoke));
    assert.deepEqual((await read()).children, []);
    const after = JSON.parse(await family.inspectForTest());
    assert.equal(after.operations.length, 1);
    assert(!JSON.stringify(after).includes(childId));
    assert(!/虚构小[猫熊狐]/u.test(JSON.stringify(after)));
    rejected(await family.apply(principal, originalCreate), 409, 'REVISION_CONFLICT');
    rejected(
      await family.checkAccess(principal, { childId, kind: 'learningRecords' }),
      404,
      'RESOURCE_NOT_FOUND',
    );
  });
  await t.test('再次授权创建新档案，删除不会恢复旧资料', async () => {
    await consent('learningRecords', true);
    const created = value(await family.apply(principal, await command('createChild', { profile })));
    assert.notEqual(created.childId, childId);
    const remove = await command('deleteChild', { childId: created.childId });
    const receipt = value(await family.apply(principal, remove));
    assert.deepEqual(value(await family.apply(principal, remove)), receipt);
    assert.deepEqual((await read()).children, []);
    assert(!JSON.stringify(await family.inspectForTest()).includes(created.childId));
  });
  await t.test('长期记录、24小时复习、建议、分享和导出按儿童归属隔离', async () => {
    const created = value(
      await family.apply(
        principal,
        await command('createChild', {
          profile: { ...profile, nickname: '记录小猫' },
        }),
      ),
    );
    const recordChildId = created.childId;
    await consent('artworkSharing', true);
    const past = new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString();
    const recordInput = {
      operationId: randomUUID(),
      childId: recordChildId,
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
    const receipt = value(await family.recordLearning(principal, recordInput));
    assert.equal(
      value(await family.recordLearning(principal, recordInput)).recordId,
      receipt.recordId,
    );
    assert.equal(value(await family.listLearningRecords(principal, recordChildId)).length, 1);
    const secondChild = value(
      await family.apply(
        principal,
        await command('createChild', {
          profile: { ...profile, nickname: '隔离小熊' },
        }),
      ),
    );
    const secondRecord = value(
      await family.recordLearning(principal, {
        ...recordInput,
        operationId: randomUUID(),
        childId: secondChild.childId,
        courseId: randomUUID(),
      }),
    );
    assert(secondRecord.recordId);
    assert.equal(value(await family.listLearningRecords(principal, secondChild.childId)).length, 1);
    rejected(await family.listLearningRecords(other, recordChildId), 404, 'RESOURCE_NOT_FOUND');
    const reviews = value(await family.reviewPlan(principal, recordChildId));
    assert.equal(reviews.length, 1);
    assert.equal(reviews[0].word, 'apple');
    const completedReview = value(
      await family.completeReview(principal, {
        operationId: randomUUID(),
        reviewId: reviews[0].id,
        status: 'completed',
      }),
    );
    assert.equal(completedReview.status, 'completed');
    const suggestion = value(await family.suggestion(principal, recordChildId));
    assert.equal(suggestion.kind, 'word-practice');
    assert.equal(
      value(
        await family.actSuggestion(principal, {
          operationId: randomUUID(),
          suggestionId: suggestion.id,
          action: 'adopt',
        }),
      ).adoptedAt !== null,
      true,
    );
    const share = value(
      await family.createShare(principal, {
        operationId: randomUUID(),
        childId: recordChildId,
        objectIds: [receipt.recordId],
        recipientHint: '虚构接收人',
        expiresInDays: 2,
      }),
    );
    assert(share.token.length >= 32);
    const inspection = await family.inspectForTest();
    assert(!inspection.includes(share.token) && !inspection.includes(share.code));
    await family.expireShareForTest(share.share.id);
    rejected(await family.readShareToken(share.token), 410, 'SHARE_REVOKED');
    assert.equal(
      value(await family.revokeShare(principal, share.share.id)).revokedAt !== null,
      true,
    );
    rejected(await family.readShareToken(share.token), 410, 'SHARE_REVOKED');
    // 超过旧版 200 条查询上限，凭同一份虚构模板写入独立课程。
    assert(await family.fillRecordsForTest(principal, recordInput, 202));
    const pageA = value(await family.listLearningRecords(principal, recordChildId));
    const pageB = value(
      await family.listLearningRecords(principal, recordChildId, pageA.at(-1).id),
    );
    const pageC = value(
      await family.listLearningRecords(principal, recordChildId, pageB.at(-1).id),
    );
    assert.deepEqual([pageA.length, pageB.length, pageC.length], [100, 100, 3]);
    assert.equal(new Set([...pageA, ...pageB, ...pageC].map((r) => r.id)).size, 203);
    rejected(
      await family.listLearningRecords(principal, secondChild.childId, pageA.at(-1).id),
      404,
      'RESOURCE_NOT_FOUND',
    );
    const exported = value(
      await family.createDataTask(principal, {
        operationId: randomUUID(),
        kind: 'export',
        childId: recordChildId,
        confirmation: true,
      }),
    );
    assert.equal(exported.task.status, 'completed');
    assert.match(exported.export.sha256, /^[0-9a-f]{64}$/);
    assert.notEqual(exported.export.sha256, '0'.repeat(64));
    const id = exported.export.id;
    const archive = value(await family.archiveForTest(principal, id, exported.downloadToken));
    const files = unzipSync(new Uint8Array(archive));
    assert.match(strFromU8(files['data.json']), /apple/);
    assert.equal(JSON.parse(strFromU8(files['lessons.json'])).length, 203);
    assert((await family.advanceArchiveForTest(id, 'corruption')) > 0);
    rejected(
      await family.archiveForTest(principal, id, exported.downloadToken),
      500,
      'FILE_CORRUPT',
    );
    rejected(
      await family.archiveForTest(principal, id, exported.downloadToken),
      500,
      'FILE_CORRUPT',
    );
    await family.advanceArchiveForTest(id, 'denied');
    rejected(
      await family.archiveForTest(principal, id, exported.downloadToken),
      410,
      'EXPORT_DOWNLOAD_EXPIRED',
    );
    assert.equal(await family.advanceArchiveForTest(id, 'expired'), 0);
    rejected(
      await family.archiveForTest(principal, id, exported.downloadToken),
      404,
      'RESOURCE_NOT_FOUND',
    );
    const deleted = value(
      await family.createDataTask(principal, {
        operationId: randomUUID(),
        kind: 'childDeletion',
        childId: recordChildId,
        confirmation: true,
      }),
    );
    assert.equal(deleted.task.completed, 1);
    rejected(await family.listLearningRecords(principal, recordChildId), 404, 'RESOURCE_NOT_FOUND');
    assert.equal(value(await family.listLearningRecords(principal, secondChild.childId)).length, 1);
  });
  await t.test('内部私有方法不能经RPC访问，匿名及临时课堂不能访问家庭HTTP资料', async () => {
    await assert.rejects(async () => await family.load(), /method|function|implement/i);
    const session = await worker.dispatchFetch('https://telltale.test/api/v1/session', {
      method: 'POST',
      headers: {
        Origin: 'https://telltale.test',
        'Content-Type': 'application/json',
        'X-Telltale-Request': '1',
      },
      body: JSON.stringify({
        kind: 'class',
        adultCode: '523017',
        settings: { showChinese: true, volume: 0, reduceMotion: true },
      }),
    });
    assert.equal(session.status, 201);
    const cookie = session.headers.get('set-cookie').split(';')[0];
    for (const route of ['family', `children/${childId}`, 'consents'])
      for (const identity of ['', cookie]) {
        const response = await worker.dispatchFetch(`https://telltale.test/api/v1/${route}`, {
          headers: {
            Cookie: identity,
            'X-Adult-Id': principal.adultId,
            'X-Family-Id': principal.familyId,
          },
        });
        assert.equal(response.status, 401);
        assert.equal(response.headers.get('cache-control'), 'no-store');
        assert.equal((await response.json()).error.code, 'FAMILY_IDENTITY_REQUIRED');
      }
    assert(!JSON.stringify(logs).includes('虚构小猫'));
  });
});
