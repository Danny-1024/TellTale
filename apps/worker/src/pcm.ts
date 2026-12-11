import * as wavefile from 'wavefile';
import { HttpError } from './security';

// Node 测试加载 CommonJS，workerd 打包采用模块导出，两条路径使用同一 WAV 解码器。
const waveModule: { WaveFile?: typeof wavefile.WaveFile; default?: typeof wavefile } = wavefile;
const WaveFile = waveModule.WaveFile ?? waveModule.default!.WaveFile;
export function voicePcm(audio: ArrayBuffer) {
  const wav = new WaveFile();
  try {
    wav.fromBuffer(new Uint8Array(audio));
  } catch (error) {
    if (error instanceof Error)
      throw new HttpError(400, 'ASR_INVALID_WAV', '音频无法解码，请重新录制。');
    throw error;
  }
  const fmt = wav.fmt as {
    audioFormat: number;
    sampleRate: number;
    numChannels: number;
    bitsPerSample: number;
    blockAlign: number;
    byteRate: number;
  };
  const data = wav.data as { samples: Uint8Array; chunkSize: number };
  if (
    wav.container !== 'RIFF' ||
    wav.format !== 'WAVE' ||
    wav.chunkSize + 8 !== audio.byteLength ||
    fmt.audioFormat !== 1 ||
    fmt.sampleRate !== 16000 ||
    fmt.numChannels !== 1 ||
    fmt.bitsPerSample !== 16 ||
    fmt.blockAlign !== 2 ||
    fmt.byteRate !== 32000 ||
    !data.samples.length ||
    data.samples.length !== data.chunkSize ||
    data.samples.length % 2 !== 0
  )
    throw new HttpError(400, 'ASR_INVALID_WAV', '需要 16 kHz 单声道、16 位 PCM WAV 录音。');
  const durationMs = data.samples.length / 32;
  if (durationMs > 60000) throw new HttpError(400, 'ASR_INPUT_TOO_LONG', '录音不能超过60秒。');
  // 重新封装纯 PCM 样本，删除来源文件中的附带信息，服务端不持久化音频。
  return { audio: encodeVoice(new Int16Array(data.samples.slice().buffer)), durationMs };
}
export function encodeVoice(samples: Int16Array) {
  const wav = new WaveFile();
  wav.fromScratch(1, 16000, '16', samples);
  return new Uint8Array(wav.toBuffer()).buffer;
}
