import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID, createHash, randomInt } from 'node:crypto';
const require = createRequire(new URL('../apps/worker/package.json', import.meta.url));
const { parseSetCookie, stringifyCookie } = require('cookie');
const { decode } = require('fast-png');
const { unzipSync, strFromU8 } = require('fflate');

// 只使用被测服务真实签发的 Cookie、CSRF 和运行令牌，输出不包含任何凭据或用户内容。
export function client(origin, transport = fetch) {
  const cookies = new Map();
  let familyCsrf = '',
    courseCsrf = '',
    runtime = '',
    view = '',
    key = '';
  const request = async (path, body, status = 200, options = {}) => {
    const family = path.startsWith('family');
    const method = options.method ?? (body === undefined ? 'GET' : 'POST');
    const response = await transport(origin + '/api/v1/' + path, {
      method,
      redirect: 'error',
      headers: {
        Cookie: stringifyCookie(Object.fromEntries(cookies)),
        Origin: origin,
        'X-Telltale-Request': '1',
        'Content-Type': 'application/json',
        'X-CSRF-Token':
          family || (path === 'session' && body?.kind === 'family') ? familyCsrf : courseCsrf,
        ...(runtime && !family ? { 'X-Runtime-Token': runtime } : {}),
        ...(view && family ? { 'X-Record-View': view } : {}),
        ...(options.verify ? { 'X-Adult-Code': key } : {}),
        ...options.headers,
      },
      ...(body === undefined ? {} : { body: options.binary ? body : JSON.stringify(body) }),
    });
    const type = response.headers.get('content-type') ?? '';
    const data = type.includes('json')
      ? await response.json()
      : new Uint8Array(await response.arrayBuffer());
    assert.equal(
      response.status,
      status,
      method + ' ' + path.split('?')[0] + ' ' + response.status + ' ' + (data?.error?.code ?? ''),
    );
    assert.equal(response.headers.get('cache-control'), 'no-store');
    if (response.ok) {
      for (const header of response.headers.getSetCookie()) {
        const parsed = parseSetCookie(header);
        assert(parsed.httpOnly && parsed.path === '/');
        if (origin.startsWith('https:')) {
          assert(parsed.secure, 'HTTPS requires Secure');
          assert(parsed.name.startsWith('__Host-'), 'host-only cookie required');
        }
        if (parsed.value) cookies.set(parsed.name, parsed.value);
        else cookies.delete(parsed.name);
      }
      if (data?.csrf) {
        if (family) familyCsrf = data.csrf;
        else courseCsrf = data.csrf;
      }
      if (data?.runtime) runtime = data.runtime;
      if (path === 'family/session' && body) {
        key = data.code ?? body.code;
        view = '';
      }
      if (data?.view) view = data.view;
    }
    return data;
  };
  const family = async () => (await request('family')).family;
  const command = async (action, fields = {}, verify = false) =>
    request(
      'family/commands',
      { action, operationId: randomUUID(), expectedRevision: (await family()).revision, ...fields },
      200,
      { verify },
    );
  const consent = (kind, granted = true) =>
    command(
      'setConsent',
      { kind, granted, guardianDeclared: true, policyVersion: 'family-2026-12-10' },
      !granted,
    );
  const child = async (nickname) =>
    (
      await command('createChild', {
        profile: { nickname, gradeBand: '1-2', englishStart: 'new', avatarId: 'cat' },
      })
    ).childId;
  const authorize = async (childId) =>
    request('family/record-access', { childId }, 200, { verify: true });
  const remove = async () =>
    request(
      'family/data-tasks',
      { operationId: randomUUID(), kind: 'familyDeletion', childId: null, confirmation: true },
      200,
      { verify: true },
    );
  const leave = async (status = 200, options = { verify: true }) =>
    request(
      'family/data-tasks',
      { operationId: randomUUID(), kind: 'adultDeletion', childId: null, confirmation: true },
      status,
      options,
    );
  return { request, family, command, consent, child, authorize, remove, leave, code: () => key };
}
export async function verifyAccounts(origin, transport) {
  const first = client(origin, transport),
    second = client(origin, transport);
  const households = [],
    partners = new Map();
  try {
    for (const owner of [first, second]) {
      const partner = client(origin, transport);
      await owner.request('family/session', { action: 'register' }, 201);
      households.push(owner);
      const initial = await owner.family();
      assert.equal(initial.adults.length, 1);
      assert(Object.values(initial.consents).every((x) => !x.granted));
      const invite = await owner.request('family/invitations', {}, 200, { verify: true });
      await partner.request('family/session', { action: 'join', code: invite.code }, 201);
      partners.set(owner, partner);
      assert(partner.code() !== owner.code());
      assert.equal((await partner.family()).adults.length, 2);
      await client(origin, transport).request(
        'family/session',
        { action: 'join', code: invite.code },
        401,
      );
      for (const kind of ['learningRecords', 'adultVoice', 'artworkSharing'])
        await owner.consent(kind);
      const a = await owner.child('试用小猫'),
        b = await partner.child('试用小熊');
      assert.equal((await owner.family()).children.length, 2);
      await partner.authorize(a);
      assert.equal((await partner.request('family/records?childId=' + a)).length, 0);
      await partner.authorize(b);
      await partner.request('family/records?childId=' + a, undefined, 403);
      await partner.request('family/records?childId=' + b);
      const code = partner.code();
      await partner.request('family/session', undefined, 200, { method: 'DELETE' });
      await partner.request('family', undefined, 401);
      await partner.request('family/session', { action: 'login', code }, 201);
      assert.equal((await partner.family()).id, initial.id);
      await partner.request('family/invitations', {}, 403, {
        headers: { 'X-Adult-Code': owner.code() },
      });
      await partner.request('family/invitations', {}, 403, {
        verify: true,
        headers: { 'X-CSRF-Token': '' },
      });
    }
    for (const owner of households) {
      const other = owner === first ? second : first;
      for (const child of (await other.family()).children) {
        await owner.request('family/record-access', { childId: child.id }, 404, { verify: true });
        await owner.request('family/records?childId=' + child.id, undefined, 404);
      }
    }
  } finally {
    for (const owner of households) {
      const partner = partners.get(owner);
      if (partner && (await owner.family()).adults.length > 1) {
        const companion = client(origin, transport);
        const partnerCode = partner.code();
        await companion.request('family/session', { action: 'login', code: partnerCode }, 201);
        const pending = await partner.request('family/invitations', {}, 200, { verify: true });
        const profiles = (await owner.family()).children;
        // 多成人家庭不允许单人清空其余成员。个人注销撤销其他浏览器的会话和未使用的邀请。
        await owner.request(
          'family/data-tasks',
          { operationId: randomUUID(), kind: 'familyDeletion', childId: null, confirmation: true },
          409,
          { verify: true },
        );
        await partner.leave(403, { headers: { 'X-Adult-Code': owner.code() } });
        await partner.leave(403, {});
        assert.equal((await partner.leave()).task.status, 'completed');
        await partner.request('family', undefined, 401);
        await companion.request('family/session', undefined, 401);
        await companion.request('family/session', { action: 'login', code: partnerCode }, 401);
        await companion.request('family/session', { action: 'join', code: pending.code }, 401);
        assert.deepEqual((await owner.family()).children, profiles);
        assert.equal((await owner.family()).adults.length, 1);
        await owner.leave(409);
      }
      const code = owner.code();
      await owner.remove();
      await owner.request('family', undefined, 401);
      await owner.request('family/session', { action: 'login', code }, 401);
    }
  }
}

