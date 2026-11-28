import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
const require = createRequire(new URL('../apps/worker/package.json', import.meta.url));
const { parseSetCookie, stringifyCookie } = require('cookie');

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
        'X-CSRF-Token': family ? familyCsrf : courseCsrf,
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
        if (origin.startsWith('https:')) assert(parsed.secure);
        if (parsed.value) cookies.set(parsed.name, parsed.value);
        else cookies.delete(parsed.name);
      }
      if (data.csrf) {
        if (family) familyCsrf = data.csrf;
        else courseCsrf = data.csrf;
      }
      if (data.runtime) runtime = data.runtime;
      if (path === 'family/session' && body) {
        key = data.code ?? body.code;
        view = '';
      }
      if (data.view) view = data.view;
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
  return { request, family, command, consent, child, authorize, remove, code: () => key };
}
export async function verifyAccounts(origin, transport) {
  const first = client(origin, transport),
    second = client(origin, transport);
  const households = [];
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
      const code = owner.code();
      await owner.remove();
      await owner.request('family', undefined, 401);
      await owner.request('family/session', { action: 'login', code }, 401);
    }
  }
}
