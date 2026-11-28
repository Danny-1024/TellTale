import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeVoice } from '../apps/worker/src/pcm.ts';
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
      body: encodeVoice(new Int16Array(16000)),
    }),
    {},
    session,
    service,
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'SPEECH_PROVIDER_NOT_CONFIGURED');
});

test('家庭 HTTP 入口不能提交未经课堂审核的任意朗读文字', async () => {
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
      OPENAI_SPEECH_API_KEY: 'openai-test',
    },
    session,
    service,
    {
      fetcher: async () =>
        new Response(Uint8Array.from([104, 101, 108, 108, 111]), {
          headers: { 'Content-Type': 'audio/mpeg', 'x-request-id': 'tts' },
        }),
    },
  );
  assert.equal(response.status, 404);
});

const asr = (audio: ArrayBuffer) =>
  new Request('https://telltale.test/api/v1/family/speech/asr?childId=' + crypto.randomUUID(), {
    method: 'POST',
    body: audio,
    headers: {
      Origin: 'https://telltale.test',
      'X-Telltale-Request': '1',
      'X-CSRF-Token': session.csrf,
      'X-Audio-Duration-Ms': '1',
      'Content-Type': 'audio/wav',
    },
  });
test('WAV 真实样本时长、破损、截断先于供应商请求校验', async () => {
  const samples = encodeVoice(new Int16Array(16000));
  for (const [audio, code] of [
    [new ArrayBuffer(20), 'ASR_INVALID_WAV'],
    [samples.slice(0, -2), 'ASR_INVALID_WAV'],
    [encodeVoice(new Int16Array(960001)), 'ASR_INPUT_TOO_LONG'],
  ] as const) {
    const response = await familySpeechHttp(asr(audio), {}, session, service);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, code);
  }
});
test('模拟供应商响应期间撤回再授权时丢弃转写，不泄露识别结果', async () => {
  let revision = 1;
  const response = await familySpeechHttp(
    asr(encodeVoice(new Int16Array(16000))),
    { OPENAI_SPEECH_API_KEY: 'test' },
    session,
    {
      checkAccess: () => ({ ok: true, value: { revision } }),
    },
    {
      fetcher: async () => {
        revision += 2;
        return Response.json({ text: 'private result' });
      },
    },
  );
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, 'CONSENT_CHANGED');
});