// 未同意长期记录时，明确退出家庭。临时学习只使用单独的口令和已备好的示例，注销始终只影响此次测试的家庭。
export async function verifyEphemeralSample(origin, transport = fetch) {
  const user = client(origin, transport);
  const req = user.request;
  const settings = { gradeBand: '1-2', showChinese: true, volume: 0.5, reduceMotion: true };
  const pin = String(randomInt(100000, 1000000));
  const config = { kind: 'sample', settings, adultCode: pin };
  const proof = { headers: { 'X-Adult-Code': pin } };
  const command = (action, fields = {}, status = 200) =>
    req('course/' + action, { operationId: randomUUID(), ...fields }, status);
  await req('family/session', { action: 'register' }, 201);
  let loggedIn = true,
    opened = false,
    child = false;
  try {
    const family = await user.family();
    assert.equal(family.children.length, 0);
    assert(!family.consents.learningRecords.granted);
    await req('session', config, 403);
    await req('family/session', undefined, 200, { method: 'DELETE' });
    loggedIn = false;
    await req('family', undefined, 401);
    const created = await req('session', config, 201);
    opened = true;
    assert.equal(created.session.kind, 'sample');
    assert.equal(created.session.requiresAdultCode, true);
    assert(!created.session.classVoice && !created.session.familyPreparation);
    const rejected = await command(
      'generate',
      { source: '公园里的小狗和小猫一起找到了一个红色的球。', difficulty: 'L', confirmed: true },
      403,
    );
    assert.equal(rejected.error.code, 'SAMPLE_ONLY');
    // 提交有效的合成 WAV，确保拒绝来自示例课权限，而非文件格式。
    const { WaveFile } = require('wavefile');
    const voice = new WaveFile();
    voice.fromScratch(1, 16000, '16', new Int16Array(16000).fill(185));
    const forbidden = await req('course/speech/asr', voice.toBuffer(), 403, {
      binary: true,
      headers: {
        ...proof.headers,
        'X-Voice-Confirmed': '1',
        'Content-Type': 'audio/wav',
        'X-Audio-Duration-Ms': '1000',
      },
    });
    assert.equal(forbidden.error.code, 'SAMPLE_ONLY');
    await command('sample', { sampleId: 'park-morning' });
    const { lesson, answers } = await req('course/review');
    const { revision } = lesson;
    const approved = await command('approve', { revision, checks: Array(5).fill(true), settings });
    child = true;
    assert(
      !/"(raw|answers|hints|childId|familyId|adultId)"\s*:/.test(JSON.stringify(approved.session)),
    );
    await req('course/review', undefined, 403);
    await command('event', { kind: 'sentence', targetId: lesson.sentences[0].id });
    await command('event', { kind: 'rest', targetId: '' });
    let submitted = 0;
    for (const ex of lesson.exercises) {
      for (const leftId of ex.type === 'match' ? ex.left.map((o) => o.id) : [null]) {
        const optionId = leftId ? answers[ex.id][leftId] : answers[ex.id];
        const result = await command('answer', {
          revision,
          exerciseId: ex.id,
          leftId,
          optionId,
          skip: false,
        });
        assert.equal(result.attempt.result, 'correct');
        submitted++;
      }
    }
    const final = await command('finish', { reason: 'completed' });
    assert.equal(final.session.summary.attempts.length, submitted);
    await req('course/report');
    const unlocked = await req('course/unlock', {}, 200, proof);
    child = false;
    assert(!unlocked.session.groupSummary);
    await req('course/close', {});
    opened = false;
    await req('session', undefined, 401);
    await req('family/session', { action: 'login', code: user.code() }, 201);
    loggedIn = true;
    const after = await user.family();
    assert.deepEqual(after.children, []);
    assert.equal(after.revision, family.revision);
    assert(!after.consents.learningRecords.granted);
    return { sample: true, submitted, familyUnchanged: true, recordingDenied: true, closed: true };
  } finally {
    if (child) await req('course/unlock', {}, 200, proof);
    if (opened) await req('course/close', {});
    if (!loggedIn) await req('family/session', { action: 'login', code: user.code() }, 201);
    await user.remove();
  }
}

