import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSoundEffects, type SoundEffect } from '../src/classroom/soundEffects';

function mockAudioContext(initialState: AudioContextState = 'running') {
  const counts = { oscillators: 0, buffers: 0, resumed: 0, closed: 0 };
  const param = () => ({
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const ctx = {
    state: initialState,
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    resume() {
      counts.resumed++;
      this.state = 'running';
      return Promise.resolve();
    },
    close() {
      counts.closed++;
      this.state = 'closed';
      return Promise.resolve();
    },
    createOscillator() {
      counts.oscillators++;
      return { type: 'sine', frequency: param(), connect() {}, start() {}, stop() {} };
    },
    createGain() {
      return { gain: param(), connect() {} };
    },
    createBiquadFilter() {
      return { type: 'bandpass', frequency: param(), Q: param(), connect() {} };
    },
    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) };
    },
    createBufferSource() {
      counts.buffers++;
      return { buffer: null, connect() {}, start() {}, stop() {} };
    },
  };
  return { ctx: ctx as unknown as AudioContext, counts };
}

function mockStorage(initial?: Record<string, string>) {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    data,
  };
}

test('all 7 sound effects synthesize cleanly and resume suspended AudioContext', () => {
  const { ctx, counts } = mockAudioContext('suspended');
  const sfx = createSoundEffects({
    createContext: () => ctx,
    storage: mockStorage(),
    now: () => 1000,
  });
  const all: SoundEffect[] = ['flip', 'tap', 'step', 'correct', 'retry', 'celebrate', 'save'];
  for (const effect of all) {
    assert.equal(sfx.play(effect), true, `Expected ${effect} to play`);
  }
  assert.ok(counts.resumed >= 1);
  assert.ok(counts.oscillators >= 10);
  assert.ok(counts.buffers >= 2);
  sfx.dispose();
  assert.equal(counts.closed, 1);
});

test('mute toggle persists to storage and suppresses playback', () => {
  const storage = mockStorage({ 'telltale:sfx': '0' });
  const { ctx, counts } = mockAudioContext();
  const sfx = createSoundEffects({
    createContext: () => ctx,
    storage,
    now: () => 1000,
  });
  assert.equal(sfx.isEnabled(), false);
  assert.equal(sfx.play('tap'), false);
  assert.equal(counts.oscillators, 0);

  assert.equal(sfx.toggle(), true);
  assert.equal(storage.data.get('telltale:sfx'), '1');
  assert.equal(sfx.play('tap'), true);
  assert.ok(counts.oscillators > 0);
});

test('throttles rapid repeated triggers of the same effect within 65 ms', () => {
  let clock = 1000;
  const { ctx } = mockAudioContext();
  const sfx = createSoundEffects({
    createContext: () => ctx,
    storage: mockStorage(),
    now: () => clock,
    minGapMs: 65,
  });
  assert.equal(sfx.play('tap'), true);
  clock += 30;
  assert.equal(sfx.play('tap'), false);
  assert.equal(sfx.play('flip'), true);
  clock += 40;
  assert.equal(sfx.play('tap'), true);
});

test('missing AudioContext degrades safely without throwing', () => {
  const sfx = createSoundEffects({
    createContext: () => null,
    storage: null,
  });
  assert.equal(sfx.play('celebrate'), false);
  assert.equal(sfx.toggle(), false);
  assert.doesNotThrow(() => sfx.dispose());
});

test('classroom components wire SFX, mute toggle, and game cloud TTS resolution', () => {
  const topBar = readFileSync(new URL('../src/classroom/StageTopBar.vue', import.meta.url), 'utf8');
  const stage = readFileSync(new URL('../src/classroom/StoryStage.vue', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../src/classroom/OrgGameArena.vue', import.meta.url), 'utf8');
  const theatre = readFileSync(
    new URL('../src/classroom/StoryTheatre.vue', import.meta.url),
    'utf8',
  );
  assert.match(topBar, /emit\('toggleSound'\)/);
  assert.match(stage, /show-sound/);
  assert.match(stage, /classroomSfx\.play\('flip'\)/);
  assert.match(stage, /classroomSfx\.play\('save'\)/);
  assert.match(stage, /:resolve-audio="resolveAudioUrl"/);
  assert.match(game, /props\.resolveAudio/);
  assert.match(game, /classroomSfx\.play\('retry'\)/);
  assert.match(game, /classroomSfx\.play\(allDone \? 'celebrate' : 'correct'\)/);
  assert.match(theatre, /classroomSfx\.play\('step'\)/);
  assert.match(theatre, /classroomSfx\.play\('celebrate'\)/);
});
