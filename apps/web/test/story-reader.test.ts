import assert from 'node:assert/strict';
import test from 'node:test';
import { sampleBook } from '@telltale/contracts';
import { splitSentence, rolesFor, rounds } from '../src/pages/teach/reader/rounds';
import { createNarrator, trustedClip } from '../src/pages/teach/reader/narration';

test('传入的本课音频优先，慢放沿用同一地址，翻页停止并清理播放对象', () => {
  const players: Player[] = [];
  const url = 'blob:https://example.org/test';
  class Player {
    paused = false;
    playbackRate = 1;
    onended: (() => void) | null = null;
    constructor(public src: string) {
      players.push(this);
    }
    pause() {
      this.paused = true;
    }
    play() {
      return Promise.resolve();
    }
    removeAttribute(key: string) {
      if (key === 'src') this.src = '';
    }
    load() {}
  }
  const device = { setTimeout, clearTimeout, location: { origin: 'https://example.org' } };
  Object.assign(globalThis, { window: device, Audio: Player });
  try {
    const narrator = createNarrator();
    const results: boolean[] = [];
    narrator.play('Sing', url, false, (ok) => results.push(ok));
    const first = players[0]!;
    assert.equal(first.src, url);
    const late = first.onended!;
    narrator.play('Sing', url, true, (ok) => results.push(ok));
    assert.equal(first.paused, true);
    assert.equal(first.src, '');
    const second = players[1]!;
    assert.equal(second.src, url);
    assert.equal(second.playbackRate, 0.72);
    late();
    assert.equal(results.length, 0);
    narrator.stop();
    assert.equal(second.paused, true);
    assert.equal(second.onended, null);
    narrator.play('Sing', 'https://outside.invalid/sample', false, (ok) => results.push(ok));
    assert.deepEqual(results, [false]);
    assert.equal(players.length, 2);
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'Audio');
  }
});

test('同一页保留原句的空格、大小写和标点，只关联完整词', () => {
  const sentence = "Bird, bird's, green-bird, BIRD!";
  const parts = splitSentence(sentence, sampleBook('bird').words);
  assert.equal(parts.map((p) => p.text).join(''), sentence);
  assert.deepEqual(
    parts.filter((p) => p.card).map((p) => p.text),
    ['Bird', 'BIRD'],
  );
});

test('生活和看图两条路线，五词均可点读，换重点后每题答案唯一且填空还原原句', () => {
  for (const key of ['cake', 'bird'] as const) {
    const book = sampleBook(key);
    const found = new Set(
      book.lines.flatMap((line) =>
        splitSentence(line.en, book.words).flatMap((p) => (p.card ? [p.card.en] : [])),
      ),
    );
    assert.deepEqual(found, new Set(book.words.map((w) => w.en)));
    for (const card of book.words) {
      const other = book.words.filter((w) => w !== card);
      for (const n of [2, 3]) {
        const focus = [...other.slice(0, n - 1).map((w) => w.en), card.en];
        const game = rounds({ ...book, focus });
        assert.equal(game.first.en, focus[0]);
        assert.equal(game.last.en, card.en);
        assert.equal(game.blank.split('____').length, 2);
        assert.equal(game.blank.replace('____', game.original), book.lines[card.line]?.en);
        assert.equal(game.pairs.length, n);
        assert.equal(new Set(game.meanings).size, n);
        assert.deepEqual(new Set(game.meanings), new Set(game.pairs.map((w) => w.zh)));
        for (const [options, correct] of [
          [game.endings, game.last.en],
          [game.options, game.first.en],
        ] as const) {
          assert.equal(new Set(options).size, 3);
          assert.equal(options.filter((w) => w === correct).length, 1);
        }
      }
    }
  }
});

test('三至五人每一道题都有角色，主讲按座位轮换，第四位带领表演', () => {
  for (const n of [3, 4, 5]) {
    for (let i = 0; i < 4; i++) {
      const roles = rolesFor(n, i);
      assert.equal(roles.length, n);
      assert.ok(roles.every(Boolean));
      assert.equal(new Set(roles).size, n);
      assert.equal(roles.indexOf('主讲'), i % n);
    }
  }
});

test('拒绝远端音频、外站临时地址和带参数的音频', () => {
  const origin = 'https://example.org';
  for (const src of [
    'https://example.org/some.mp3',
    '//external.invalid/1.mp3',
    '/samples/narration/1.mp3?cid=4',
    'blob:https://example.org.evil.com/test',
    'blob:null/file',
  ]) {
    assert.equal(trustedClip(src, origin), false);
  }
  assert.equal(trustedClip('/samples/narration/1.mp3', origin), true);
  assert.equal(trustedClip('blob:https://example.org/file', origin), true);
});

test('模拟设备只用本地英文语音，取消后的迟到回调不能继续翻页', () => {
  const voices = [
    { localService: false, lang: 'en-US' },
    { localService: true, lang: 'zh-CN' },
  ];
  const spoken: { voice: unknown; rate: number; onend: () => void }[] = [];
  let cancelled = 0;
  const device = {
    setTimeout,
    clearTimeout,
    speechSynthesis: {
      getVoices: () => voices,
      speak: (item: (typeof spoken)[number]) => spoken.push(item),
      cancel: () => cancelled++,
    },
  };
  Object.assign(globalThis, { window: device, SpeechSynthesisUtterance: class {} });
  try {
    const narrator = createNarrator();
    const results: boolean[] = [];
    function play(slow: boolean) {
      narrator.play('A bird sings.', undefined, slow, (ok) => results.push(ok));
    }
    play(false);
    assert.deepEqual(results, [false]);
    assert.equal(spoken.length, 0);
    const local = { localService: true, lang: 'en-GB' };
    voices.push(local);
    play(true);
    const late = spoken[0]!.onend;
    assert.equal(spoken[0]!.voice, local);
    assert.equal(spoken[0]!.rate, 0.72);
    play(false);
    assert.equal(cancelled, 1);
    assert.equal(spoken[1]!.rate, 1);
    late();
    assert.deepEqual(results, [false]);
    spoken[1]!.onend();
    assert.deepEqual(results, [false, true]);
    play(false);
    const stale = spoken[2]!.onend;
    narrator.stop();
    stale();
    assert.deepEqual(results, [false, true]);
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'SpeechSynthesisUtterance');
  }
});
