import { waitForRetry } from './retry';
import { voicePcm } from './pcm';
import type { FamilyPrincipal } from '@telltale/contracts/family';
import type { FamilyResult } from './family';
import { equalToken, HttpError, requireCondition } from './security';
import {
  speechFallback,
  SpeechProviderError,
  transcribeAudio,
  type SpeechEnvironment,
  type SpeechRequestOptions,
} from './speech';

interface SpeechFamilyService {
  checkAccess(
    identity: unknown,
    query: unknown,
  ): FamilyResult<{ revision: number }> | Promise<FamilyResult<{ revision: number }>>;
}

export interface VerifiedSpeechSession {
  principal: FamilyPrincipal;
  csrf: string;
  childId?: string | null;
}

const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const MAX_AUDIO_BYTES = 3_000_000;

async function readAudio(request: Request): Promise<ArrayBuffer> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  requireCondition(
    !declared || declared <= MAX_AUDIO_BYTES,
    413,
    'VOICE_TOO_LARGE',
    '录音不能超过3 MB。',
  );
  const reader = request.body?.getReader();
  requireCondition(reader, 400, 'INPUT_INVALID', '缺少录音内容。');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_AUDIO_BYTES) {
        await reader.cancel();
        throw new HttpError(413, 'VOICE_TOO_LARGE', '录音不能超过3 MB。');
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result.buffer;
}

