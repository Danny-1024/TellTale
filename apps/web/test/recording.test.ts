import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AdultRecording,
  RECORDING_LIMIT_BYTES,
  RECORDING_LIMIT_MS,
  type RecordingEnvironment,
} from '../src/course/recording';

// 这里只隔离设备、时钟及编码事件，真实麦克风和容器解码另行验收。
function fixture() {
  let calls = 0,
    stops = 0,
    now = 0;
  let tick: (() => void) | undefined;
  let getStream: () => Promise<MediaStream> = async () => stream;
  const urls: Blob[] = [],
    revoked: string[] = [];
  const stream = {
    getTracks: () => [
      {
        stop: () => {
          stops++;
        },
      },
    ],
  } as unknown as MediaStream;
  const encoded = {
    state: 'inactive',
    mimeType: 'audio/webm;codecs=opus',
    ondataavailable: null as ((event: { data: Blob }) => void) | null,
    onstop: null as (() => void) | null,
    onerror: null as (() => void) | null,
    start() {
      this.state = 'recording';
    },
    stop() {
      this.state = 'inactive';
    },
  };
  const env: RecordingEnvironment = {
    secure: true,
    supports: (type) => type === encoded.mimeType,
    getStream: () => {
      calls++;
      return getStream();
    },
    createRecorder: () => encoded as unknown as MediaRecorder,
    createUrl: (blob) => {
      urls.push(blob);
      return `blob:test-${urls.length}`;
    },
    revokeUrl: (url) => {
      revoked.push(url);
    },
    now: () => now,
    schedule: (value) => {
      tick = value;
      return () => {
        tick = undefined;
      };
    },
  };
  const recording = new AdultRecording(env, () => undefined);
  return {
    recording,
    env,
    encoded,
    urls,
    revoked,
    stream,
    counts: () => ({ calls, stops, timer: Boolean(tick) }),
    advance(ms: number) {
      now += ms;
      tick?.();
    },
    data(bytes = 100) {
      encoded.ondataavailable?.({ data: new Blob([new Uint8Array(bytes)]) });
    },
    finish() {
      encoded.onstop?.();
    },
    request(value: () => Promise<MediaStream>) {
      getStream = value;
    },
  };
}
test('没有授权、没有安全上下文或格式不支持时不请求设备', async () => {
  const f = fixture();
  await f.recording.start(false);
  assert.match(f.recording.state.error, /先同意/);
  f.env.secure = false;
  await f.recording.start(true);
  assert.match(f.recording.state.error, /安全连接/);
  f.env.secure = true;
  f.env.supports = () => false;
  await f.recording.start(true);
  assert.match(f.recording.state.error, /录音格式/);
  assert.equal(f.counts().calls, 0);
});
test('取消权限等待后迟到流立即关闭且不创建录音', async () => {
  const f = fixture();
  let resolve!: (stream: MediaStream) => void;
  f.request(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const pending = f.recording.start(true);
  await f.recording.start(true);
  assert.equal(f.counts().calls, 1);
  f.recording.clear();
  resolve(f.stream);
  await pending;
  assert.equal(f.counts().stops, 1);
  assert.equal(f.recording.state.phase, 'idle');
  assert.equal(f.urls.length, 0);
});
test('权限拒绝和设备异常保留可读原因', async () => {
  const f = fixture();
  f.request(async () => {
    throw new DOMException('denied', 'NotAllowedError');
  });
  await f.recording.start(true);
  assert.match(f.recording.state.error, /权限未获允许/);
  assert.equal(f.recording.state.phase, 'idle');
  f.request(async () => {
    throw new DOMException('missing', 'NotFoundError');
  });
  await f.recording.start(true);
  assert.match(f.recording.state.error, /没有找到麦克风/);
});
test('停止立即释放设备，最后分片到达后才开放本地试听', async () => {
  const f = fixture();
  await f.recording.start(true);
  f.advance(1200);
  f.data();
  f.recording.stop();
  assert.equal(f.counts().stops, 1);
  assert.equal(f.counts().timer, false);
  assert.equal(f.recording.state.phase, 'stopping');
  assert.equal(f.recording.state.url, '');
  f.data(50);
  f.finish();
  assert.equal(f.recording.state.phase, 'ready');
  assert.equal(f.urls[0]!.size, 150);
  assert.equal(f.urls[0]!.type, 'audio/webm;codecs=opus');
  f.recording.clear();
  assert.deepEqual(f.revoked, ['blob:test-1']);
  assert.equal(f.recording.state.bytes, 0);
});
test('60秒自动停止，重复停止不再接触设备', async () => {
  const f = fixture();
  await f.recording.start(true);
  f.data();
  f.advance(RECORDING_LIMIT_MS - 1);
  assert.equal(f.recording.state.phase, 'recording');
  f.advance(1);
  assert.equal(f.recording.state.phase, 'stopping');
  assert.match(f.recording.state.notice, /60秒/);
  f.recording.stop();
  assert.equal(f.counts().stops, 1);
  f.finish();
  assert.equal(f.recording.state.durationMs, RECORDING_LIMIT_MS);
});
test('恰好3MB停止，最后分片超限时不提供试听', async () => {
  const f = fixture();
  await f.recording.start(true);
  f.data(RECORDING_LIMIT_BYTES);
  assert.equal(f.recording.state.phase, 'stopping');
  f.data(1);
  f.finish();
  assert.match(f.recording.state.error, /超过3 MB/);
  assert.equal(f.recording.state.url, '');
  assert.equal(f.urls.length, 0);
});
test('取消录音后晚到回调不能重新创建音频', async () => {
  const f = fixture();
  await f.recording.start(true);
  const data = f.encoded.ondataavailable!,
    stop = f.encoded.onstop!;
  f.data();
  f.recording.clear();
  data({ data: new Blob(['late']) });
  stop();
  assert.equal(f.recording.state.phase, 'idle');
  assert.equal(f.recording.state.url, '');
  assert.equal(f.counts().timer, false);
});
test('重录撤销旧地址，编码失败清理设备和音频', async () => {
  const f = fixture();
  await f.recording.start(true);
  f.data();
  f.recording.stop();
  f.finish();
  await f.recording.start(true);
  assert.deepEqual(f.revoked, ['blob:test-1']);
  f.encoded.onerror!();
  assert.equal(f.counts().stops, 2);
  assert.equal(f.counts().timer, false);
  assert.match(f.recording.state.error, /编码失败/);
  assert.equal(f.recording.state.url, '');
});
test('开始编码失败仍释放已取得的麦克风，离页后不能再开始', async () => {
  const f = fixture();
  f.encoded.start = () => {
    throw new DOMException('encoding', 'NotSupportedError');
  };
  await f.recording.start(true);
  assert.equal(f.counts().stops, 1);
  assert.match(f.recording.state.error, /格式/);
  f.recording.dispose();
  await f.recording.start(true);
  assert.equal(f.counts().calls, 1);
});
