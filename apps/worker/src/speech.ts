/**
 * OpenAI 语音适配层只负责真实服务调用和输入输出合同。
 * 家庭授权、录音生命周期和媒体归属必须由上层业务在调用前后检查。
 */
export interface SpeechEnvironment {
  OPENAI_SPEECH_API_KEY?: string;
  OPENAI_TTS_VOICE?: string;
}

export interface SpeechRequestOptions {
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

export interface TranscriptionResult {
  text: string;
  requestId: string | null;
}

export interface SynthesisResult {
  audio: ArrayBuffer;
  mimeType: 'audio/mpeg';
  requestId: string | null;
}

export class SpeechProviderError extends Error {
  constructor(
    readonly code: string,
    readonly retryable: boolean,
    message: string,
  ) {
    super(message);
  }
}

const ASR_LIMIT_BYTES = 3_000_000;
const ASR_LIMIT_MS = 60_000;
const TTS_TEXT_LIMIT = 500;
const OPENAI_API_ORIGIN = 'https://api.openai.com';
const ASR_MODEL = 'gpt-transcribe';
const TTS_MODEL = 'gpt-4o-mini-tts';
const TTS_VOICE = 'coral';

function requireConfig(value: string | undefined): string {
  if (!value)
    throw new SpeechProviderError(
      'SPEECH_PROVIDER_NOT_CONFIGURED',
      false,
      '缺少OPENAI_SPEECH_API_KEY配置。',
    );
  return value;
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

function providerError(status: number, code?: string): SpeechProviderError {
  return new SpeechProviderError(
    `OPENAI_SPEECH_${status}${code ? `_${code}` : ''}`,
    isRetryableStatus(status),
    '语音供应商请求失败。',
  );
}

async function readErrorCode(response: Response): Promise<string | undefined> {
  const reader = response.body?.getReader();
  if (!reader) return undefined;
  const decoder = new TextDecoder();
  let body = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        break;
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  try {
    const parsed = JSON.parse(body) as { error?: { code?: unknown } };
    return typeof parsed.error?.code === 'string' ? parsed.error.code : undefined;
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

async function requestOpenAI(
  env: SpeechEnvironment,
  path: '/v1/audio/transcriptions' | '/v1/audio/speech',
  body: BodyInit,
  headers: HeadersInit,
  options: SpeechRequestOptions,
): Promise<Response> {
  const apiKey = requireConfig(env.OPENAI_SPEECH_API_KEY);
  let response: Response;
  try {
    response = await (options.fetcher ?? fetch)(`${OPENAI_API_ORIGIN}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, ...headers },
      body,
      redirect: 'manual',
      signal: options.signal ?? AbortSignal.timeout(60_000),
    });
  } catch (error) {
    if (error instanceof SpeechProviderError) throw error;
    throw new SpeechProviderError('OPENAI_SPEECH_CONNECTION_FAILED', true, '语音供应商连接失败。');
  }
  if (!response.ok) throw providerError(response.status, await readErrorCode(response));
  return response;
}

function validateAsrInput(audio: ArrayBuffer, mimeType: string, durationMs: number) {
  if (durationMs > ASR_LIMIT_MS)
    throw new SpeechProviderError('ASR_INPUT_TOO_LONG', false, '录音不能超过60秒。');
  if (audio.byteLength > ASR_LIMIT_BYTES)
    throw new SpeechProviderError('ASR_INPUT_TOO_LARGE', false, '录音不能超过3 MB。');
  if (!/^audio\/wav(?:;|$)/i.test(mimeType))
    throw new SpeechProviderError('ASR_FORMAT_UNSUPPORTED', false, '真实转写目前要求WAV录音。');
}

function validateTtsText(text: string) {
  if (!text.trim() || text.length > TTS_TEXT_LIMIT)
    throw new SpeechProviderError(
      'TTS_INPUT_INVALID',
      false,
      '语音合成文本不能为空且不能超过500个字符。',
    );
  if (!/^[\x20-\x7e\r\n]+$/.test(text))
    throw new SpeechProviderError('TTS_INPUT_INVALID', false, '英语语音合成只接受英文和半角标点。');
}

export async function transcribeAudio(
  env: SpeechEnvironment,
  audio: ArrayBuffer,
  mimeType: string,
  durationMs: number,
  options: SpeechRequestOptions = {},
): Promise<TranscriptionResult> {
  validateAsrInput(audio, mimeType, durationMs);
  const form = new FormData();
  form.append('file', new Blob([audio], { type: mimeType }), 'recording.wav');
  form.append('model', ASR_MODEL);
  const response = await requestOpenAI(env, '/v1/audio/transcriptions', form, {}, options);
  let parsed: { text?: unknown };
  try {
    parsed = (await response.json()) as { text?: unknown };
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new SpeechProviderError(
        'OPENAI_SPEECH_INVALID_RESPONSE',
        false,
        '语音供应商响应无效。',
      );
    throw error;
  }
  if (typeof parsed.text !== 'string' || !parsed.text.trim())
    throw new SpeechProviderError('OPENAI_ASR_EMPTY_RESULT', true, '语音供应商没有返回转写文字。');
  return { text: parsed.text, requestId: response.headers.get('x-request-id') };
}

export async function synthesizeSpeech(
  env: SpeechEnvironment,
  text: string,
  options: SpeechRequestOptions = {},
): Promise<SynthesisResult> {
  validateTtsText(text);
  const response = await requestOpenAI(
    env,
    '/v1/audio/speech',
    JSON.stringify({
      model: TTS_MODEL,
      voice: env.OPENAI_TTS_VOICE ?? TTS_VOICE,
      input: text,
      response_format: 'mp3',
    }),
    { 'Content-Type': 'application/json' },
    options,
  );
  const audio = await response.arrayBuffer();
  if (!audio.byteLength)
    throw new SpeechProviderError('OPENAI_TTS_INVALID_AUDIO', false, '语音供应商返回了空音频。');
  return { audio, mimeType: 'audio/mpeg', requestId: response.headers.get('x-request-id') };
}
