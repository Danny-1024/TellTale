import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, randomInt, createHmac } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from './isolated-workerd.mjs';
import { sampleBook } from '../packages/contracts/dist/storybook.js';
import {
  orgSnapshot,
  verifyOrgSnapshot,
  captureOrgLedger,
  restoreOrg,
} from '../apps/worker/operations/org-backups.mjs';

function fixture(t) {
  mkdirSync('.work-dev/runtime', { recursive: true });
  const tmp = mkdtempSync(resolve('.work-dev/restore-org-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const root = join(tmp, 'state');
  mkdirSync(root);
  return { root, vault: join(tmp, 'vault'), key: randomBytes(32), output: join(tmp, 'output') };
}
const file = (root) => {
  const dir = join(root, 'v3/do/telltale-OrgStore');
  return join(
    dir,
    readdirSync(dir).find((n) => n.endsWith('.sqlite')),
  );
};
function otp() {
  const data = Buffer.alloc(8);
  data.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = createHmac('sha1', '12345678901234567890').update(data).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}
async function run(root, port, env, task) {
  const app = await serve(root, port, env);
  try {
    await task(async (token, action, data = {}, expectedVersion = 0, status = 200) => {
      const reply = await fetch(app.origin + '/api/v1/org/' + action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: app.origin,
          'X-Telltale-Request': '1',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ data, expectedVersion, operationId: randomUUID() }),
      });
      const result = await reply.json();
      assert.equal(
        reply.status,
        status,
        action + ' ' + reply.status + ' ' + (result.error?.code ?? ''),
      );
      return result;
    });
  } finally {
    await app.close();
  }
}
const grant = (learnerRef, purpose, granted = true) => ({
  learnerRef,
  purpose,
  granted,
  proof: 'test-proof',
});
function photo(permit, rgb) {
  return {
    consent: true,
    grade: 2,
    width: 1,
    height: 1,
    rgb,
    metadata: {
      owner: '合成样例',
      permit,
      theme: '自然',
      gradeBand: '1–2 年级',
      title: 'A Bird',
      titleZh: '小鸟',
      words: 'bird, tree',
      background: '观察树枝上的小鸟。',
      lesson: '小鸟',
      question: '小鸟在做什么？',
    },
  };
}
async function lesson(send, token, planId, ref, photoId) {
  for (const purpose of ['learning', 'save', 'publish'])
    await send(token, 'consent', grant(ref, purpose));
  const pin = String(randomInt(100000, 1000000));
  const { sessionId, version } = await send(token, 'start', {
    activityId: 'test-' + ref,
    learnerRefs: [ref],
    pin,
    planId,
    planVersion: 1,
  });
  await send(token, 'book-approve', {
    sessionId,
    entry: photoId ? 'picture' : 'life',
    photoId,
    book: sampleBook('cake'),
    consent: true,
    pretest: true,
  });
  const active = await send(token, 'advance', { sessionId, command: 'confirm' }, version);
  if (photoId) {
    await send(token, 'photo-list', {}, 0, 403);
    await send(token, 'book-unlink', { sessionId, photoId }, 1, 403);
    const image = await send(token, 'book-photo', { sessionId, photoId }, 1);
    assert.deepEqual(Object.keys(image).sort(), ['credit', 'height', 'rgb', 'width']);
    assert.equal(image.rgb, 'AQID');
    assert(!image.credit.includes('PRIVATE'));
  }
  await send(token, 'advance', { sessionId, command: 'finish', pin, games: 3 }, active.version);
  const { words, wordVersion } = await send(token, 'impact-card', { sessionId });
  await send(token, 'impact-note', {
    sessionId,
    reason: '',
    note: {
      size: 4,
      minutes: 25,
      mode: 'personal',
      early: false,
      issue: '',
      observations: ['yes', 'yes', 'unknown', 'declined'],
      stories: 1,
      works: 1,
      paper: false,
    },
  });
  await send(
    token,
    'impact-scores',
    {
      sessionId,
      words,
      wordVersion,
      reason: '',
      rows: [
        {
          ref,
          pre: '10000',
          post: '11110',
          role: 'lead',
          order: 'first',
          delayed: '',
          followId: '',
          reason: '',
        },
      ],
    },
    1,
  );
  const input = { sessionId, ref };
  const report = await send(token, 'impact-personal', input);
  assert(report.story && report.post === '11110');
  return { input, report };
}

