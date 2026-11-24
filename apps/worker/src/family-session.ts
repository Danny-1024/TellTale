import type { FamilyPrincipal } from '@telltale/contracts/family';
import { validateFamilyContract } from '@telltale/contracts/family';
import { parseCookie } from 'cookie';
import { randomToken } from './security';
import type { VerifiedFamilySession } from './family-http';

interface SessionPayload {
  version: 1;
  principal: FamilyPrincipal;
  csrf: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
}
interface IdentityAssertionPayload {
  version: 1;
  principal: FamilyPrincipal;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
}

function encode(value: string): string {
  return btoa(value).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
function decode(value: string): string | null {
  try {
    const padded =
      value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (value.length % 4)) % 4);
    return atob(padded);
  } catch {
    return null;
  }
}
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;
const MAX_SESSION_LIFETIME_MS = 30 * 24 * 60 * 60_000;
const MAX_ASSERTION_LIFETIME_MS = 5 * 60_000;

function validToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value);
}

function validTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
async function key(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}
async function sign(secret: string, payload: string): Promise<string> {
  return encode(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.sign('HMAC', await key(secret), new TextEncoder().encode(payload)),
      ),
    ),
  );
}

async function verify(secret: string, token: string): Promise<string | null> {
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra) return null;
  const signatureBinary = decode(signature);
  if (!signatureBinary) return null;
  const valid = await crypto.subtle
    .verify(
      'HMAC',
      await key(secret),
      Uint8Array.from(signatureBinary, (character) => character.charCodeAt(0)),
      new TextEncoder().encode(body),
    )
    .catch(() => false);
  return valid ? decode(body) : null;
}

/** 该适配器只验证已经由批准身份渠道签发的签名会话，不自行猜测或接受请求正文身份。 */
export async function issueFamilySession(
  principal: FamilyPrincipal,
  csrf: string,
  secret: string,
  now = Date.now(),
  lifetimeMs = 30 * 24 * 60 * 60_000,
): Promise<string> {
  if (!validateFamilyContract('FamilyPrincipal', principal) || principal.mode !== 'adult')
    throw new Error('只能为已验证成人签发家庭会话。');
  if (
    !validToken(csrf) ||
    !validTime(now) ||
    !validTime(lifetimeMs) ||
    lifetimeMs <= 0 ||
    lifetimeMs > MAX_SESSION_LIFETIME_MS
  )
    throw new Error('家庭会话参数无效。');
  const payload: SessionPayload = {
    version: 1,
    principal,
    csrf,
    issuedAt: now,
    expiresAt: now + lifetimeMs,
    nonce: randomToken(),
  };
  const body = encode(JSON.stringify(payload));
  return `${body}.${await sign(secret, body)}`;
}

/** 由已批准身份适配器签发短期断言，Worker只验证签名后才建立HttpOnly会话。 */
export async function issueFamilyIdentityAssertion(
  principal: FamilyPrincipal,
  secret: string,
  now = Date.now(),
  lifetimeMs = 60_000,
): Promise<string> {
  if (!validateFamilyContract('FamilyPrincipal', principal) || principal.mode !== 'adult')
    throw new Error('只能为已验证成人签发身份断言。');
  if (
    !validTime(now) ||
    !validTime(lifetimeMs) ||
    lifetimeMs <= 0 ||
    lifetimeMs > MAX_ASSERTION_LIFETIME_MS
  )
    throw new Error('家庭身份断言参数无效。');
  const body = encode(
    JSON.stringify({
      version: 1,
      principal,
      issuedAt: now,
      expiresAt: now + lifetimeMs,
      nonce: randomToken(),
    } satisfies IdentityAssertionPayload),
  );
  return `${body}.${await sign(secret, body)}`;
}

export async function readFamilyIdentityAssertion(
  token: string | undefined,
  secret: string | undefined,
  now = Date.now(),
): Promise<FamilyPrincipal | undefined> {
  if (!token || token.length > 2048 || !secret) return undefined;
  const body = await verify(secret, token);
  if (!body) return undefined;
  try {
    const payload = JSON.parse(body) as IdentityAssertionPayload;
    if (
      payload.version !== 1 ||
      !validTime(payload.issuedAt) ||
      !validTime(payload.expiresAt) ||
      !validToken(payload.nonce) ||
      payload.expiresAt <= payload.issuedAt ||
      payload.expiresAt - payload.issuedAt > MAX_ASSERTION_LIFETIME_MS ||
      payload.expiresAt <= now ||
      payload.issuedAt > now + 30_000 ||
      !validateFamilyContract('FamilyPrincipal', payload.principal) ||
      payload.principal.mode !== 'adult'
    )
      return undefined;
    return payload.principal;
  } catch {
    return undefined;
  }
}

export async function readFamilySession(
  request: Request,
  secret: string | undefined,
  now = Date.now(),
): Promise<VerifiedFamilySession | undefined> {
  if (!secret) return undefined;
  let cookie: string | undefined;
  try {
    cookie = parseCookie(request.headers.get('cookie') ?? '').telltale_family_session;
  } catch {
    // 恶意Cookie编码不能中断Worker请求，也不能进入身份判断的异常路径。
    return undefined;
  }
  if (!cookie || cookie.length > 2048) return undefined;
  const decoded = await verify(secret, cookie);
  if (!decoded) return undefined;
  try {
    const payload = JSON.parse(decoded) as SessionPayload;
    if (
      payload.version !== 1 ||
      !validTime(payload.issuedAt) ||
      !validTime(payload.expiresAt) ||
      !validToken(payload.csrf) ||
      !validToken(payload.nonce) ||
      payload.expiresAt <= payload.issuedAt ||
      payload.expiresAt - payload.issuedAt > MAX_SESSION_LIFETIME_MS ||
      payload.issuedAt > now + 30_000 ||
      payload.expiresAt <= now ||
      !validateFamilyContract('FamilyPrincipal', payload.principal) ||
      payload.principal.mode !== 'adult'
    )
      return undefined;
    return { principal: payload.principal, csrf: payload.csrf, expiresAt: payload.expiresAt };
  } catch {
    return undefined;
  }
}
