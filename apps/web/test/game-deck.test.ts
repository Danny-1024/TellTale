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
import { rolesFor } from '../src/classroom/rounds';

test('各年级推荐玩法合计覆盖 12 类，20、25、30 分钟的轮数和任务量各不相同', () => {
  const seen = new Set<string>();
  for (const grade of ['1-2', '3-4', '5-6'] as const) {
    for (const [minutes, rounds, count] of [
      [20, 3, 6],
      [25, 4, 9],
      [30, 5, 12],
    ] as const) {
      const plan = gamePlan(minutes, grade);
      assert.equal(plan.length, rounds);
      assert.equal(new Set(plan.map((r) => r.kind)).size, rounds);
      assert.equal(
        plan.reduce((sum, r) => sum + r.count, 0),
        count,
      );
      plan.forEach((r) => seen.add(titles[r.kind]));
    }
  }
  assert.equal(seen.size, 12);
  assert.deepEqual(seen, new Set(games.map((k) => titles[k])));
});

test('所有示例课能正常生成词图、翻牌、拼字、排序、动作、接龙和谜题，答案唯一', () => {
  for (const id of SAMPLE_IDS) {
    const lesson = buildSampleLesson(id, '3-4');
    const book: StoryBook = {
      title: lesson.titleEn,
      titleZh: lesson.title,
      lines: lesson.sentences,
      words: lesson.words.map((w) => ({
        en: w.word,
        zh: w.meaning,
        example: lesson.sentences[w.sentenceIndex]!.en,
        line: w.sentenceIndex,
      })),
      focus: lesson.words.slice(0, 3).map((w) => w.word),
    };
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
