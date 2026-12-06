import assert from 'node:assert/strict';
import test from 'node:test';
import {
  issueFamilyIdentityAssertion,
  issueFamilySession,
  readFamilyIdentityAssertion,
  readFamilySession,
} from '../apps/worker/src/family-session.ts';

const principal = {
  familyId: '10000000-0000-4000-8000-000000000001',
  adultId: '10000000-0000-4000-8000-000000000002',
  mode: 'adult' as const,
};
const now = Date.parse('2026-12-20T04:00:00.000Z');

test('签名家庭会话只接受未过期且完整的成人主体', async () => {
  const csrf = 'a'.repeat(64);
  const token = await issueFamilySession(principal, csrf, 'fictional-secret', now, 60_000);
  const request = new Request('https://telltale.test/api/v1/family', {
    headers: { Cookie: `telltale_family_session=${token}` },
  });
  assert.deepEqual(await readFamilySession(request, 'fictional-secret', now + 1), {
    principal,
    csrf,
    expiresAt: now + 60_000,
  });
  assert.equal(await readFamilySession(request, 'fictional-secret', now + 61_000), undefined);
  assert.equal(await readFamilySession(request, 'wrong-secret', now), undefined);
  assert.equal(await readFamilySession(request, undefined, now), undefined);
});

test('会话签名或Cookie格式被改动时拒绝访问', async () => {
  const token = await issueFamilySession(principal, 'a'.repeat(64), 'fictional-secret', now);
  const [body, signature] = token.split('.');
  const tampered = `${body!.slice(0, -1)}${body!.endsWith('a') ? 'b' : 'a'}.${signature}`;
  const request = new Request('https://telltale.test/api/v1/family', {
    headers: { Cookie: `telltale_family_session=${tampered}` },
  });
  assert.equal(await readFamilySession(request, 'fictional-secret', now), undefined);
});

test('身份适配器断言必须由同一密钥签发且短期有效', async () => {
  const assertion = await issueFamilyIdentityAssertion(principal, 'fictional-secret', now, 60_000);
  assert.deepEqual(
    await readFamilyIdentityAssertion(assertion, 'fictional-secret', now + 1),
    principal,
  );
  assert.equal(
    await readFamilyIdentityAssertion(assertion, 'fictional-secret', now + 61_000),
    undefined,
  );
  assert.equal(await readFamilyIdentityAssertion(assertion, 'wrong-secret', now), undefined);
});

test('家庭会话拒绝伪造的短CSRF、过长寿命和异常Cookie结构', async () => {
  await assert.rejects(
    () => issueFamilySession(principal, 'short', 'fictional-secret', now),
    /参数无效/,
  );
  await assert.rejects(
    () =>
      issueFamilySession(principal, 'a'.repeat(64), 'fictional-secret', now, 31 * 24 * 60 * 60_000),
    /参数无效/,
  );
  const request = new Request('https://telltale.test/api/v1/family', {
    headers: {
      Cookie: `telltale_family_session=${'a'.repeat(3000)}`,
    },
  });
  assert.equal(await readFamilySession(request, 'fictional-secret', now), undefined);
  const malformed = new Request('https://telltale.test/api/v1/family', {
    headers: { Cookie: 'telltale_family_session=a.b.c' },
  });
  assert.equal(await readFamilySession(malformed, 'fictional-secret', now), undefined);
  const invalidEncoding = new Request('https://telltale.test/api/v1/family', {
    headers: { Cookie: 'telltale_family_session=%E0%A4%A' },
  });
  assert.equal(await readFamilySession(invalidEncoding, 'fictional-secret', now), undefined);
});

test('身份断言拒绝超过短期上限的有效签名', async () => {
  await assert.rejects(
    () => issueFamilyIdentityAssertion(principal, 'fictional-secret', now, 6 * 60_000),
    /参数无效/,
  );
});
