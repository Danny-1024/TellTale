import { parseCookie, stringifySetCookie } from 'cookie';
import { z } from 'zod';
import { requireWrite, unwrap } from './account-http';
import {
  digest,
  randomToken,
  readJson,
  requireCondition,
  requireQuota,
  secureCookies,
} from './security';

const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/);
// 公开说明只描述凭证形状，分享验证不在 URL 中传送凭证。
export const verification = z.strictObject({
  token: tokenSchema,
  code: z.string().regex(/^[0-9a-f]{32}$/),
});
const headers = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// 避免把分享凭证放入 URL 路径、访问日志或 Referer。随机链接与首次验证后的浏览器会话缺一不可。
export async function recipientHttp(request: Request, env: Env) {
  const path = new URL(request.url).pathname;
  const secure = secureCookies(request, env);

  const verify = path === '/api/v1/shared/verify' && request.method === 'POST';
  const media = path === '/api/v1/shared/artwork';
  requireCondition(
    verify || ((media || path === '/api/v1/shared/content') && request.method === 'GET'),
    404,
    'NOT_FOUND',
    '找不到该操作。',
  );
  if (verify) requireWrite(request);
  const input = verify ? verification.parse(await readJson(request)) : undefined;
  const token = input?.token ?? request.headers.get('x-share-link');
  requireCondition(
    tokenSchema.safeParse(token).success && token,
    403,
    'SHARE_REQUIRED',
    '请打开原分享链接。',
  );
  const hash = await digest(token);
  const name = (secure ? '__Host-telltale_recipient_' : 'telltale_recipient_') + hash.slice(0, 16);
  if (verify) {
    const quota = env.QUOTAS.getByName('recipient-attempt:' + hash);
    // 仍在查询分享内容之前核对窗口，错误提示不区分有效和失效的分享。
    requireQuota(
      await quota.reserveOrRetryAt('verify', 8, 600000, crypto.randomUUID()),
      '验证接收码',
    );
  }
  const secret = parseCookie(request.headers.get('cookie') ?? '')[name] ?? '';
  if (!input)
    requireCondition(
      tokenSchema.safeParse(secret).success,
      403,
      'RECIPIENT_REQUIRED',
      '请填写接收码。',
    );
  const destination = await env.QUOTAS.getByName('share-route:' + hash).shareDestination();
  requireCondition(destination, 410, 'SHARE_REVOKED', '链接无效、已撤销或已过期。');
  const store = env.FAMILIES.get(env.FAMILIES.idFromString(destination));
  if (input) {
    const key = randomToken();
    const expires = unwrap(
      await store.verifyRecipient(hash, await digest(input.code), await digest(key)),
    );
    const cookie = stringifySetCookie({
      name,
      value: key,
      httpOnly: true,
      secure,
      path: '/',
      sameSite: 'strict',
      maxAge: Math.max(1, Math.floor((expires - Date.now()) / 1000)),
    });
    return Response.json({ verified: true }, { headers: { ...headers, 'Set-Cookie': cookie } });
  }
  const result = unwrap(await store.readRecipient(hash, await digest(secret), media));
  if (result instanceof ArrayBuffer)
    return new Response(result, {
      headers: {
        ...headers,
        'Content-Type': 'image/png',
        'Content-Disposition': 'inline; filename="telltale-book.png"',
      },
    });
  return Response.json(result, { headers });
}
