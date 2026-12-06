import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { INSTRUCTION_TRACKS, instructionFor } from '../src/course/instructions';
import { LessonAudio, type PlaybackKind } from '../src/course/media';
import { learningInstruction } from '../src/course/experience';

test('八个儿童页面、三种练习、答完和默认步骤各自使用与文字匹配的预录文件', () => {
  const paths = new Set<string>();
  const folder = new URL('../public/samples/instructions/', import.meta.url);
  const digest = (value: string | Buffer) =>
    createHash('sha256').update(value).digest('hex').slice(0, 24);
  for (const stage of [
    'choose',
    'cover',
    'listen',
    'practice',
    'rest',
    'summary',
    'book',
    'report',
    'other',
  ]) {
    for (const [type, finished] of [
      ['choice', false],
      ['match', false],
      ['cloze', false],
      ['match', true],
    ] as const) {
      const current = instructionFor(stage, type, finished);
      assert.equal(current.text, learningInstruction(stage, type, finished));
      assert.match(current.audioUrl, /^\/samples\/instructions\/[0-9a-f]{24}-[0-9a-f]{24}\.mp3$/);
      if (stage === 'practice') assert.equal(current, INSTRUCTION_TRACKS[finished ? 'done' : type]);
      const name = current.audioUrl.split('/').at(-1)!;
      const data = readFileSync(new URL(name, folder));
      assert(data.byteLength > 10000);
      assert.equal(name, digest(current.text) + '-' + digest(data) + '.mp3');
      paths.add(name);
    }
  }
  assert.equal(paths.size, 12);
  assert.deepEqual(
    readdirSync(folder)
      .filter((n) => n.endsWith('.mp3'))
      .sort(),
    [...paths].sort(),
  );
});

// 只隔离浏览器的播放事件，文件字节、文字和音频解码另行验证。不会调用设备合成器或语音供应商。
class TestPlayer extends EventTarget {
  static instances: TestPlayer[] = [];
  volume = 1;
  playbackRate = 1;
  currentTime = 1;
  paused = false;
  accept!: () => void;
  refuse!: (reason: Error) => void;
  constructor(public src: string) {
    super();
    TestPlayer.instances.push(this);
  }
  play() {
    return new Promise<void>((resolve, reject) => {
      this.accept = resolve;
      this.refuse = reject;
    });
  }
  pause() {
    this.paused = true;
  }
}
function installPlayer(t: import('node:test').TestContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Audio');
  TestPlayer.instances = [];
  Object.defineProperty(globalThis, 'Audio', { configurable: true, value: TestPlayer });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Audio', original);
    else Reflect.deleteProperty(globalThis, 'Audio');
  });
}
test('旧指令迟到、帮助关闭和课程切换后，不能继续播放或改变下一段的状态', async (t) => {
  installPlayer(t);
  const state: (PlaybackKind | null)[] = [];
  const audio = new LessonAudio((playing, kind) => state.push(playing ? kind : null));
  const fail = () => assert.fail('已停止的步骤不能覆盖下一步提示');
  const first = audio.playInstruction(instructionFor('cover'), 0.4, fail);
  const current = TestPlayer.instances[0]!;
  assert.equal(current.src, INSTRUCTION_TRACKS.cover.audioUrl);
  assert.equal(current.volume, 0.4);
  assert.equal(state.at(-1), 'instruction');
  audio.stop();
  assert(current.paused && current.currentTime === 0);
  const next = audio.playInstruction(instructionFor('practice', 'match'), 0.25, fail);
  const second = TestPlayer.instances[1]!;
  current.dispatchEvent(new Event('ended'));
  current.dispatchEvent(new Event('error'));
  current.refuse(new Error('停止后到达'));
  await first;
  assert.equal(state.at(-1), 'instruction');
  assert(!second.paused);
  second.accept();
  await next;
  const privateLesson = audio.play('/samples/narration/example.mp3', 1, undefined, 0.85);
  const last = TestPlayer.instances[2]!;
  assert(second.paused);
  last.accept();
  await privateLesson;
  assert.equal(last.playbackRate, 0.85);
  assert.equal(state.at(-1), 'audio');
  second.dispatchEvent(new Event('error'));
  assert.equal(state.at(-1), 'audio');
  last.dispatchEvent(new Event('ended'));
  assert.equal(state.at(-1), null);
});
test('步骤拒播或播放后解码失败只提示一次，可以再次播放至自然结束', async (t) => {
  installPlayer(t);
  let errors = 0;
  const states: boolean[] = [];
  const audio = new LessonAudio((on) => states.push(on));
  const play = () =>
    audio.playInstruction(instructionFor('practice', 'cloze'), 0.7, () => {
      errors++;
    });
  const rejected = play();
  const first = TestPlayer.instances[0]!;
  first.refuse(new DOMException('无法播放', 'NotAllowedError'));
  await rejected;
  first.dispatchEvent(new Event('error'));
  assert.equal(errors, 1);
  assert.equal(states.at(-1), false);
  const later = play();
  const second = TestPlayer.instances[1]!;
  second.accept();
  await later;
  second.dispatchEvent(new Event('error'));
  second.dispatchEvent(new Event('ended'));
  assert.equal(errors, 2);
  assert.equal(states.at(-1), false);
  const resumed = play();
  const third = TestPlayer.instances[2]!;
  third.accept();
  await resumed;
  assert.equal(states.at(-1), true);
  third.dispatchEvent(new Event('ended'));
  assert.equal(states.at(-1), false);
  assert.equal(errors, 2);
});
