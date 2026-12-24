import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleBook, type StoryBook } from '@telltale/contracts';
import { buildSampleLesson, SAMPLE_IDS } from '../src/course/sampleCatalog';
import {
  games,
  type Puzzle,
  gamePlan,
  gameWords,
  helpFor,
  makeGame,
  titles,
} from '../src/classroom/gameDeck';
import { enrichLesson } from '../src/classroom/storyPath';
import { rolesFor, splitSentence } from '../src/classroom/rounds';

test('所有时长只安排三道正式题，另有十二种自由加练', () => {
  for (const grade of ['1-2', '3-4', '5-6'] as const) {
    for (const minutes of [20, 25, 30] as const) {
      assert.deepEqual(gamePlan(minutes, grade), [
        { kind: 'listen', count: 1 },
        { kind: 'pair', count: 3 },
        { kind: 'gap', count: 1 },
      ]);
    }
  }
  assert.equal(new Set(games.map((g) => titles[g])).size, 12);
});

function quizBook(lesson: ReturnType<typeof buildSampleLesson>): StoryBook {
  return {
    title: lesson.titleEn,
    titleZh: lesson.title,
    lines: lesson.sentences,
    words: lesson.words.map((w) => ({
      en: w.word,
      zh: w.meaning,
      line: w.sentenceIndex,
      example: lesson.sentences[w.sentenceIndex]!.en,
    })),
    focus: lesson.words.slice(0, 3).map((w) => w.word),
  };
}
test('经典和示范课三题合起来能复习本课五词，填空可复原当前正文，配对次序不泄题', () => {
  for (const id of SAMPLE_IDS)
    for (const grade of ['1-2', '3-4', '5-6'] as const) {
      const lesson = enrichLesson(buildSampleLesson(id, grade));
      const book = quizBook(lesson);
      const [q1, q2, q3] = gamePlan(25, grade).map((item, i) =>
        makeGame(book, lesson, item, grade, i)!,
      );
      assert(q1 && q2 && q3);
      assert.ok(q1.choices.every((w) => w.image));
      assert.equal(q2.pairs.length, 3);
      assert.notDeepEqual(q2.pairs, q2.meanings);
      assert.equal(new Set([q1.word.en, ...q2.pairs.map((w) => w.en), q3.word.en]).size, 5, id);
      const gap = q3.word;
      assert(gap.blank.includes('____'));
      assert(
        book.lines.some(
          (l) => l.en.toLowerCase() === gap.blank.replace('____', gap.en).toLowerCase(),
        ),
      );
    }
});

test('陌生绘本与大幅编辑后使用实际句子，不将旧图、旧音、近似词冒作答案', () => {
  const lesson = buildSampleLesson('lion-mouse');
  lesson.words[0]!.word = 'moss';
  const book = quizBook(lesson);
  const edited = gameWords(book, lesson)[0]!;
  assert.equal(edited.image, undefined);
  assert.equal(edited.audio, undefined);
  const altered = {
    ...book,
    lines: [{ en: 'Ice cream melts next to kittens.', zh: '小猫旁边的冰淇淋融化了。' }],
    words: book.words.map((w, i) => ({ ...w, en: ['ice cream', 'kit', 'it', 'am', 'ext'][i]! })),
  };
  const cards = gameWords(altered);
  const phrase = 'Ice  Cream! Ice cream’s here.';
  const parts = splitSentence(phrase, altered.words);
  assert.equal(parts.map((p) => p.text).join(''), phrase);
  assert.deepEqual(
    parts.filter((p) => p.card).map((p) => p.card?.en),
    ['ice cream'],
  );
  assert.ok(cards.every((c) => !c.image && !c.audio));
  assert.equal(cards[0]!.blank, '____ melts next to kittens.');
  assert(cards.slice(1).every((c) => !c.inStory));
  const words = altered.words.slice(1);
  const fallback = makeGame({ ...altered, words }, undefined, { kind: 'gap', count: 1 }, '3-4', 2)!;
  assert.equal(fallback.word.blank.replace('____', fallback.word.en), altered.lines[0]!.en);
  assert.equal(fallback.word.en, 'kittens');
});

test('所有示例课能正常生成词图、翻牌、拼字、排序、动作、接龙和谜题，答案唯一', () => {
  for (const id of SAMPLE_IDS) {
    const lesson = buildSampleLesson(id, '3-4');
    const book = quizBook(lesson);
    const snapshot = JSON.stringify(book);
    for (let turn = 0; turn < book.words.length; turn++) {
      const p = makeGame(book, lesson, { kind: 'memory', count: 3 }, '3-4', turn);
      assert(p, id);
      assert.equal(p.choices.length, 3);
      assert.equal(p.choices.filter((w) => w === p.word).length, 1);
      assert.equal(new Set(p.choices.map((w) => w.zh)).size, 3);
      assert(p.word.image?.startsWith('/'), id);
      assert.equal(p.deck.length, 6);
      for (let i = 0; i < p.pairs.length; i++) {
        const cards: Puzzle['deck'] = p.deck.filter((t) => t.pair === i);
        assert.equal(cards.length, 2);
        assert.equal(cards.find((t) => t.lang === 'zh')!.text, p.pairs[i]!.zh);
        assert.equal(cards.find((t) => t.lang === 'en')!.text, p.pairs[i]!.en);
      }
      assert.deepEqual([...p.letters].sort(), [...p.word.en.toLowerCase()].sort());
      assert.equal(p.tokens.join(' '), p.original.replace(/\s+/g, ' '));
      assert.equal(p.truth, p.assertion === p.word.zh);
      assert(p.command.includes(p.word.en));
      assert(p.action.includes(p.word.en));
      assert.deepEqual(p.frames.map((f) => f.position).sort(), [0, 1, 2]);
      assert.notDeepEqual(
        p.frames.map((f) => f.position),
        [0, 1, 2],
      );
      for (const kind of games) assert(helpFor(kind, p).length > 0);
    }
    assert.equal(JSON.stringify(book), snapshot);
  }
});

test('每组都能轮流领讲，1–20 名参与者均有确定分工', () => {
  for (let n = 1; n <= 20; n++) {
    const led = new Set<number>();
    for (let turn = 0; turn < n * 2; turn++) {
      const roles = rolesFor(n, turn);
      const groupCount = Math.ceil(n / 5);
      assert.equal(new Set(roles).size, n);
      assert.equal(roles.filter((r) => r.endsWith('主讲')).length, groupCount);
      const label = n <= 5 ? '主讲' : '第' + ((turn % groupCount) + 1) + '组·主讲';
      const who = roles.indexOf(label);
      assert(who >= 0);
      led.add(who);
    }
    assert.equal(led.size, n);
  }
});

test('编辑句子和词义后仍能挖空；词卡重复、同义或为空时不会产生歧义', () => {
  const book = sampleBook('bird');
  const target = book.words[0]!;
  const original = target.line;
  target.line = (original + 1) % book.lines.length;
  book.words.push({ ...target }, { ...target, en: 'synonym' });
  const words = gameWords(book);
  assert.equal(words.filter((w) => w.en === target.en).length, 1);
  assert.equal(words[0]!.example, book.lines[original]!.en);
  assert(words[0]!.blank.includes('____'));
  const p = makeGame(book, undefined, { kind: 'pair', count: 3 }, '5-6', 0)!;
  assert.equal(new Set(p.choices.map((w) => w.zh)).size, p.choices.length);
  assert.equal(
    makeGame({ ...book, words: [] }, undefined, { kind: 'pair', count: 2 }, '1-2', 0),
    null,
  );
});