test('未启用机构时，空清单经过认证后可与家庭恢复目录共存', (t) => {
  const opts = fixture(t);
  const info = orgSnapshot(opts);
  assert.equal(info.objects, 0);
  const args = { ...opts, id: info.id };
  mkdirSync(join(opts.output, 'v3/do/telltale-FamilyStore'), { recursive: true });
  assert.deepEqual(restoreOrg({ ...args, ledger: captureOrgLedger(args) }), info);
});
test(
  '机构真实 workerd 停写冻结后移除原卷，恢复仅保留有效授权、测评与作品',
  { timeout: 95000 },
  async (t) => {
    const opts = fixture(t);
    const { root, vault, output } = opts;
    const env = join(root, '..', 'fixture.env');
    const secret = randomUUID();
    writeFileSync(
      env,
      'ORG_ADMIN_SECRET=' +
        secret +
        '\nORG_TOTP_SECRET=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ\nORG_BUDGET_STAGE=development\n',
      { mode: 0o600 },
    );
    let admin, actor, former, unused, kept, removed, unsaved, released, retained;
    const request = photo('PRIVATE-RETIRE', 'AQID');
    await run(root, 8851, env, async (send) => {
      admin = (await send('', 'admin', { orgId: 'test-restore', secret, otp: otp() })).token;
      const invite = async () => (await send(admin, 'invite', { groupId: 'g1' })).inviteCode;
      actor = await send('', 'redeem', { inviteCode: await invite() });
      former = await send('', 'redeem', { inviteCode: await invite() });
      const { inviteCode } = await send(admin, 'invite', { groupId: 'g2' });
      const outsider = await send('', 'redeem', { inviteCode });
      await send(admin, 'photo-save', request, 0, 403);
      await send(actor.token, 'photo-save', { ...request, consent: false }, 0, 400);
      await send(actor.token, 'photo-save', { ...request, exif: 'gps' }, 0, 400);
      released = await send(actor.token, 'photo-save', request);
      const selected = { photoId: released.photoId, grade: 2 };
      assert.equal((await send(former.token, 'photo-get', selected)).rgb, request.rgb);
      await send(former.token, 'photo-get', { ...selected, grade: 5 }, 0, 409);
      await send(outsider.token, 'photo-get', selected, 0, 409);
      await send(outsider.token, 'photo-revoke', { photoId: selected.photoId }, 1, 409);
      retained = await send(actor.token, 'photo-save', {
        ...photo('REMAIN', 'BwgJ'.repeat(512 * 512)),
        width: 512,
        height: 512,
      });
      assert.deepEqual((await send(outsider.token, 'photo-list')).items, []);
      unused = await invite();
      const { planId } = await send(actor.token, 'generate', {
        theme: '过年',
        grade: 2,
        size: 4,
        level: '英语起步',
        minutes: 25,
        useAI: false,
      });
      kept = await lesson(send, actor.token, planId, 'L01', released.photoId);
      removed = await lesson(send, actor.token, planId, 'L02');
      unsaved = await lesson(send, actor.token, planId, 'L03');
    });
    const info = orgSnapshot(opts);
    const args = { ...opts, id: info.id };
    assert.equal(info.organizations, 1);
    assert.equal(info.objects, 1);
    assert.deepEqual(verifyOrgSnapshot(args), info);
    const archive = join(vault, 'organizations', info.id);
    const path = join(
      archive,
      readdirSync(archive).find((n) => n.endsWith('.sqlite.enc')),
    );
    const bytes = readFileSync(path);
    assert(!bytes.includes('SQLite format 3') && !bytes.includes('test-proof'));
    assert.throws(() => verifyOrgSnapshot({ ...args, key: randomBytes(32) }), /AUTHENTICATION/);
    assert.throws(() => verifyOrgSnapshot({ ...args, now: Date.now() + 30 * 86400000 }), /EXPIRED/);
    await run(root, 8852, env, async (send) => {
      const { photoId } = released;
      const { sessionId } = kept.input;
      assert.equal((await send(actor.token, 'book', { sessionId })).photoId, photoId);
      await send(former.token, 'photo-revoke', { photoId }, 1);
      await send(actor.token, 'book-photo', { sessionId, photoId }, 1, 409);
      assert.equal((await send(actor.token, 'book', { sessionId })).photoId, undefined);
      await send(actor.token, 'consent', grant('L02', 'learning', false), 1);
      await send(actor.token, 'consent', grant('L03', 'save', false), 1);
      await send(actor.token, 'consent', grant('L03', 'publish', false), 1);
      await send(admin, 'revoke', { memberId: former.member.memberId });
      await send(actor.token, 'impact-personal', removed.input, 0, 403);
      assert.equal((await send(actor.token, 'impact-personal', unsaved.input)).story, null);
    });
    const start = Date.now();
    const ledger = captureOrgLedger(args);
    assert(!ledger.includes('test-proof'));
    rmSync(root, { recursive: true });
    assert.throws(() => captureOrgLedger(args), /SOURCE_MISSING/);
    assert.throws(() => captureOrgLedger({ ...args, root: vault }), /SOURCE_MISSING/);
    assert.throws(() => restoreOrg(args), /LEDGER_REQUIRED/);
    assert.throws(() => restoreOrg({ ...args, ledger, now: Date.now() + 300000 }), /STALE/);
    const tampered = Buffer.from(ledger);
    tampered[30] ^= 1;
    assert.throws(() => restoreOrg({ ...args, ledger: tampered }), /AUTHENTICATION/);
    writeFileSync(path, bytes.subarray(0, -1));
    assert.throws(() => restoreOrg({ ...args, ledger }), /AUTHENTICATION/);
    assert(!existsSync(join(output, 'v3/do/telltale-OrgStore')));
    writeFileSync(path, bytes);
    assert.deepEqual(restoreOrg({ ...args, ledger }), info);
    assert.throws(() => restoreOrg({ ...args, ledger }), /OUTPUT_EXISTS/);
    const db = new DatabaseSync(file(output), { readOnly: true });
    try {
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
      for (const table of [
        'org_logins',
        'org_invites',
        'org_operations',
        'org_plan_operations',
        'org_service_op',
      ])
        assert.equal(db.prepare('SELECT 1 FROM sqlite_schema WHERE name=?').get(table), undefined);
      assert.equal(db.prepare('SELECT count(*) AS n FROM org_books').get().n, 1);
      assert.equal(db.prepare('SELECT count(*) AS n FROM org_photo_links').get().n, 0);
      assert.equal(db.prepare('SELECT count(*) AS n FROM org_photo_revoked').get().n, 1);
      assert.equal(db.prepare('SELECT count(*) AS n FROM org_photos').get().n, 1);
      assert(!readFileSync(file(output)).includes('PRIVATE-RETIRE'));
      assert.equal(db.prepare('SELECT count(*) AS n FROM impact_answers').get().n, 2);
      assert.equal(db.prepare('SELECT count(*) AS n FROM org_grants WHERE granted=1').get().n, 6);
      assert.equal(
        db
          .prepare(
            'SELECT count(*) AS n FROM org_grants WHERE granted=0 AND version=2 AND learner_ref IS NULL AND proof IS NULL AND grant_id IS NULL',
          )
          .get().n,
        3,
      );
      assert.equal(
        db
          .prepare('SELECT 1 FROM org_grants WHERE learner_ref=? AND purpose=?')
          .get('L03', 'publish'),
        undefined,
      );
    } finally {
      db.close();
    }
    t.diagnostic(
      '快照 ' + info.id + '，冻结、移除原卷、损坏拒绝及恢复读回 ' + (Date.now() - start) + ' ms',
    );
    await run(output, 8853, env, async (send) => {
      await send(admin, 'members', {}, 0, 401);
      await send(actor.token, 'sessions', {}, 0, 401);
      await send('', 'redeem', { inviteCode: unused }, 0, 401);
      await send('', 'login', { loginCode: former.loginCode }, 0, 401);
      const { token } = await send('', 'login', { loginCode: actor.loginCode });
      assert.deepEqual((await send(token, 'photo-list')).items, [retained]);
      await send(token, 'photo-save', request, 0, 409);
      await send(token, 'photo-get', { photoId: released.photoId, grade: 2 }, 0, 409);
      assert.equal(
        (await send(token, 'photo-get', { photoId: retained.photoId, grade: 2 })).rgb.length,
        512 * 512 * 4,
      );
      await send(token, 'consent', grant('L02', 'learning'), 0, 409);
      assert.deepEqual(await send(token, 'impact-personal', kept.input), kept.report);
      await send(token, 'impact-personal', removed.input, 0, 403);
      assert.deepEqual(await send(token, 'impact-personal', unsaved.input), {
        ...unsaved.report,
        story: null,
      });
    });
    t.diagnostic('含恢复后 workerd 启动、旧凭证拒绝和个人报告抽查 ' + (Date.now() - start) + ' ms');
  },
);
