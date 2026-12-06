import assert from 'node:assert/strict';
import test from 'node:test';
import { familySpeechHttp } from '../apps/worker/src/speech-http.ts';

const session = {
  principal: {
    familyId: crypto.randomUUID(),
    adultId: crypto.randomUUID(),
    mode: 'adult' as const,
  },
  csrf: 'csrf-token',
};
const service = {
  checkAccess: () => ({ ok: true as const, value: { revision: 1 } }),
};

test('ASR HTTP边界先检查成人语音授权并保留供应商未配置阻塞', async () => {
  const response = await familySpeechHttp(
    new Request(`https://telltale.test/api/v1/family/speech/asr?childId=${crypto.randomUUID()}`, {
      method: 'POST',
      headers: {
        Origin: 'https://telltale.test',
        'X-Telltale-Request': '1',
        'X-CSRF-Token': session.csrf,
        'X-Audio-Duration-Ms': '1000',
        'Content-Type': 'audio/wav',
      },
      body: Uint8Array.from([1, 2]),
    }),
    {},
    session,
    service,
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'SPEECH_PROVIDER_NOT_CONFIGURED');
});

test('TTS HTTP边界返回MP3且不返回供应商原始响应', async () => {
  const response = await familySpeechHttp(
    new Request(`https://telltale.test/api/v1/family/speech/tts?childId=${crypto.randomUUID()}`, {
      method: 'POST',
      headers: {
        Origin: 'https://telltale.test',
        'X-Telltale-Request': '1',
        'X-CSRF-Token': session.csrf,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: 'Hello' }),
    }),
    {
      TENCENTCLOUD_SECRET_ID: 'AKID-test',
      TENCENTCLOUD_SECRET_KEY: 'secret-test',
      TTS_REGION: 'ap-guangzhou',
      TTS_VOICE_TYPE: '101001',
      TTS_CODEC: 'mp3',
    },
    session,
    service,
    { fetcher: async () => Response.json({ Response: { RequestId: 'tts', Audio: 'aGVsbG8=' } }) },
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'audio/mpeg');
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [104, 101, 108, 108, 111]);
});
