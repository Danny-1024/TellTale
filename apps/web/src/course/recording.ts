export const RECORDING_LIMIT_MS = 60_000;
export const RECORDING_LIMIT_BYTES = 3_000_000;
const FORMATS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export interface RecordingState {
  phase: 'idle' | 'requesting' | 'recording' | 'stopping' | 'ready';
  url: string;
  durationMs: number;
  bytes: number;
  error: string;
  notice: string;
}
export interface RecordingEnvironment {
  secure: boolean;
  supports: (type: string) => boolean;
  getStream: () => Promise<MediaStream>;
  createRecorder: (stream: MediaStream, type: string) => MediaRecorder;
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  now: () => number;
  schedule: (tick: () => void) => () => void;
}
const initial = (): RecordingState => ({
  phase: 'idle',
  url: '',
  durationMs: 0,
  bytes: 0,
  error: '',
  notice: '',
});
export function browserRecordingEnvironment(): RecordingEnvironment {
  return {
    secure: window.isSecureContext,
    supports: (type) =>
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported(type),
    getStream: () => navigator.mediaDevices.getUserMedia({ audio: true, video: false }),
    createRecorder: (stream, mimeType) => new MediaRecorder(stream, { mimeType }),
    createUrl: (blob) => URL.createObjectURL(blob),
    revokeUrl: (url) => URL.revokeObjectURL(url),
    now: () => performance.now(),
    schedule: (tick) => {
      const timer = setInterval(tick, 100);
      return () => clearInterval(timer);
    },
  };
}
function recordingError(cause: unknown) {
  const name = cause instanceof Error ? cause.name : '';
  const known: Record<string, string> = {
    NotAllowedError: '麦克风权限未获允许。请检查浏览器权限，或继续输入文字。',
    SecurityError: '浏览器禁止使用麦克风，请继续输入文字。',
    NotFoundError: '没有找到麦克风，请连接设备或继续输入文字。',
    NotReadableError: '麦克风暂时不可用，可能被其他程序占用，请重试或输入文字。',
    AbortError: '录音被中断，请重新录制或输入文字。',
    NotSupportedError: '浏览器不支持可用的录音格式，请继续输入文字。',
  };
  return (
    known[name] ??
    (cause instanceof Error ? `录音失败：${cause.message}` : '录音失败，请重新录制或输入文字。')
  );
}

/** 原始音频只驻留本页；序号使取消后的权限结果和编码回调无法恢复录音。 */
export class AdultRecording {
  state = initial();
  private sequence = 0;
  private disposed = false;
  private stream: MediaStream | undefined;
  private recorder: MediaRecorder | undefined;
  private chunks: Blob[] = [];
  private recorded: Blob | undefined;
  recording() {
    return this.state.phase === 'ready' ? this.recorded : undefined;
  }
  private startedAt = 0;
  private cancelTimer: (() => void) | undefined;

  constructor(
    private env: RecordingEnvironment,
    private changed: (state: RecordingState) => void,
  ) {}
  private emit() {
    this.changed({ ...this.state });
  }
  private releaseTracks() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    this.cancelTimer?.();
    this.cancelTimer = undefined;
  }
  clear(notice = '') {
    this.sequence++;
    const recorder = this.recorder;
    this.recorder = undefined;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (recorder.state !== 'inactive') recorder.stop();
    }
    this.releaseTracks();
    this.chunks = [];
    this.recorded = undefined;
    if (this.state.url) this.env.revokeUrl(this.state.url);
    this.state = { ...initial(), notice };
    this.emit();
  }
  async start(consented: boolean) {
    if (this.disposed || ['requesting', 'recording', 'stopping'].includes(this.state.phase)) return;
    if (!consented) {
      this.state.error = '请先同意在本页使用麦克风。';
      this.emit();
      return;
    }
    this.clear();
    if (!this.env.secure || !FORMATS.some(this.env.supports)) {
      this.state.error = this.env.secure
        ? '浏览器不支持可用的录音格式，请继续输入文字。'
        : '录音需要安全连接，请通过HTTPS打开页面或输入文字。';
      this.emit();
      return;
    }
    const type = FORMATS.find(this.env.supports)!;
    const sequence = this.sequence;
    this.state.phase = 'requesting';
    this.emit();
    try {
      const stream = await this.env.getStream();
      // 权限框可能很晚才返回，已取消或离页时只释放设备，不创建录音器。
      if (sequence !== this.sequence) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      const recorder = this.env.createRecorder(stream, type);
      this.recorder = recorder;
      recorder.ondataavailable = (event) => {
        if (sequence !== this.sequence || !event.data.size) return;
        this.state.bytes += event.data.size;
        // 最后一个编码分片也可能越界，超限录音不创建可播放地址。
        if (this.state.bytes > RECORDING_LIMIT_BYTES) {
          this.state.error = '录音超过3 MB，已删除音频，请重新录制或输入文字。';
          this.chunks = [];
        } else if (!this.state.error) this.chunks.push(event.data);
        if (this.state.bytes >= RECORDING_LIMIT_BYTES) this.stop('已达到3 MB限制，录音已停止。');
        this.emit();
      };
      recorder.onerror = () => {
        if (sequence !== this.sequence) return;
        this.clear();
        this.state.error = '浏览器录音编码失败，已释放麦克风，请重新录制或输入文字。';
        this.emit();
      };
      recorder.onstop = () => {
        if (sequence !== this.sequence) return;
        this.releaseTracks();
        this.recorder = undefined;
        if (!this.state.error && this.chunks.length) {
          const blob = new Blob(this.chunks, { type: recorder.mimeType || type });
          this.recorded = blob;
          this.state.url = this.env.createUrl(blob);
          this.state.phase = 'ready';
        } else {
          this.state.phase = 'idle';
          if (!this.state.error) this.state.error = '没有录到音频，请检查麦克风后重试。';
        }
        this.chunks = [];
        this.emit();
      };
      this.startedAt = this.env.now();
      recorder.start(200);
      this.state.phase = 'recording';
      this.cancelTimer = this.env.schedule(() => {
        this.state.durationMs = Math.min(RECORDING_LIMIT_MS, this.env.now() - this.startedAt);
        if (this.state.durationMs >= RECORDING_LIMIT_MS) this.stop('已达到60秒限制，录音已停止。');
        this.emit();
      });
      this.emit();
    } catch (cause) {
      if (sequence !== this.sequence) return;
      this.clear();
      this.state.error = recordingError(cause);
      this.emit();
    }
  }
  stop(notice = '') {
    if (this.state.phase !== 'recording' || !this.recorder) return;
    this.state.durationMs = Math.min(RECORDING_LIMIT_MS, this.env.now() - this.startedAt);
    this.state.phase = 'stopping';
    this.state.notice = notice;
    // stop会异步交付最后一个分片；设备立即释放，分片到达后才开放试听。
    this.recorder.stop();
    this.releaseTracks();
    this.emit();
  }
  dispose() {
    this.disposed = true;
    this.clear();
  }
}
