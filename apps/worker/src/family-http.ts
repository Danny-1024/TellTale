import type {
  FamilyExport,
  FamilyPrincipal,
  FamilySnapshot,
  LearningRecord,
} from '@telltale/contracts/family';
import { FAMILY_POLICY_VERSION } from '@telltale/contracts/family-options';
import type { FamilyResult, LearningRecordReceipt, MutationReceipt, ShareReceipt } from './family';
import { digest, equalToken, HttpError, readJson, requireCondition } from './security';

interface FamilyService {
  read(identity: unknown): FamilyResult<FamilySnapshot> | Promise<FamilyResult<FamilySnapshot>>;
  apply(identity: unknown, input: unknown): Promise<FamilyResult<MutationReceipt>>;
  recordLearning(identity: unknown, input: unknown): Promise<FamilyResult<LearningRecordReceipt>>;
  listLearningRecords(
    identity: unknown,
    childId: string,
    before?: string,
  ): FamilyResult<LearningRecord[]> | Promise<FamilyResult<LearningRecord[]>>;
  reviewPlan(
    identity: unknown,
    childId: string,
  ): FamilyResult<unknown[]> | Promise<FamilyResult<unknown[]>>;
  completeReview(identity: unknown, input: unknown): Promise<FamilyResult<unknown>>;
  suggestion(
    identity: unknown,
    childId: string,
  ): FamilyResult<unknown> | Promise<FamilyResult<unknown>>;
  actSuggestion(
    identity: unknown,
    input: unknown,
    sessionHash?: string,
    viewHash?: string,
  ): Promise<FamilyResult<unknown>>;
  createShare(identity: unknown, input: unknown): Promise<FamilyResult<ShareReceipt>>;
  revokeShare(
    identity: unknown,
    shareId: string,
  ): FamilyResult<unknown> | Promise<FamilyResult<unknown>>;
  listShares(
    identity: unknown,
    childId: string,
  ): FamilyResult<unknown[]> | Promise<FamilyResult<unknown[]>>;
  createDataTask(
    identity: unknown,
    input: unknown,
    sessionHash?: string,
  ): Promise<FamilyResult<unknown>>;
  dataTask(
    identity: unknown,
    taskId: string,
  ): FamilyResult<unknown> | Promise<FamilyResult<unknown>>;
  readExport(
    identity: unknown,
    exportId: string,
    downloadToken: string,
    sessionHash?: string,
  ): Promise<FamilyResult<{ metadata: FamilyExport; archive: ReadableStream<Uint8Array> }>>;
}
export interface VerifiedFamilySession {
  principal: FamilyPrincipal;
  csrf: string;
  expiresAt?: number;
  sessionHash?: string;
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
  reverify?: () => Promise<void>,
): Promise<Response> {
  try {
    requireCondition(
      session,
      401,
      'FAMILY_IDENTITY_REQUIRED',
      '请先登录家庭，临时课堂可以免注册使用。',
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
    const childId = url.searchParams.get('childId');
    const taskMatch = url.pathname.match(/^\/api\/v1\/family\/data-tasks\/([0-9a-f-]{36})$/i);
    const exportMatch = url.pathname.match(
      /^\/api\/v1\/family\/exports\/([0-9a-f-]{36})\/download$/i,
    );
    const shareMatch = url.pathname.match(/^\/api\/v1\/family\/shares\/([0-9a-f-]{36})$/i);
    if (url.pathname === '/api/v1/family/records' && request.method === 'GET') {
      requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
      return respond(
        await service.listLearningRecords(
          session.principal,
          childId,
          url.searchParams.get('before') ?? '',
        ),
      );
    }
    if (url.pathname === '/api/v1/family/reviews' && request.method === 'GET') {
      requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
      return respond(await service.reviewPlan(session.principal, childId));
    }
    if (url.pathname === '/api/v1/family/suggestion' && request.method === 'GET') {
      requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
      return respond(await service.suggestion(session.principal, childId));
    }
    if (url.pathname === '/api/v1/family/shares' && request.method === 'GET') {
      requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
      return respond(await service.listShares(session.principal, childId));
    }
    if (taskMatch && request.method === 'GET')
      return respond(await service.dataTask(session.principal, taskMatch[1]!));
    if (exportMatch && request.method === 'GET') {
      const result = await service.readExport(
        session.principal,
        exportMatch[1]!,
        request.headers.get('x-download-token') ?? '',
        session.sessionHash,
      );
      if (!result.ok)
        throw new HttpError(result.error.status, result.error.code, result.error.message);
      return new Response(result.value.archive, {
        headers: {
          ...headers,
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="telltale-export-${exportMatch[1]}.zip"`,
        },
      });
    }
    const extendedPost =
      request.method === 'POST' &&
      [
        '/api/v1/family/records',
        '/api/v1/family/reviews/complete',
        '/api/v1/family/suggestions',
        '/api/v1/family/shares',
        '/api/v1/family/data-tasks',
      ].includes(url.pathname);
    if (extendedPost) {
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
      if (url.pathname === '/api/v1/family/records')
        return respond(await service.recordLearning(session.principal, input));
      if (url.pathname === '/api/v1/family/reviews/complete')
        return respond(await service.completeReview(session.principal, input));
      if (url.pathname === '/api/v1/family/suggestions')
        return respond(
          await service.actSuggestion(
            session.principal,
            input,
            session.sessionHash,
            await digest(request.headers.get('x-record-view') ?? ''),
          ),
        );
      if (url.pathname === '/api/v1/family/shares') {
        const result = await service.createShare(session.principal, input);
        if (result.ok)
          return Response.json(
            { share: result.value.share, token: result.value.token, code: result.value.code },
            { headers },
          );
        return respond(result);
      }
      if (url.pathname === '/api/v1/family/data-tasks')
        return respond(await service.createDataTask(session.principal, input, session.sessionHash));
    }
    if (shareMatch && request.method === 'DELETE') {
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
      return respond(await service.revokeShare(session.principal, shareMatch[1]!));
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
    if (
      input &&
      typeof input === 'object' &&
      'action' in input &&
      (input.action === 'deleteChild' ||
        (input.action === 'setConsent' && 'granted' in input && !input.granted))
    )
      await reverify?.();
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

function respond<T>(result: FamilyResult<T>): Response {
  if (!result.ok) throw new HttpError(result.error.status, result.error.code, result.error.message);
  return Response.json(result.value, { headers });
}
