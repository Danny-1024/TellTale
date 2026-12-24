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
import { adventure, lessonObjective, readingFocus } from '../src/classroom/storyScenes';
import { stageScript } from '../src/classroom/stageScript';

const grades = ['1-2', '3-4', '5-6'] as const;
function verify(book: LessonData, grade: GradeBand) {
  const [min, max] =
    grade === '1-2' ? ([5, 6] as const) : grade === '3-4' ? ([7, 8] as const) : ([9, 12] as const);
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
      if (sample.id === 'red-ball') assert.notDeepEqual(a.sentences, b.sentences);
      else {
        assert.deepEqual(a.sentences, b.sentences);
        assert.notDeepEqual(stageScript(a, 4, 0), stageScript(b, 4, 0));
      }
      for (const s of b.sentences)
        assert(s.en.split(/\s+/).length <= { '1-2': 8, '3-4': 12, '5-6': 16 }[grade], s.en);
      assert.equal(b.sentences.at(-1)?.en, raw.sentences.at(-1)?.en);
      for (const t of [a, b])
        for (const row of stageScript(t, 4, 0))
          assert(
            row.text.en.split(/\s+/).length <= { '1-2': 8, '3-4': 12, '5-6': 16 }[grade],
            row.text.en,
          );
      assert(lessonObjective(b).length > 10);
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
    assert.equal(v.sentences[pathOf(v)!.pivot], input.sentences[1]);
    assert.doesNotMatch(JSON.stringify(v.sentences), /Mia|Pip|Jo|红球/);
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
test('Four fables keep their narrated finale, distinct roles and discussion grounded in the plot', () => {
  for (const [id, role, topic] of [
    ['hare-tortoise', '乌龟', '野兔'],
    ['lion-mouse', '老鼠', '狮子'],
    ['crow-pitcher', '乌鸦', '水'],
    ['fox-grapes', '狐狸', '葡萄'],
  ] as const) {
    for (const grade of grades) {
      const lesson = choosePath(buildSampleLesson(id, grade), 1, 2);
      const script = stageScript(lesson, 4, 0);
      assert.ok(script.some((x) => x.name === role));
      assert.equal(script.at(-1)?.text.en, lesson.sentences.at(-1)?.en);
      assert.ok(lesson.sentences.some((_, i) => readingPrompt(lesson, i).includes(topic)));
      assert.doesNotMatch(JSON.stringify([script, lesson.sentences]), /Mia|Pip|Jo:|小红球|米娅/);
      const alt = groupEnding(lesson, adventure(lesson).endings[0]);
      assert.equal(alt.sentences.at(-2)?.en, lesson.sentences.at(-1)?.en);
      assert.match(alt.sentences.at(-1)!.zh, /^我们续写/);
    }
  }
});
test('Fresh stories retain all author lines, use actual words, ignore stale sample ids, and rotate speakers', () => {
  const base = buildSampleLesson('red-ball');
  for (const [language, topic] of [
    ['river', '河流'],
    ['robot', '机器人'],
    ['volcano', '火山'],
  ] as const) {
    for (const grade of grades) {
      const n = { '1-2': 5, '3-4': 8, '5-6': 12 }[grade];
      const sentences = Array.from({ length: n }, (_, i) => ({
        en: 'My ' + language + ' has a new color ' + i + '.',
        zh: '我的' + topic + '有了新颜色' + i + '。',
      }));
      sentences[n - 1] = { en: 'I draw a map.', zh: '我画了一张地图。' };
      const story: LessonData = {
        ...base,
        gradeBand: grade,
        title: topic,
        titleEn: language,
        source: 'custom',
        sentences,
        words: [
          { word: 'he', meaning: '他', sentenceIndex: 0 },
          { word: language, meaning: topic, sentenceIndex: 0 },
          { word: 'color', meaning: '颜色', sentenceIndex: 1 },
          { word: 'draw', meaning: '画', sentenceIndex: n - 1 },
          { word: 'map', meaning: '地图', sentenceIndex: n - 1 },
        ],
      };
      const lesson = choosePath(story, 0, 1);
      assert.deepEqual(lesson.sentences, sentences);
      assert.equal(readingFocus(lesson, 0)?.word, language);
      assert.ok(readingPrompt(lesson, 0).includes(language));
      assert.ok(lessonObjective(lesson).includes(topic));
      assert.ok(stageScript(lesson, 3, 0).some((entry) => entry.text.en.includes(language)));
      assert.ok(adventure(lesson).endings[0].en.includes(language));
      assert.doesNotMatch(
        JSON.stringify([adventure(lesson), stageScript(lesson, 4, 1)]),
        /Mia|Pip|小红球|ball|bench/,
      );
      assert.equal(stageScript(lesson, 4, 0).at(-1)?.text.en, 'I draw a map.');
    }
  }
});
test('A new dialogue uses the speakers named in the manuscript and keeps their seats', () => {
  const source = buildSampleLesson('school-day', '1-2');
  const lesson = enrichLesson({
    ...source,
    source: 'custom',
    sampleId: undefined,
    sentences: [
      { en: 'Luna: Look!', zh: '露娜：“看！”' },
      { en: 'The kite is stuck.', zh: '风筝卡住了。' },
      { en: 'Bear says, “I can help!”', zh: '小熊说：“我来帮忙！”' },
      { en: 'The kite flies away.', zh: '风筝飞走了。' },
      { en: 'Luna: Thank you!', zh: '露娜：“谢谢你！”' },
    ],
    words: [
      { word: 'kite', meaning: '风筝', sentenceIndex: 1 },
      { word: 'stuck', meaning: '卡住', sentenceIndex: 1 },
      { word: 'help', meaning: '帮忙', sentenceIndex: 2 },
    ],
  });
  const script = stageScript(lesson, 4, 0);
  assert.equal(script[0]?.name, '露娜');
  assert.ok(script.some((l) => l.name === '小熊'));
  assert.equal(script[0]?.seat, script.at(-1)?.seat);
  assert.equal(script.at(-1)?.text.en, 'Luna: Thank you!');
});
