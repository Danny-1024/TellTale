import { z } from 'zod';
import { voicePcm } from './pcm';
import { HttpError, requireCondition } from './security';
import {
  speechConfigured,
  speechFallback,
  SpeechProviderError,
  synthesizeSpeech,
  transcribeAudio,
  type SpeechEnvironment,
} from './speech';

const MAX_AUDIO_BYTES = 3_000_000;

const ttsSchema = z.strictObject({
  text: z.string().trim().min(1).max(240),
  slow: z.boolean().optional(),
});

async function readAudio(request: Request): Promise<ArrayBuffer> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  requireCondition(
    !declared || declared <= MAX_AUDIO_BYTES,
    413,
    'VOICE_TOO_LARGE',
    '录音不能超过 3 MB。',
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
        throw new HttpError(413, 'VOICE_TOO_LARGE', '录音不能超过 3 MB。');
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

function speechFailure(error: unknown, headers: Record<string, string>): Response {
  if (error instanceof HttpError) return error.toResponse(headers);
  if (error instanceof z.ZodError)
    return Response.json(
      { error: { code: 'INPUT_INVALID', message: '朗读文本格式不符合要求。' } },
      { status: 400, headers },
    );
  if (error instanceof SpeechProviderError) {
    const status =
      error.code === 'SPEECH_FREE_LIMIT'
        ? 429
        : error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED'
          ? 503
          : error.code === 'TTS_INPUT_INVALID' || error.code === 'ASR_FORMAT_UNSUPPORTED'
            ? 400
            : 502;
    return Response.json(
      {
        error: {
          code: 'SPEECH_FALLBACK',
          reason: error.code,
          message:
            error.code === 'SPEECH_FREE_LIMIT' || error.code === 'SPEECH_UNAVAILABLE'
              ? speechFallback
              : error.message,
          retryable: error.retryable,
        },
      },
      { status, headers },
    );
  }
  throw error;
}

export async function handleAsr(
  request: Request,
  env: SpeechEnvironment,
  headers: Record<string, string>,
): Promise<Response> {
  try {
    if (!speechConfigured(env))
      throw new SpeechProviderError('SPEECH_PROVIDER_NOT_CONFIGURED', false, speechFallback);
    const mimeType = request.headers.get('content-type') ?? '';
    requireCondition(
      /^audio\/wav(?:;|$)/i.test(mimeType),
      415,
      'ASR_FORMAT_UNSUPPORTED',
      '请提交 WAV 录音。',
    );
    const durationMs = Number(request.headers.get('x-audio-duration-ms') ?? '0');
    requireCondition(
      Number.isFinite(durationMs) && durationMs >= 0 && durationMs <= 60_000,
      400,
      'ASR_INPUT_TOO_LONG',
      '录音时长需在 60 秒以内。',
    );
    const pcm = voicePcm(await readAudio(request));
    const result = await transcribeAudio(env, pcm.audio, 'audio/wav', pcm.durationMs, {
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    });
    return Response.json({ text: result.text }, { headers });
  } catch (error) {
    return speechFailure(error, headers);
  }
}

export async function handleTts(
  input: unknown,
  env: SpeechEnvironment,
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<Response> {
  try {
    if (!speechConfigured(env))
      throw new SpeechProviderError('SPEECH_PROVIDER_NOT_CONFIGURED', false, speechFallback);
    const { text } = ttsSchema.parse(input);
    const result = await synthesizeSpeech(env, text, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    });
    return new Response(result.audio, {
      status: 200,
      headers: {
        ...headers,
        'Content-Type': result.mimeType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    return speechFailure(error, headers);
  }
}