function assertRequest(request: Request, session: VerifiedSpeechSession, method: 'POST') {
  const url = new URL(request.url);
  requireCondition(request.method === method, 405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
  requireCondition(session.principal.mode === 'adult', 403, 'ADULT_REQUIRED', '请由家庭成人操作。');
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
  return url;
}

async function access(
  service: SpeechFamilyService,
  session: VerifiedSpeechSession,
  childId: string,
) {
  const result = await service.checkAccess(session.principal, { childId, kind: 'adultVoice' });
  if (!result.ok) throw new HttpError(result.error.status, result.error.code, result.error.message);
  return result.value.revision;
}

function failure(error: unknown): Response {
  // 课堂转写也使用统一的拒绝响应，保留服务端的等待时间。
  if (error instanceof HttpError) return error.toResponse(headers);
  if (error instanceof SpeechProviderError)
    return Response.json(
      {
        error: {
          code: error.code,
          message:
            error.code === 'SPEECH_FREE_LIMIT' || error.code === 'SPEECH_UNAVAILABLE'
              ? speechFallback
              : error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED'
                ? '语音服务尚未配置。'
                : '语音服务暂时无法完成，请稍后重试。',
          retryable: error.retryable,
        },
      },
      {
        status:
          error.code === 'SPEECH_FREE_LIMIT'
            ? 429
            : error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED'
              ? 503
              : 502,
        headers,
      },
    );
  throw error;
}

// 两种课堂共用 WAV 清理、时长核验和取消信号，但只使用各自的成人授权。
async function readAndTranscribe(
  request: Request,
  env: SpeechEnvironment,
  options: SpeechRequestOptions & { verifyCourse?: () => Promise<void> },
) {
  const deadline = Date.now() + 60_000;
  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(60_000),
    ...(options.signal ? [options.signal] : []),
  ]);
  const stillActive = () => {
    requireCondition(
      !request.signal.aborted && !options.signal?.aborted,
      409,
      'CANCELLED',
      '转写已取消。',
    );
    requireCondition(
      !signal.aborted && Date.now() < deadline,
      504,
      'ASR_TIMEOUT',
      '转写超时，请重试或改用文字。',
    );
  };
  const mimeType = request.headers.get('content-type') ?? '';
  const durationMs = Number(request.headers.get('x-audio-duration-ms') ?? '0');
  requireCondition(
    Number.isFinite(durationMs) && durationMs >= 0,
    400,
    'INPUT_INVALID',
    '录音时长无效。',
  );
  requireCondition(
    /^audio\/wav(?:;|$)/i.test(mimeType),
    415,
    'ASR_FORMAT_UNSUPPORTED',
    '请提交 WAV 音频。',
  );
  requireCondition(durationMs <= 60000, 400, 'ASR_INPUT_TOO_LONG', '录音不能超过60秒。');
  const pcm = voicePcm(await readAudio(request));
  // 同一份 WAV 最多调用两次。一次性授权、账号会话与当前课堂在每次发送前都重新确认。
  for (let attempt = 1; ; attempt++) {
    stillActive();
    await options.verifyCourse?.();
    stillActive();
    const single = AbortSignal.timeout(30_000);
    try {
      const result = await transcribeAudio(env, pcm.audio, 'audio/wav', pcm.durationMs, {
        ...options,
        signal: AbortSignal.any([signal, single]),
      });
      stillActive();
      if (single.aborted)
        throw new SpeechProviderError('OPENAI_ASR_TIMEOUT', true, '转写响应超时。');
      return result;
    } catch (error) {
      stillActive();
      if (!(error instanceof SpeechProviderError) || !error.retryable || attempt === 2) throw error;
      const retry = await waitForRetry(Math.max(1000, error.retryAfter), deadline, signal);
      stillActive();
      if (!retry) throw error;
    }
  }
}
export async function classSpeechHttp(
  request: Request,
  env: SpeechEnvironment,
  verifyCourse: () => Promise<void>,
) {
  try {
    requireCondition(
      request.headers.get('x-voice-confirmed') === '1',
      403,
      'VOICE_CONSENT_REQUIRED',
      '请成人单独确认发送这段录音。',
    );
    const result = await readAndTranscribe(request, env, { verifyCourse });
    await verifyCourse();
    requireCondition(!request.signal.aborted, 409, 'CANCELLED', '转写已取消。');
    return Response.json({ text: result.text }, { headers });
  } catch (error) {
    return failure(error);
  }
}
export async function familySpeechHttp(
  request: Request,
  env: SpeechEnvironment,
  session: VerifiedSpeechSession | undefined,
  service: SpeechFamilyService | undefined,
  options: SpeechRequestOptions & { verifyCourse?: () => Promise<void> } = {},
): Promise<Response> {
  try {
    requireCondition(session, 401, 'FAMILY_IDENTITY_REQUIRED', '需要家庭登录。');
    requireCondition(service, 503, 'FAMILY_UNAVAILABLE', '家庭资料暂时无法读取，请稍后重试。');
    const url = assertRequest(request, session, 'POST');
    const requested = url.searchParams.get('childId');
    const childId = session.childId ?? requested;
    if (requested && session.childId)
      requireCondition(
        requested === session.childId,
        404,
        'RESOURCE_NOT_FOUND',
        '找不到本课档案。',
      );
    requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
    const revision = await access(service, session, childId);
    if (url.pathname === '/api/v1/family/speech/asr') {
      // 长期语音授权不代表成人已试听并同意发送本次录音。
      requireCondition(
        request.headers.get('x-voice-confirmed') === '1',
        403,
        'VOICE_CONSENT_REQUIRED',
        '请确认发送本次成人录音。',
      );
      const result = await readAndTranscribe(request, env, {
        ...options,
        async verifyCourse() {
          await options.verifyCourse?.();
          requireCondition(
            (await access(service, session, childId)) === revision,
            409,
            'CONSENT_CHANGED',
            '家庭资料已变化，请重新确认授权。',
          );
        },
      });
      // 到达供应商的请求不能撤回，但归属或授权变化后禁止回填识别文字。
      await options.verifyCourse?.();
      requireCondition(
        (await access(service, session, childId)) === revision,
        409,
        'CONSENT_CHANGED',
        '家庭资料已变化，请重新确认授权。',
      );
      requireCondition(!request.signal.aborted, 409, 'CANCELLED', '转写已取消。');
      return Response.json({ text: result.text }, { headers });
    }
    // 朗读只能由课堂审批流程取出本版内容，家庭接口不接收自由文本。
    throw new HttpError(404, 'NOT_FOUND', '找不到该操作。');
  } catch (error) {
    return failure(error);
  }
}
