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

test('TTS 使用OpenAI语音接口并只接受英文输入', async () => {
  const result = await synthesizeSpeech(environment, 'Hello, world!', {
    fetcher: async (input, init) => {
      const request = new Request(input, init);
      assert.equal(request.url, 'https://api.openai.com/v1/audio/speech');
      assert.equal(request.headers.get('Authorization'), 'Bearer openai-test');
      assert.deepEqual(await request.json(), {
        model: 'gpt-4o-mini-tts',
        voice: 'coral',
        input: 'Hello, world!',
        response_format: 'mp3',
      });
      return new Response(Uint8Array.from([104, 101, 108, 108, 111]), {
        headers: { 'Content-Type': 'audio/mpeg', 'x-request-id': 'tts-request' },
      });
    },
  });
  assert.equal(result.requestId, 'tts-request');
  assert.equal(result.mimeType, 'audio/mpeg');
  assert.deepEqual([...new Uint8Array(result.audio)], [104, 101, 108, 108, 111]);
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
