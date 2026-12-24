import assert from 'node:assert/strict';
import test from 'node:test';
import type { GradeBand, LessonData } from '@telltale/contracts';
import { buildSampleLesson, SAMPLE_CATALOG } from '../src/course/sampleCatalog';
import {
  choosePath,
  enrichLesson,
  groupEnding,
  pathOf,
  readingPrompt,
  writtenEnding,
} from '../src/classroom/storyPath';
import { adventure } from '../src/classroom/storyScenes';
import { stageScript } from '../src/classroom/stageScript';

const grades = ['1-2', '3-4', '5-6'] as const;
function verify(book: LessonData, grade: GradeBand) {
  const [min, max] =
    grade === '1-2' ? ([4, 6] as const) : grade === '3-4' ? ([6, 8] as const) : ([8, 12] as const);
  assert(book.sentences.length >= min && book.sentences.length <= max);
  assert.equal(book.words.length, 5);
  for (const w of book.words)
    assert.ok(
      book.sentences[w.sentenceIndex]!.en.toLowerCase().includes(w.word.toLowerCase()),
      book.title + ' ' + w.word,
    );
  assert.ok(
    book.sentences[book.cloze.sentenceIndex]!.en.toLowerCase().includes(
      book.words[book.cloze.wordIndex]!.word.toLowerCase(),
    ),
  );
  assert.strictEqual(enrichLesson(book), book);
  const prompts = book.sentences.filter((_, i) => readingPrompt(book, i));
  assert(prompts.length >= (grade === '1-2' ? 2 : grade === '3-4' ? 3 : 4));
  assert(!readingPrompt(book, -1) && !readingPrompt(book, book.sentences.length));
}
test('Sample paths retain media, original links, quiz words and graded reading stops', () => {
  for (const grade of grades) {
    for (const sample of SAMPLE_CATALOG) {
      const raw = buildSampleLesson(sample.id, grade),
        snapshot = structuredClone(raw);
      const a = enrichLesson(raw);
      const b = choosePath(a, 1, 1);
      for (const book of [a, b, choosePath(b, 0, 2)]) verify(book, grade);
      assert.notDeepEqual(a.sentences, b.sentences);
      for (const row of raw.sentences)
        if (row.audioUrl)
          assert(
            a.sentences.some(
              (s) =>
                s.en === row.en &&
                s.audioUrl === row.audioUrl &&
                s.illustration === row.illustration,
            ),
          );
      assert.deepEqual(raw, snapshot);
    }
  }
});
test('Three-line custom stories get distinct grade-appropriate scenes without overwriting original pages', () => {
  for (const grade of grades) {
    const raw = buildSampleLesson('family-dinner', grade);
    const input: LessonData = {
      ...raw,
      source: 'custom',
      sampleId: undefined,
      sentences: [
        raw.sentences[0]!,
        raw.sentences[1]!,
        {
          en: 'Dad sets the table. They share a story and smile.',
          zh: '爸爸摆好桌子。大家听着故事笑了。',
        },
      ],
      words: raw.words.map((w) => ({ ...w, sentenceIndex: Math.min(2, w.sentenceIndex) })),
    };
    const v = choosePath(input, 1, 2);
    verify(v, grade);
    assert(input.sentences.every((s) => v.sentences.includes(s)));
    assert(v.sentences[pathOf(v)!.pivot]?.en.includes('Jo'));
  }
});
test('Alternate red ball story carries a different clue, actor and ending into a single group page', () => {
  const a = enrichLesson(buildSampleLesson('red-ball', '3-4'));
  const b = choosePath(a, 1, 1);
  assert.match(b.sentences[0]!.en, /Pip/);
  assert.match(b.sentences[2]!.en, /tree/);
  assert.match(b.sentences[3]!.zh, /长椅后面/);
  assert.equal(b.sentences[3]!.illustration, '/playground/hat-bench.svg');
  assert.equal(choosePath(b, 0, 0).sentences[3]!.illustration, '/playground/hat.svg');
  assert.match(stageScript(b, 4, 0)[1]!.text.en, /behind the bench/);
  const [ending1, ending2] = adventure(b).endings;
  const c = groupEnding(groupEnding(b, ending1), ending2);
  assert.equal(c.sentences.length, b.sentences.length + 1);
  assert.equal(c.sentences.at(-1)?.en, ending2.en);
  assert.deepEqual(groupEnding(c), b);
  assert.equal(readingPrompt(c, b.sentences.length), '');
});
test('Actors change between rounds, a role always keeps the same speaker, large groups take turns', () => {
  const lesson = choosePath(buildSampleLesson('red-ball'), 0, 0);
  for (const size of [1, 2, 3, 4, 5, 6, 12, 20]) {
    const participants = new Set<string>();
    for (let r = 0; r < size; r++) {
      const lines = stageScript(lesson, size, r);
      assert.equal(lines[0]!.seat, lines[5]!.seat);
      for (const x of lines) participants.add(x.seat);
    }
    for (let i = 1; i <= size; i++) assert(participants.has(i + ' 号'));
    if (size === 1) assert(participants.has('老师'));
  }
});
test('Custom ending rejects identity clues and long or non-bilingual content', () => {
  const l = buildSampleLesson('red-ball');
  assert.equal(writtenEnding('We play again.', '我们又一起玩。', l).en, 'We play again.');
  for (const zh of [
    '１２３４５６７８９电话',
    'contact@mail.net',
    '我的住址在公园路九号',
    '我叫小明',
    '123456789',
    'Hello',
  ])
    assert.throws(() => writtenEnding('We play.', zh, l));
  assert.throws(() => writtenEnding('I can make a much better story with a friend.', '你好。', l));
});
