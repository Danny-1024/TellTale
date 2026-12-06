/**
 * 腾讯云语音适配层只负责真实服务调用和输入输出合同。
 * 家庭授权、录音生命周期和媒体归属必须由上层业务在调用前后检查。
 */
export interface SpeechEnvironment {
  TENCENTCLOUD_SECRET_ID?: string;
  TENCENTCLOUD_SECRET_KEY?: string;
  ASR_REGION?: string;
  ASR_ENGINE_MODEL_TYPE?: string;
  TTS_REGION?: string;
  TTS_VOICE_TYPE?: string;
  TTS_CODEC?: string;
}

export interface SpeechRequestOptions {
  signal?: AbortSignal;
  fetcher?: typeof fetch;
  now?: () => number;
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
const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

function requireConfig(value: string | undefined, name: string): string {
  if (!value)
    throw new SpeechProviderError('SPEECH_PROVIDER_NOT_CONFIGURED', false, `缺少${name}配置。`);
  return value;
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256(value: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

async function hmac(key: string | ArrayBuffer, value: string): Promise<ArrayBuffer> {
  const material = typeof key === 'string' ? new TextEncoder().encode(key) : key;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    material,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(value));
}

function base64(bytes: ArrayBuffer): string {
  const input = new Uint8Array(bytes);
  let output = '';
  for (let offset = 0; offset < input.length; offset += 0x8000)
    output += String.fromCodePoint(...input.subarray(offset, offset + 0x8000));
  return btoa(output);
}

function fromBase64(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

interface TencentResponse {
  Response?: {
    Error?: { Code?: string; Message?: string };
    RequestId?: string;
    Result?: string;
    Audio?: string;
  };
}

async function requestTencent(
  env: SpeechEnvironment,
  service: 'asr' | 'tts',
  host: string,
  action: string,
  version: string,
  region: string,
  body: Record<string, unknown>,
  options: SpeechRequestOptions,
): Promise<TencentResponse> {
  const secretId = requireConfig(env.TENCENTCLOUD_SECRET_ID, 'TENCENTCLOUD_SECRET_ID');
  const secretKey = requireConfig(env.TENCENTCLOUD_SECRET_KEY, 'TENCENTCLOUD_SECRET_KEY');
  const timestamp = Math.floor((options.now?.() ?? Date.now()) / 1000);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const payload = JSON.stringify(body);
  const payloadHash = await sha256(payload);
  const canonicalHeaders = `content-type:${JSON_CONTENT_TYPE}\nhost:${host}\n`;
  const signedHeaders = 'content-type;host';
  const canonicalRequest = ['POST', '/', '', canonicalHeaders, signedHeaders, payloadHash].join(
    '\n',
  );
  const credentialScope = `${date}/${service}/tc3_request`;
  const stringToSign = [
    'TC3-HMAC-SHA256',
    String(timestamp),
    credentialScope,
    await sha256(canonicalRequest),
  ].join('\n');
  const secretDate = await hmac(`TC3${secretKey}`, date);
  const secretService = await hmac(secretDate, service);
  const secretSigning = await hmac(secretService, 'tc3_request');
  const signature = hex(await hmac(secretSigning, stringToSign));
  const authorization = `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const response = await (options.fetcher ?? fetch)(`https://${host}/`, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': JSON_CONTENT_TYPE,
      Host: host,
      'X-TC-Action': action,
      'X-TC-Version': version,
      'X-TC-Region': region,
      'X-TC-Timestamp': String(timestamp),
    },
    body: payload,
    signal: options.signal ?? AbortSignal.timeout(60_000),
  });
  let parsed: TencentResponse;
  try {
    parsed = (await response.json()) as TencentResponse;
  } catch {
    throw new SpeechProviderError(
      `TENCENT_${service.toUpperCase()}_INVALID_RESPONSE`,
      isRetryableStatus(response.status),
      '语音供应商返回了无法解析的响应。',
    );
  }
  if (!response.ok) {
    throw new SpeechProviderError(
      `TENCENT_${service.toUpperCase()}_HTTP_${response.status}`,
      isRetryableStatus(response.status),
      `语音供应商请求失败（${response.status}）。`,
    );
  }
  if (parsed.Response?.Error) {
    const code = parsed.Response.Error.Code ?? 'UNKNOWN';
    throw new SpeechProviderError(
      `TENCENT_${service.toUpperCase()}_${code}`,
      /Limit|Failed|Timeout|Internal|Unavailable|RequestLimit/i.test(code),
      '语音供应商拒绝了本次请求。',
    );
  }
  return parsed;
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
  const response = await requestTencent(
    env,
    'asr',
    'asr.tencentcloudapi.com',
    'SentenceRecognition',
    '2019-06-14',
    env.ASR_REGION ?? '',
    {
      EngSerViceType: requireConfig(env.ASR_ENGINE_MODEL_TYPE, 'ASR_ENGINE_MODEL_TYPE'),
      SourceType: 0,
      VoiceFormat: 'wav',
      Data: base64(audio),
    },
    options,
  );
  const text = response.Response?.Result;
  if (!text)
    throw new SpeechProviderError('TENCENT_ASR_EMPTY_RESULT', true, '语音供应商没有返回转写文字。');
  return { text, requestId: response.Response?.RequestId ?? null };
}

export async function synthesizeSpeech(
  env: SpeechEnvironment,
  text: string,
  options: SpeechRequestOptions = {},
): Promise<SynthesisResult> {
  validateTtsText(text);
  const codec = env.TTS_CODEC ?? 'mp3';
  if (codec.toLowerCase() !== 'mp3')
    throw new SpeechProviderError(
      'TTS_CODEC_UNSUPPORTED',
      false,
      '当前儿童播放链路只接受MP3音频。',
    );
  const response = await requestTencent(
    env,
    'tts',
    'tts.tencentcloudapi.com',
    'TextToVoice',
    '2019-08-23',
    env.TTS_REGION ?? '',
    {
      Text: text,
      SessionId: crypto.randomUUID(),
      VoiceType: Number(requireConfig(env.TTS_VOICE_TYPE, 'TTS_VOICE_TYPE')),
      PrimaryLanguage: 2,
      Codec: codec,
    },
    options,
  );
  const encoded = response.Response?.Audio;
  if (!encoded)
    throw new SpeechProviderError('TENCENT_TTS_EMPTY_RESULT', true, '语音供应商没有返回音频。');
  let audio: ArrayBuffer;
  try {
    audio = fromBase64(encoded);
  } catch {
    throw new SpeechProviderError(
      'TENCENT_TTS_INVALID_AUDIO',
      false,
      '语音供应商返回的音频无法解码。',
    );
  }
  if (!audio.byteLength)
    throw new SpeechProviderError('TENCENT_TTS_INVALID_AUDIO', false, '语音供应商返回了空音频。');
  return { audio, mimeType: 'audio/mpeg', requestId: response.Response?.RequestId ?? null };
}
