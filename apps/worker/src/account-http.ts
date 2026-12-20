import { parseCookie, stringifySetCookie } from 'cookie';
import { z } from 'zod';
import {
  secureCookies,
  digest,
  equalToken,
  HttpError,
  randomToken,
  readJson,
  requireCondition,
} from './security';
import { INVITE_SECONDS, SESSION_SECONDS, type AccountSession } from './family-accounts';
import type { FamilyResult } from './family';

const headers = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
const codePattern = /^([a-f0-9-]{36})\.([A-Za-z0-9_-]{32})$/;
const sessionPattern = /^([a-f0-9-]{36})\.([a-f0-9]{64})$/;
// 生成接口说明时复用真实登录合同，示例文档不放登录码。
export const auth = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('register') }),
  z.strictObject({ action: z.literal('login'), code: z.string().regex(codePattern) }),
  z.strictObject({ action: z.literal('join'), code: z.string().regex(codePattern) }),
]);
const cookieName = (request: Request, env: Env) =>
  secureCookies(request, env) ? '__Host-telltale_family' : 'telltale_family';
function sessionCookie(request: Request, env: Env, value: string) {
  return stringifySetCookie({
    name: cookieName(request, env),
    value,
    path: '/',
    httpOnly: true,
    secure: secureCookies(request, env),
    sameSite: 'lax',
    maxAge: value ? SESSION_SECONDS : 0,
  });
}
function newCode(familyId: string) {
  const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
    .replaceAll('+', '-')
    .replaceAll('/', '_');
  return familyId + '.' + secret;
}
export function unwrap<T>(result: FamilyResult<T>): T {
  if (!result.ok) throw new HttpError(result.error.status, result.error.code, result.error.message);
  return result.value;
}
export function requireWrite(request: Request, session?: AccountSession) {
  requireCondition(
    request.headers.get('origin') === new URL(request.url).origin &&
      request.headers.get('x-telltale-request') === '1',
    403,
    'ORIGIN_INVALID',
    '请求来源验证失败。',
  );
  if (session)
    requireCondition(
      equalToken(request.headers.get('x-csrf-token') ?? '', session.csrf),
      403,
      'CSRF_INVALID',
      '页面验证已失效，请重新读取。',
    );
}
// 家庭编号仅用于路由，只有命中 SQLite 中未到期、未撤销的随机会话才能获取身份。
export async function readAccount(request: Request, env: Env): Promise<AccountSession | undefined> {
  const token = parseCookie(request.headers.get('cookie') ?? '')[cookieName(request, env)] ?? '';
  const match = sessionPattern.exec(token);
  if (!match || !z.uuid().safeParse(match[1]).success) return;
  const familyId = match[1]!;
  const result = await env.FAMILIES.getByName(familyId).accountSession(
    familyId,
    await digest(token),
  );
  if (result.ok) return result.value;
  if (![401, 404, 410].includes(result.error.status)) return unwrap(result);
}
export async function verifyAdult(request: Request, env: Env, session: AccountSession) {
  const { familyId } = session.principal;
  const key = request.headers.get('x-adult-code') ?? '';
  requireCondition(
    codePattern.test(key),
    403,
    'REVERIFY_REQUIRED',
    '请使用当前成人的个人登录码再次验证。',
  );
  unwrap(
    await env.FAMILIES.getByName(familyId).accountAction(
      familyId,
      session.sessionHash,
      'reverify',
      await digest(key),
    ),
  );
}
export async function accountHttp(
  request: Request,
  env: Env,
  session?: AccountSession,
): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (path === '/api/v1/family/session' && request.method === 'POST') {
    requireCondition(
      session?.principal.mode !== 'child',
      403,
      'ADULT_REQUIRED',
      '请先由成人结束当前课堂。',
    );
    requireWrite(request);
    const input = auth.parse(await readJson(request));
    const source = await digest(request.headers.get('cf-connecting-ip') ?? 'shared');
    const limit = input.action === 'register' ? 10 : 60;
    const retryAt = await env.QUOTAS.getByName(
      'family:' + input.action + ':' + source,
    ).reserveOrRetryAt('account', limit, 3600000, crypto.randomUUID());
    if (retryAt > 0) {
      // 页面按北京时间标出固定窗口截止点，客户端可按 Retry-After 等待。两处都向上取整，避免过早重发。
      const retrySeconds = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
      const until = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).format(Math.ceil(retryAt / 1000) * 1000);
      const action = { register: '创建家庭', login: '登录家庭', join: '接受邀请' }[input.action];
      return Response.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message: action + '过于频繁，请在北京时间 ' + until + ' 后重试。',
          },
        },
        { status: 429, headers: { ...headers, 'Retry-After': String(retrySeconds) } },
      );
    }
    const familyId =
      input.action === 'register' ? crypto.randomUUID() : z.uuid().parse(input.code.split('.')[0]);
    const code = input.action === 'login' ? undefined : newCode(familyId);
    const token = familyId + '.' + randomToken();
    const current = unwrap(
      await env.FAMILIES.getByName(familyId).login({
        kind: input.action,
        familyId,
        credential: input.action === 'register' ? '' : await digest(input.code),
        newCredential: code ? await digest(code) : '',
        sessionHash: await digest(token),
        csrf: randomToken(),
      }),
    );
    // 重新登录会替换浏览器原有会话，旧 Cookie 不能继续使用。
    if (session)
      await env.FAMILIES.getByName(session.principal.familyId).accountAction(
        session.principal.familyId,
        session.sessionHash,
        'logout',
        '',
      );
    return Response.json(
      {
        mode: 'adult',
        expiresAt: current.expiresAt,
        csrf: current.csrf,
        ...(code ? { code } : {}),
      },
      { status: 201, headers: { ...headers, 'Set-Cookie': sessionCookie(request, env, token) } },
    );
  }
  requireCondition(session, 401, 'SESSION_EXPIRED', '请登录家庭。');
  const { familyId, mode } = session.principal;
  const service = env.FAMILIES.getByName(familyId);
  if (path === '/api/v1/family/session') {
    if (request.method === 'GET')
      return Response.json(
        { mode, expiresAt: session.expiresAt, ...(mode === 'adult' ? { csrf: session.csrf } : {}) },
        { headers },
      );
    requireCondition(request.method === 'DELETE', 405, 'METHOD_NOT_ALLOWED', '不支持此操作。');
    requireCondition(mode === 'adult', 403, 'ADULT_REQUIRED', '请先由成人结束当前课堂。');
    requireWrite(request, session);
    unwrap(await service.accountAction(familyId, session.sessionHash, 'logout', ''));
    return Response.json(
      { closed: true },
      { headers: { ...headers, 'Set-Cookie': sessionCookie(request, env, '') } },
    );
  }
  requireCondition(mode === 'adult', 403, 'ADULT_REQUIRED', '请返回成人模式。');
  requireWrite(request, session);
  const keyHash = await digest(request.headers.get('x-adult-code') ?? '');
  if (path === '/api/v1/family/invitations' && ['POST', 'DELETE'].includes(request.method)) {
    if (request.method === 'POST') z.strictObject({}).parse(await readJson(request));
    const code = request.method === 'POST' ? newCode(familyId) : '';
    unwrap(
      await service.accountAction(
        familyId,
        session.sessionHash,
        'invite',
        keyHash,
        code ? await digest(code) : '',
      ),
    );
    return Response.json(code ? { code, expiresIn: INVITE_SECONDS } : { revoked: true }, {
      headers,
    });
  }
  if (path === '/api/v1/family/record-access' && request.method === 'POST') {
    const { childId } = z.strictObject({ childId: z.uuid() }).parse(await readJson(request));
    const view = randomToken();
    unwrap(
      await service.accountAction(
        familyId,
        session.sessionHash,
        'view',
        keyHash,
        await digest(view),
        childId,
      ),
    );
    return Response.json({ view, expiresIn: 600 }, { headers });
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', '不支持此操作。');
}
