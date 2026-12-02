import * as wavefile from 'wavefile';
import { RECORDING_LIMIT_BYTES, RECORDING_LIMIT_MS } from './recording';

// 浏览器先解码自己实际支持的 MediaRecorder 容器，再将单声道 PCM 发往同源服务。
export async function normalizeVoice(blob: Blob, signal: AbortSignal) {
  if (!blob.size || blob.size > RECORDING_LIMIT_BYTES) throw new Error('录音为空或超过3 MB。');
  signal.throwIfAborted();
  const context = new OfflineAudioContext(1, 1, 16000);
  const buffer = await context.decodeAudioData(await blob.arrayBuffer());
  signal.throwIfAborted();
  const durationMs = Math.ceil(buffer.duration * 1000);
  if (!buffer.length || durationMs > RECORDING_LIMIT_MS)
    throw new Error('录音时长需要在60秒以内，请重新录制。');
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  );
  const pcm = new Int16Array(buffer.length);
  for (let index = 0; index < pcm.length; index++) {
    const value = channels.reduce((sum, channel) => sum + channel[index]!, 0) / channels.length;
    pcm[index] = Math.round(Math.max(-1, Math.min(1, value)) * (value < 0 ? 32768 : 32767));
  }
  const file = new wavefile.WaveFile();
  file.fromScratch(1, 16000, '16', pcm);
  const bytes = new Uint8Array(file.toBuffer());
  if (bytes.length > RECORDING_LIMIT_BYTES) throw new Error('转写音频过大，请缩短录音。');
  return { bytes, durationMs };
}
export async function transcribeVoice(blob: Blob, signal: AbortSignal, classCode?: string) {
  const { bytes, durationMs } = await normalizeVoice(blob, signal);
  const classroom = classCode !== undefined;
  const session = await fetch(classroom ? '/api/v1/session' : '/api/v1/family/session', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    redirect: 'error',
  });
  const auth = await session.json();
  if (!session.ok || (classroom ? auth.session?.mode : auth.mode) !== 'adult' || !auth.csrf)
    throw new Error('请由当前课堂的成人确认转写。');
  const response = await fetch(
    classroom ? '/api/v1/course/speech/asr' : '/api/v1/family/speech/asr',
    {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
      headers: {
        'Content-Type': 'audio/wav',
        'X-Audio-Duration-Ms': String(durationMs),
        'X-Telltale-Request': '1',
        'X-CSRF-Token': auth.csrf,
        // 仅在录音面板明确确认后调用，家庭与机构都要声明本次发送。
        'X-Voice-Confirmed': '1',
        ...(classroom ? { 'X-Adult-Code': classCode } : {}),
      },
      body: bytes,
    },
  );
  const data = await response.json();
  if (!response.ok || typeof data.text !== 'string' || !data.text.trim())
    throw new Error(data.error?.message ?? '没有识别出文字，请重试。');
  signal.throwIfAborted();
  return data.text.trim() as string;
}
