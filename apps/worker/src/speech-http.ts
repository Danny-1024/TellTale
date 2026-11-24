import type { FamilyPrincipal } from '@telltale/contracts/family';
import type { FamilyResult } from './family';
import { equalToken, HttpError, readJson, requireCondition } from './security';
import {
  SpeechProviderError,
  synthesizeSpeech,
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
}

function failure(error: unknown): Response {
  if (error instanceof HttpError)
    return Response.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers },
    );
  if (error instanceof SpeechProviderError)
    return Response.json(
      {
        error: {
          code: error.code,
          message:
            error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED'
              ? '语音服务尚未配置。'
              : '语音服务暂时无法完成，请稍后重试。',
          retryable: error.retryable,
        },
      },
      { status: error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED' ? 503 : 502, headers },
    );
  throw error;
}

export async function familySpeechHttp(
  request: Request,
  env: SpeechEnvironment,
  session: VerifiedSpeechSession | undefined,
  service: SpeechFamilyService | undefined,
  options: SpeechRequestOptions = {},
): Promise<Response> {
  try {
    requireCondition(session, 401, 'FAMILY_IDENTITY_REQUIRED', '需要家庭登录。');
    requireCondition(service, 503, 'FAMILY_UNAVAILABLE', '家庭资料暂时无法读取，请稍后重试。');
    const url = assertRequest(request, session, 'POST');
    const childId = url.searchParams.get('childId');
    requireCondition(childId, 400, 'INPUT_INVALID', '需要指定儿童档案。');
    await access(service, session, childId);
    if (url.pathname === '/api/v1/family/speech/asr') {
      const mimeType = request.headers.get('content-type') ?? '';
      const durationMs = Number(request.headers.get('x-audio-duration-ms') ?? '0');
      requireCondition(
        Number.isFinite(durationMs) && durationMs >= 0,
        400,
        'INPUT_INVALID',
        '录音时长无效。',
      );
      const audio = await readAudio(request);
      const result = await transcribeAudio(env, audio, mimeType, durationMs, options);
      return Response.json(result, { headers });
    }
    if (url.pathname === '/api/v1/family/speech/tts') {
      const input = await readJson(request);
      requireCondition(
        input &&
          typeof input === 'object' &&
          typeof (input as { text?: unknown }).text === 'string',
        400,
        'INPUT_INVALID',
        '需要提供英语文本。',
      );
      const result = await synthesizeSpeech(env, (input as { text: string }).text, options);
      return new Response(result.audio, {
        headers: { ...headers, 'Content-Type': result.mimeType },
      });
    }
    throw new HttpError(404, 'NOT_FOUND', '找不到该操作。');
  } catch (error) {
    return failure(error);
  }
}
