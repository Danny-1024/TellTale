import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeVoice } from '../apps/worker/src/pcm.ts';
import { handleAsr, handleTts } from '../apps/worker/src/speech-http.ts';

const headers = { 'Cache-Control': 'no-store' };

test('stateless handleAsr returns structured SPEECH_FALLBACK when unconfigured', async () => {
  const response = await handleAsr(
    new Request('https://telltale.test/api/v1/speech/asr', {
      method: 'POST',
      headers: {
        'Content-Type': 'audio/wav',
        'X-Audio-Duration-Ms': '1000',
      },
      body: encodeVoice(new Int16Array(16000)),
    }),
    {},
    headers,
  );
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, 'SPEECH_FALLBACK');
});

test('stateless handleAsr rejects non-WAV and oversized duration', async () => {
  const wrongMime = await handleAsr(
    new Request('https://telltale.test/api/v1/speech/asr', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/mp3', 'X-Audio-Duration-Ms': '1000' },
      body: new Uint8Array([1, 2, 3]),
    }),
    { OPENAI_SPEECH_API_KEY: 'test-key' },
    headers,
  );
  assert.equal(wrongMime.status, 415);

  const tooLong = await handleAsr(
    new Request('https://telltale.test/api/v1/speech/asr', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav', 'X-Audio-Duration-Ms': '61000' },
      body: encodeVoice(new Int16Array(16000)),
    }),
    { OPENAI_SPEECH_API_KEY: 'test-key' },
    headers,
  );
  assert.equal(tooLong.status, 400);
});

test('stateless handleTts returns structured SPEECH_FALLBACK when unconfigured and validates input', async () => {
  const unconfigured = await handleTts(
    { text: 'Hello world.' },
    {},
    headers,
    new AbortController().signal,
  );
  assert.equal(unconfigured.status, 503);
  assert.equal((await unconfigured.json()).error.code, 'SPEECH_FALLBACK');

  const invalid = await handleTts(
    { text: '' },
    { OPENAI_SPEECH_API_KEY: 'test-key' },
    headers,
    new AbortController().signal,
  );
  assert.equal(invalid.status, 400);
});
