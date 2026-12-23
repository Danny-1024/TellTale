import * as wavefile from 'wavefile';
import { transcribeWav } from './api';
import { RECORDING_LIMIT_BYTES, RECORDING_LIMIT_MS } from './recording';

export async function normalizeVoice(blob: Blob, signal: AbortSignal) {
  if (!blob.size || blob.size > RECORDING_LIMIT_BYTES) throw new Error('录音为空或超过 3 MB。');
  signal.throwIfAborted();
  const context = new OfflineAudioContext(1, 1, 16000);
  const buffer = await context.decodeAudioData(await blob.arrayBuffer());
  signal.throwIfAborted();
  const durationMs = Math.ceil(buffer.duration * 1000);
  if (!buffer.length || durationMs > RECORDING_LIMIT_MS)
    throw new Error('录音时长需要在 60 秒以内，请重新录制。');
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

export async function transcribeVoice(blob: Blob, signal: AbortSignal) {
  const { bytes, durationMs } = await normalizeVoice(blob, signal);
  const text = await transcribeWav(bytes, durationMs, signal);
  signal.throwIfAborted();
  if (!text) throw new Error('没有识别出文字，请重试或改用打字输入。');
  return text;
}
