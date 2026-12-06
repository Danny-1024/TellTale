import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SpeechProviderError,
  synthesizeSpeech,
  transcribeAudio,
} from '../apps/worker/src/speech.ts';

const environment = {
  TENCENTCLOUD_SECRET_ID: 'AKID-test',
  TENCENTCLOUD_SECRET_KEY: 'secret-test',
  ASR_REGION: 'ap-guangzhou',
  ASR_ENGINE_MODEL_TYPE: '16k_zh',
  TTS_REGION: 'ap-guangzhou',
  TTS_VOICE_TYPE: '101001',
  TTS_CODEC: 'mp3',
};

test('ASR 请求使用TC3签名并限制真实录音输入', async () => {
  let request: Request | undefined;
  const result = await transcribeAudio(
    environment,
    Uint8Array.from([1, 2]).buffer,
    'audio/wav',
    1_000,
    {
      now: () => Date.parse('2026-12-20T04:00:00.000Z'),
      fetcher: async (input, init) => {
        request = new Request(input, init);
        return Response.json({ Response: { RequestId: 'asr-request', Result: 'hello world' } });
      },
    },
  );
  assert.deepEqual(result, { text: 'hello world', requestId: 'asr-request' });
  assert.equal(request?.headers.get('X-TC-Action'), 'SentenceRecognition');
  assert.match(
    request?.headers.get('Authorization') ?? '',
    /^TC3-HMAC-SHA256 Credential=AKID-test\//,
  );
  assert.equal((JSON.parse(await request!.text()) as { Data: string }).Data, 'AQI=');
});

test('TTS 只接受英文输入并解码MP3响应', async () => {
  const result = await synthesizeSpeech(environment, 'Hello, world!', {
    fetcher: async () =>
      Response.json({ Response: { RequestId: 'tts-request', Audio: 'aGVsbG8=' } }),
  });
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