// 测试用答题依据来自成人审核响应。儿童模式的请求只携带当前课堂凭据，不读取任何内部状态。
export async function verifyLearning(origin, transport, hooks = {}) {
  const parent = client(origin, transport);
  await parent.request('family/session', { action: 'register' }, 201);
  const settings = { showChinese: true, volume: 0.8, reduceMotion: true };
  const req = parent.request;
  const command = (name, body, status = 200) =>
    req('course/' + name, { operationId: randomUUID(), ...body }, status);
  let inChild = false;
  try {
    await parent.consent('learningRecords');
    await parent.consent('artworkSharing');
    await parent.consent('adultVoice');
    const first = await parent.child('小兔验收'),
      second = await parent.child('小猫验收');
    const open = (id, reviewKeys = [], status = 201) =>
      req('session', { kind: 'family', childId: id, settings, reviewKeys }, status);
    assert.equal((await open(first)).session.kind, 'family');
    assert.equal((await open(second, [], 409)).error.code, 'COURSE_ACTIVE');
    const work = { parent, first, second, settings, command, req };
    if (hooks.before) await hooks.before(work);
    if (hooks.prepare) await hooks.prepare(work);
    else await command('sample', { sampleId: 'park-morning' });
    const review = await req('course/review');
    const { lesson, answers } = review;
    const revision = lesson.revision;
    if (hooks.audio) await hooks.audio({ ...work, lesson, review });
    const approvedSettings = {
      ...settings,
      showChinese: false,
      volume: 0.35,
      reduceMotion: false,
      gradeBand: '1-2',
    };
    const approval = await command('approve', {
      revision,
      checks: Array(5).fill(true),
      settings: approvedSettings,
    });
    inChild = true;
    assert.equal(approval.session.mode, 'child');
    assert(
      !/"(raw|answers|hints|adultId|childId|familyId|familyPreparation|sessionHash)"\s*:/.test(
        JSON.stringify(approval.session),
      ),
    );
    await req('family', undefined, 403);
    await req('family/session', { action: 'register' }, 403);
    await req('family/session', undefined, 403, { method: 'DELETE' });
    await req('course/review', undefined, 403);
    await req('course/unlock', {}, 403);
    await open(second, [], 403);
    if (hooks.child) await hooks.child({ ...work, lesson: approval.session.lesson });
    for (const sentence of lesson.sentences)
      await command('event', { kind: 'sentence', targetId: sentence.id });
    await command('event', { kind: 'word', targetId: lesson.words[0].id });
    await command('event', { kind: 'rest', targetId: '' });
    let attempts = 0;
    for (const exercise of lesson.exercises) {
      const answer = answers[exercise.id];
      for (const leftId of exercise.type === 'match' ? exercise.left.map((l) => l.id) : [null]) {
        const optionId = leftId ? answer[leftId] : answer;
        const result = await command('answer', {
          revision,
          exerciseId: exercise.id,
          leftId,
          optionId,
          skip: false,
        });
        assert.equal(result.attempt.result, 'correct');
        attempts++;
      }
    }
    const finish = { operationId: randomUUID(), reason: 'completed' };
    await req('course/finish', finish);
    await req('course/finish', finish);
    await req('course/adopt', {}, 403);
    await req('course/unlock', {}, 200, { verify: true });
    inChild = false;
    if (hooks.unlocked) await hooks.unlocked({ ...work, lesson: approval.session.lesson });
    assert.equal((await req('course/adopt', {})).childId, first);
    assert.equal((await req('course/adopt', {})).childId, first);
    await req('course/close', {});
    await parent.authorize(first);
    const records = await req('family/records?childId=' + first);
    assert.equal(records.length, 1);
    assert.equal(records[0].attempts.length, attempts);
    assert.equal(records[0].contentVersionId, lesson.id);
    assert(records[0].wordEvidence.some((w) => w.independentCount > 0));
    const questions = records[0].wordEvidence.flatMap((e) => e.questions);
    assert.equal(questions.length, attempts);
    assert.equal(new Set(questions.map((q) => q.attemptIndex)).size, attempts);
    assert.equal(new Set(questions.map((q) => q.type)).size, 3);
    assert(questions.every((q) => q.prompt && !('answers' in q)));
    assert.equal((await req('family/reviews?childId=' + first)).length, 0);
    await req('family/records', {}, 403);
    await req('family/reviews/complete', {}, 403);
    const tip = await req('family/suggestion?childId=' + first);
    assert(tip.adoptedAt);
    const feedback = (action, status = 200, options = {}) =>
      req(
        'family/suggestions',
        { operationId: randomUUID(), suggestionId: tip.id, action },
        status,
        options,
      );
    await feedback('clear', 403, { headers: { 'X-Record-View': '' } });
    assert.equal((await feedback('adopt')).adoptedAt, tip.adoptedAt);
    assert.equal((await feedback('clear')).adoptedAt, null);
    assert.equal((await feedback('not_helpful')).adoptedAt, null);
    assert.equal((await feedback('adopt')).feedback, null);
    assert.equal((await feedback('helpful')).feedback, 'helpful');
    // 清除原课堂后才尝试从家庭读取。编码、文件摘要和儿童隔离都走实际 HTTP 入口。
    const artwork = (child) => 'family/artwork?childId=' + child + '&recordId=' + records[0].id;
    await req(artwork(first), undefined, 403, { headers: { 'X-Record-View': '' } });
    const png = await req(artwork(first));
    const decoded = decode(png, { checkCrc: true });
    assert.equal(decoded.width, 1080);
    assert(decoded.height > 800 && decoded.height <= 8000);
    assert(Buffer.from(png).equals(Buffer.from(await req(artwork(first)))));
    const exported = await req(
      'family/data-tasks',
      { kind: 'export', childId: first, operationId: randomUUID(), confirmation: true },
      200,
      { verify: true },
    );
    const currentTask = await req('family/data-tasks/' + exported.task.id);
    assert.equal(currentTask.status, 'completed');
    assert.equal(currentTask.kind, 'export');
    const archivePath = 'family/exports/' + exported.export.id + '/download';
    await req(archivePath, undefined, 403);
    const options = { headers: { 'X-Download-Token': exported.downloadToken } };
    const archive = await req(archivePath, undefined, 200, options);
    const files = unzipSync(archive);
    const manifest = JSON.parse(strFromU8(files['manifest.json']));
    assert.equal(manifest.fileCount, Object.keys(files).length);
    for (const file of Object.keys(files)) {
      if (file === 'manifest.json') continue;
      assert.equal(manifest.sha256[file], createHash('sha256').update(files[file]).digest('hex'));
      if (file.endsWith('.csv'))
        assert.equal(Buffer.from(files[file].slice(0, 3)).toString('hex'), 'efbbbf');
    }
    const works = JSON.parse(strFromU8(files['artworks/index.json']));
    assert.equal(works.length, 1);
    assert(Buffer.from(png).equals(Buffer.from(files[works[0].path])));
    assert.equal(JSON.parse(strFromU8(files['content-versions.json']))[0].lesson.id, lesson.id);
    const payload = strFromU8(files['data.json']);
    assert(
      !payload.includes(second) &&
        !payload.includes(parent.code()) &&
        !payload.includes('"answers"'),
    );
    assert(
      Buffer.from(archive).equals(Buffer.from(await req(archivePath, undefined, 200, options))),
    );
    // 同一儿童由不同成人分别分享和导出，注销其中一个账号时必须保留另一位成人的文件。
    const contributor = client(origin, transport);
    const invited = await req('family/invitations', {}, 200, { verify: true });
    await contributor.request('family/session', { action: 'join', code: invited.code }, 201);
    const guest = client(origin, transport);
    let contributed, temporaryExport;
    try {
      contributed = await contributor.request(
        'family/shares',
        {
          scope: 'course',
          operationId: randomUUID(),
          childId: first,
          objectIds: [records[0].id],
          recipientHint: '虚构接收人',
          expiresInDays: 1,
        },
        200,
        { verify: true },
      );
      const shares = await req('family/shares?childId=' + first);
      assert(shares.some((item) => item.id === contributed.share.id));
      await guest.request('shared/verify', { token: contributed.token, code: contributed.code });
      await guest.request('shared/content', undefined, 200, {
        headers: { 'X-Share-Link': contributed.token },
      });
      temporaryExport = await contributor.request(
        'family/data-tasks',
        { kind: 'export', childId: first, operationId: randomUUID(), confirmation: true },
        200,
        { verify: true },
      );
      await contributor.request('session', { kind: 'family', childId: first, settings }, 201);
    } finally {
      await contributor.leave();
    }
    await contributor.request('session', undefined, 401);
    await guest.request('shared/content', undefined, 410, {
      headers: { 'X-Share-Link': contributed.token },
    });
    await req('family/exports/' + temporaryExport.export.id + '/download', undefined, 404, {
      headers: { 'X-Download-Token': temporaryExport.downloadToken },
    });
    assert(
      Buffer.from(archive).equals(Buffer.from(await req(archivePath, undefined, 200, options))),
    );
    // 用完全独立的 Cookie 容器验证链接不能单独读取、接收码只能消费一次、撤销立即拦截。
    const receiver = client(origin, transport),
      otherReceiver = client(origin, transport);
    for (const scope of ['artwork', 'course', 'words']) {
      const input = {
        scope,
        operationId: randomUUID(),
        childId: first,
        objectIds: [records[0].id],
        recipientHint: '测试接收人',
        expiresInDays: 1,
      };
      const share = await req('family/shares', input, 200, { verify: true });
      assert(share.code?.length === 32 && share.token?.length === 64);
      const retry = await req('family/shares', input, 200, { verify: true });
      assert(retry.share.id === share.share.id && !retry.code && !retry.token);
      const access = { headers: { 'X-Share-Link': share.token } };
      const verify = { token: share.token, code: share.code };
      await receiver.request('shared/content', undefined, 403, access);
      await otherReceiver.request('shared/verify', { ...verify, code: 'a'.repeat(32) }, 403);
      await receiver.request('shared/verify', verify, 403, {
        headers: { Origin: 'https://example.invalid' },
      });
      await receiver.request('shared/verify', verify);
      await otherReceiver.request('shared/verify', verify, 403);
      await otherReceiver.request('shared/content', undefined, 403, access);
      const result = await receiver.request('shared/content', undefined, 200, access);
      assert.equal(result.scope, scope);
      assert.equal(result.items.length, 1);
      const text = JSON.stringify(result);
      assert(
        !/adultId|familyId|childId|objectIds|exerciseId|nickname|answers|operationId|sessionHash|wordKey|recipientHint|raw|hints|attempts/.test(
          text,
        ),
      );
      assert(!text.includes(first) && !text.includes(second) && !text.includes(parent.code()));
      if (scope === 'artwork') {
        const sharedPng = await receiver.request('shared/artwork', undefined, 200, access);
        assert(Buffer.from(sharedPng).equals(Buffer.from(png)));
      } else {
        await receiver.request('shared/artwork', undefined, 404, access);
        if (scope === 'course')
          assert.equal(result.items[0].sentences.length, lesson.sentences.length);
        if (scope === 'words')
          assert.equal(result.items[0].words.length, records[0].wordEvidence.length);
      }
      if (scope === 'words') await parent.consent('artworkSharing', false);
      else
        await req('family/shares/' + share.share.id, undefined, 200, {
          method: 'DELETE',
          verify: true,
        });
      await receiver.request('shared/content', undefined, 410, access);
      await receiver.request('shared/artwork', undefined, 410, access);
    }
    if (hooks.records) await hooks.records({ ...work, records, png });
    await parent.authorize(second);
    await req(artwork(first), undefined, 403);
    await req(artwork(second), undefined, 404);
    assert.equal((await req('family/records?childId=' + second)).length, 0);
    assert.equal(await req('family/suggestion?childId=' + second), null);
    await feedback('clear', 403);
    const unrelated = await open(second);
    assert.equal(unrelated.session.familyPreparation.suggestion, undefined);
    assert.equal(unrelated.session.settings.volume, settings.volume);
    await req('course/close', {});
    const word = records[0].wordEvidence[0].wordKey;
    await open(second, [word], 404);
    const next = await open(first, [word]);
    assert.equal(next.session.familyPreparation.reviewWords.length, 1);
    assert(next.session.familyPreparation.suggestion.includes(tip.title));
    assert.deepEqual(next.session.settings, approvedSettings);
    assert.equal(next.session.familyPreparation.difficulty, lesson.difficulty);
    await req('course/close', {});
    await parent.consent('learningRecords', false);
    assert.equal((await parent.family()).children.length, 0);
    await req(archivePath, undefined, 404, options);
    return {
      attempts,
      words: records[0].wordEvidence.length,
      records: records.length,
      isolated: true,
      book: [decoded.width, decoded.height],
      zipFiles: manifest.fileCount,
      shareScopes: 3,
    };
  } finally {
    if (inChild) await req('course/unlock', {}, 200, { verify: true });
    await parent.remove();
  }
}

