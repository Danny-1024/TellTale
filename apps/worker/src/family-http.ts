import type { FamilyPrincipal, FamilySnapshot } from '@telltale/contracts/family';
import { FAMILY_POLICY_VERSION } from '@telltale/contracts/family-options';
import type { FamilyResult, MutationReceipt } from './family';
import { equalToken, HttpError, readJson, requireCondition } from './security';

interface FamilyService {
  read(identity: unknown): FamilyResult<FamilySnapshot> | Promise<FamilyResult<FamilySnapshot>>;
  apply(identity: unknown, input: unknown): Promise<FamilyResult<MutationReceipt>>;
}
export interface VerifiedFamilySession {
  principal: FamilyPrincipal;
  csrf: string;
}
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

/** session与service只能由服务端身份适配器传入，绝不从请求正文或自报身份头构造。 */
export async function familyHttp(
  request: Request,
  session?: VerifiedFamilySession,
  service?: FamilyService,
): Promise<Response> {
  try {
    requireCondition(
      session,
      401,
      'FAMILY_IDENTITY_REQUIRED',
      '家庭登录尚未开放，当前课程可继续免注册使用。',
    );
    requireCondition(
      session.principal.mode === 'adult',
      403,
      'ADULT_REQUIRED',
      '请由家庭成人查看和修改档案。',
    );
    requireCondition(service, 503, 'FAMILY_UNAVAILABLE', '家庭资料暂时无法读取，请稍后重试。');
    const url = new URL(request.url);
    if (url.pathname === '/api/v1/family' && request.method === 'GET') {
      const result = await service.read(session.principal);
      if (!result.ok && result.error.code !== 'RESOURCE_NOT_FOUND')
        throw new HttpError(result.error.status, result.error.code, result.error.message);
      return Response.json(
        { family: result.ok ? result.value : null, csrf: session.csrf },
        { headers },
      );
    }
    requireCondition(
      url.pathname === '/api/v1/family/commands' && request.method === 'POST',
      404,
      'NOT_FOUND',
      '找不到该操作。',
    );
    requireCondition(
      request.headers.get('origin') === url.origin &&
        request.headers.get('x-telltale-request') === '1',
      403,
      'ORIGIN_INVALID',
      '请求来源验证失败。',
    );
    requireCondition(
      equalToken(request.headers.get('x-csrf-token') ?? '', session.csrf),
      403,
      'CSRF_INVALID',
      '操作验证已失效，请重新读取家庭资料。',
    );
    const input = await readJson(request);
    // 放行当前说明的授权写入；严格字段及归属仍由同一SQLite服务复核。
    if (input && typeof input === 'object' && 'action' in input && input.action === 'setConsent')
      requireCondition(
        'policyVersion' in input && input.policyVersion === FAMILY_POLICY_VERSION,
        409,
        'POLICY_CHANGED',
        '授权说明已更新，请重新读取后确认。',
      );
    const result = await service.apply(session.principal, input);
    if (!result.ok)
      throw new HttpError(result.error.status, result.error.code, result.error.message);
    const current = await service.read(session.principal);
    if (!current.ok)
      throw new HttpError(current.error.status, current.error.code, current.error.message);
    return Response.json({ family: current.value, childId: result.value.childId }, { headers });
  } catch (error) {
    if (error instanceof HttpError)
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status, headers },
      );
    // 非预期存储错误继续暴露，不能返回虚构档案或成功提示。
    throw error;
  }
}
