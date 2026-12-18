import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SpeechProviderError,
  synthesizeSpeech,
  transcribeAudio,
} from '../apps/worker/src/speech.ts';

const environment = {
  OPENAI_SPEECH_API_KEY: 'openai-test',
};

test('Cloudflare 中文转写预扣整分钟，额度不足、缺绑定和服务故障均不切换付费接口', async () => {
  const charges: number[] = [];
  let calls = 0,
    allow = true,
    paid = 0;
  const input = new Uint8Array([82, 73, 70, 70]).buffer;
  const env = {
    ...environment,
    SPEECH_PROVIDER: 'workers-ai',
    AI: {
      run: async (name: string, data: { language: string; audio: string }) => {
        calls++;
        assert.equal(name, '@cf/openai/whisper-large-v3-turbo');
        assert.equal(data.language, 'zh');
        assert.equal(data.audio, 'UklGRg==');
        if (calls > 1) throw Error('provider failure');
        return { text: ' 公园 ' };
      },
    },
    QUOTAS: {
      getByName: () => ({
        reserveSpeech: async (n: number) => {
          charges.push(n);
          return { granted: allow, resetAt: Date.now() + 100000 };
        },
      }),
    },
  };
  const options = {
    fetcher: async () => {
      paid++;
      throw Error('unexpected');
    },
  };
  const asr = () => transcribeAudio(env, input, 'audio/wav', 1500, options);
  assert.equal((await asr()).text, '公园');
  await assert.rejects(asr(), { code: 'SPEECH_UNAVAILABLE' });
  allow = false;
  await assert.rejects(asr(), { code: 'SPEECH_FREE_LIMIT' });
  await assert.rejects(synthesizeSpeech(env, 'Hello', options), { code: 'SPEECH_FREE_LIMIT' });
  await assert.rejects(
    synthesizeSpeech({ ...environment, SPEECH_PROVIDER: 'workers-ai' }, 'Hello', options),
    { code: 'SPEECH_PROVIDER_NOT_CONFIGURED' },
  );
  assert.deepEqual(charges, [47, 47, 47, 7]);
  assert.equal(calls, 2);
  assert.equal(paid, 0);
});

test('ASR 请求使用OpenAI文件转写并限制真实录音输入', async () => {
  let request: Request | undefined;
  const result = await transcribeAudio(
    environment,
    Uint8Array.from([1, 2]).buffer,
    'audio/wav',
    1_000,
    {
      fetcher: async (input, init) => {
        request = new Request(input, init);
        return new Response(JSON.stringify({ text: 'hello world' }), {
          headers: { 'Content-Type': 'application/json', 'x-request-id': 'asr-request' },
        });
      },
    },
  );
  assert.deepEqual(result, { text: 'hello world', requestId: 'asr-request' });
  assert.equal(request?.url, 'https://api.openai.com/v1/audio/transcriptions');
  assert.equal(request?.headers.get('Authorization'), 'Bearer openai-test');
  const form = await request!.formData();
  assert.equal(form.get('model'), 'gpt-transcribe');
  assert.equal((form.get('file') as File).name, 'recording.wav');
  assert.deepEqual([...new Uint8Array(await (form.get('file') as File).arrayBuffer())], [1, 2]);
});

// WebSocket 事件由测试构造。编码器使用真实非静音 PCM，供应商验收另行执行。
function syntheticSocket(transcript: string, status = 'completed', silent = false) {
  const socket = Object.assign(new EventTarget(), {
    readyState: 1,
    accept() {},
    close() {
      this.readyState = 3;
    },
    send(data: string) {
      const request = JSON.parse(data);
      assert.equal(request.type, 'response.create');
      assert.equal(request.response.conversation, 'none');
      assert.equal(request.response.audio.output.voice, 'coral');
      assert.equal(request.response.input[0].content[0].text, 'Hello, world!');
      const samples = new Int16Array(12000);
      if (!silent)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.round(10000 * Math.sin(i / 12));
      const emit = (event: unknown) =>
        socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(event) }));
      emit({
        type: 'response.output_audio.delta',
        delta: Buffer.from(samples.buffer).toString('base64'),
      });
      emit({ type: 'response.output_audio.done' });
      emit({ type: 'response.output_audio_transcript.done', transcript });
      emit({ type: 'response.done', response: { id: 'tts-id', status } });
    },
  });
  const fetcher: typeof fetch = async (input, init) => {
    assert.equal(String(input), 'https://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini');
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer openai-test');
    return { status: 101, webSocket: socket } as unknown as Response;
  };
  return { fetcher, socket };
}
test('模拟 Realtime 事件仅在音频、文字和完成状态均一致时编码 MP3', async () => {
  const options = syntheticSocket('Hello world.');
  const result = await synthesizeSpeech(environment, 'Hello, world!', options);
  assert.equal(result.mimeType, 'audio/mpeg');
  assert.equal(result.requestId, 'tts-id');
  assert(result.audio.byteLength > 4000);
  assert.equal(options.socket.readyState, 3);
  for (const bad of [
    syntheticSocket('Hello, children!'),
    syntheticSocket('Hello world', 'cancelled'),
    syntheticSocket('Hello world', 'completed', true),
  ]) {
    await assert.rejects(
      () => synthesizeSpeech(environment, 'Hello, world!', bad),
      SpeechProviderError,
    );
    assert.equal(bad.socket.readyState, 3);
  }
  await assert.rejects(
    () => synthesizeSpeech(environment, '你好'),
    (error: unknown) => error instanceof SpeechProviderError && error.code === 'TTS_INPUT_INVALID',
  );
});

test('缺少语音配置时立即失败且不调用外部服务', async () => {
  await assert.rejects(
    () => transcribeAudio({}, new ArrayBuffer(2), 'audio/wav', 1_000),
    (error: unknown) =>
      error instanceof SpeechProviderError && error.code === 'SPEECH_PROVIDER_NOT_CONFIGURED',
  );
});