// 临时机构端只用本课口令，支持复用真实供应商的在线流程。清理只针对本次创建的课堂。
export async function verifyClass(origin, transport, audio, prepareAudio, checkPlayback) {
  const { request: req } = client(origin, transport);
  const settings = { gradeBand: '3-4', showChinese: true, volume: 0.7, reduceMotion: true };
  const adultCode = String(randomInt(100000, 1000000));
  const wrong = adultCode === '111111' ? '222222' : '111111';
  const config = { kind: 'class', settings, adultCode, groupSize: 16 };
  const command = (action, fields = {}, status = 200) =>
    req('course/' + action, { operationId: randomUUID(), ...fields }, status);
  const proof = { headers: { 'X-Adult-Code': adultCode } };
  const asr = (status = 200, headers = {}) =>
    req('course/speech/asr', audio, status, {
      binary: true,
      headers: {
        ...proof.headers,
        'Content-Type': 'audio/wav',
        'X-Voice-Confirmed': '1',
        ...headers,
      },
    });
  await req('session', { ...config, groupSize: 0 }, 400);
  await req('session', { ...config, settings: { ...settings, gradeBand: '0-1' } }, 400);
  const created = await req('session', config, 201);
  let child = false;
  try {
    assert.equal(created.session.classVoice, true);
    assert.deepEqual(created.session.settings, settings);
    await req('family', undefined, 401);
    await asr(403, { 'X-Voice-Confirmed': '' });
    await asr(403, { 'X-CSRF-Token': '' });
    await asr(403, { 'X-Adult-Code': wrong });
    const result = await asr();
    assert(result.text.trim().length > 0);
    await command('sample', { sampleId: 'park-morning' });
    await asr(403);
    const review = await req('course/review');
    const { lesson, answers } = review;
    const { revision } = lesson,
      checks = Array(5).fill(true);
    if (prepareAudio) await prepareAudio({ lesson, review, req, command, settings });
    const start = await command('approve', { revision, checks, settings });
    child = true;
    if (checkPlayback) await checkPlayback({ lesson: start.session.lesson, req });
    assert(!start.session.groupSummary && !start.session.classVoice && !start.session.groupSize);
    await req('course/review', undefined, 403);
    await req('course/report', undefined, 409);
    await asr(403);
    const sentence = lesson.sentences[0];
    await command('event', { kind: 'sentence', targetId: sentence.id });
    await command('event', { kind: 'rest', targetId: '' });
    const choice = lesson.exercises.find((e) => e.type === 'choice');
    const correct = answers[choice.id];
    const wrongId = choice.options.find((o) => o.id !== correct).id;
    for (const optionId of [wrongId, correct])
      await command('answer', {
        revision,
        exerciseId: choice.id,
        leftId: null,
        optionId,
        skip: false,
      });
    const final = await command('finish', { reason: 'early' });
    assert(!final.session.groupSummary);
    await req('course/unlock', {}, 403, { headers: { 'X-Adult-Code': wrong } });
    // 儿童可预览本课内容，不能读取机构人数和成人摘要。
    const preview = await req('course/report');
    assert(!/groupSummary|groupSize|participants|answers|adultCode/.test(JSON.stringify(preview)));
    await req('course/report', undefined, 403, { headers: { 'X-Runtime-Token': '' } });
    const unlocked = await req('course/unlock', {}, 200, proof);
    child = false;
    const group = unlocked.session.groupSummary;
    assert.deepEqual(group, {
      participants: 16,
      correct: 1,
      incorrect: 1,
      hints: 0,
      adultHelp: 0,
      replays: 0,
      rests: 1,
    });
    assert.equal((await req('course/report')).summary.reason, 'early');
    return {
      transcriptLength: result.text.length,
      group,
      lessonItems: lesson.sentences.length + lesson.words.length,
    };
  } finally {
    if (child) await req('course/unlock', {}, 200, proof);
    await req('course/close', {});
    await req('session', undefined, 401);
  }
}
