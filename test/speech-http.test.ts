import assert from 'node:assert/strict';
import test from 'node:test';
import { retryAfterMs, waitForRetry } from '../apps/worker/src/retry.ts';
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
        'X-Voice-Confirmed': '1',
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
      'X-Voice-Confirmed': '1',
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

const mockKey = { OPENAI_SPEECH_API_KEY: 'test' };
const makeAudio = () => asr(encodeVoice(new Int16Array(1600)));

test('临时服务错误最多补发一次，第二次发送前核对课堂和授权', async () => {
  let calls = 0,
    checks = 0;
  const response = await familySpeechHttp(makeAudio(), mockKey, session, service, {
    verifyCourse: async () => {
      checks++;
    },
    fetcher: async () =>
      ++calls === 1 ? new Response(null, { status: 503 }) : Response.json({ text: 'ok' }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).text, 'ok');
  assert.equal(calls, 2);
  assert.equal(checks, 3);
});

test('身份错误、余额不足和超过期限的退避时间均不补发', async () => {
  for (const [status, code, seconds] of [
    [401, 'invalid_api_key', '0'],
    [429, 'insufficient_quota', '0'],
    [429, 'rate_limit_exceeded', '61'],
  ] as const) {
    let calls = 0;
    const response = await familySpeechHttp(makeAudio(), mockKey, session, service, {
      fetcher: async () => {
        calls++;
        return Response.json({ error: { code } }, { status, headers: { 'Retry-After': seconds } });
      },
    });
    assert.equal(response.status, 502);
    assert.equal(calls, 1);
    assert.equal((await response.json()).error.retryable, seconds === '61');
  }
});

test('重试期间取消或撤回后重新授权都不重复发送录音', async () => {
  for (const change of ['cancel', 'revoke']) {
    const controller = new AbortController();
    let revision = 1,
      calls = 0;
    const response = await familySpeechHttp(
      makeAudio(),
      mockKey,
      session,
      {
        checkAccess: () => ({ ok: true, value: { revision } }),
      },
      {
        signal: controller.signal,
        fetcher: async () => {
          calls++;
          if (change === 'cancel') queueMicrotask(() => controller.abort());
          else revision += 2;
          return new Response(null, { status: 500 });
        },
      },
    );
    assert.equal(response.status, 409);
    assert.equal(
      (await response.json()).error.code,
      change === 'cancel' ? 'CANCELLED' : 'CONSENT_CHANGED',
    );
    assert.equal(calls, 1);
  }
});

test('服务退避支持秒数和日期，取消信号打断等待', async () => {
  const now = Date.UTC(2026, 10, 5);
  assert.equal(retryAfterMs(new Headers({ 'Retry-After': '7' }), now), 7000);
  assert.equal(
    retryAfterMs(new Headers({ 'Retry-After': new Date(now + 4000).toUTCString() }), now),
    4000,
  );
  const controller = new AbortController();
  const result = waitForRetry(5000, Date.now() + 10000, controller.signal);
  controller.abort();
  assert.equal(await result, false);
});

test('重复临时错误结束在第二次尝试', async () => {
  let calls = 0;
  const response = await familySpeechHttp(makeAudio(), mockKey, session, service, {
    fetcher: async () => {
      calls++;
      throw new TypeError('network');
    },
  });
  assert.equal(response.status, 502);
  assert.equal(calls, 2);
});

test('家庭已授权也需单独确认即将上传的语音', async () => {
  const request = makeAudio();
  request.headers.delete('X-Voice-Confirmed');
  const result = await familySpeechHttp(request, mockKey, session, service, {
    fetcher: async () => assert.fail('未经确认不得发送'),
  });
  assert.equal(result.status, 403);
  assert.equal((await result.json()).error.code, 'VOICE_CONSENT_REQUIRED');
});
