import assert from 'node:assert/strict';
import test from 'node:test';
import type { GradeBand, LessonPlanRequest } from '@telltale/contracts';
import { enrichLesson, choosePath, pathOf } from '../src/classroom/storyPath';
import { buildSampleLesson, SAMPLE_CATALOG, type SampleId } from '../src/course/sampleCatalog';
import {
  templatePlan,
  lessonWarning,
  validPlan,
  suggestStory,
  serializeDraft,
  parseDraft,
} from '../src/course/planning';
import { gamePlan } from '../src/classroom/gameDeck';

const sample = (id: SampleId, band: GradeBand) => enrichLesson(buildSampleLesson(id, band));
const input: LessonPlanRequest = {
  gradeBand: '3-4',
  theme: '找小红球',
  minutes: 25,
  groupSize: 5,
  useAI: false,
};

test('每档课时的教学手卡与实际轮数一致，小班、单人和分组引导分别适用', () => {
  for (const minutes of [20, 25, 30] as const) {
    for (const gradeBand of ['1-2', '3-4', '5-6'] as const) {
      for (const groupSize of [1, 2, 3, 4, 5, 6, 20]) {
        const plan = templatePlan({ ...input, minutes, gradeBand, groupSize });
        assert(validPlan(plan));
        assert.equal(
          plan.steps.slice(0, 6).reduce((n, s) => n + s.minutes, 0),
          minutes,
        );
        assert.match(
          plan.steps[0]!.action,
          groupSize < 3 ? /老师和孩子/ : groupSize > 5 ? /分小组/ : /每轮换/,
        );
        const games = gamePlan(minutes, gradeBand);
        assert.equal(games.length, 3);
        assert.match(plan.steps[4]!.action, /三题/);
        assert.equal(plan.steps.length, 7);
        assert.equal(plan.steps[6]!.minutes, 1);
      }
    }
  }
});
test('故事标题和中英文主题匹配书架，陌生主题留给小组共创', () => {
  for (const item of SAMPLE_CATALOG) {
    assert.equal(suggestStory(item.title), item.id);
    assert.equal(suggestStory(item.titleEn), item.id);
  }
  assert.equal(suggestStory('雨天的彩虹'), 'after-rain');
  assert.equal(suggestStory('My Pet'), 'small-pet');
  assert.equal(suggestStory('从未见过的星球'), undefined);
  assert.equal(suggestStory('会发光的纸船'), undefined);
});
test('草稿覆盖书架所有年级，保留教师改写和分支，排除图片与录音', () => {
  for (const gradeBand of ['1-2', '3-4', '5-6'] as const) {
    const plan = templatePlan({ ...input, gradeBand });
    plan.steps[1]!.action = '请大家补充开头。';
    for (const item of SAMPLE_CATALOG) {
      const lesson = sample(item.id, gradeBand);
      lesson.sentences[0] = {
        ...lesson.sentences[0]!,
        audioUrl: 'blob:private-recording',
        illustration: 'data:image/png;base64,private',
        en: 'A tiny tree.',
      };
      lesson.coverIllustration = 'blob:private-photo';
      const json = serializeDraft(plan, lesson);
      assert.doesNotMatch(json, /private|blob:|data:image|audioUrl|illustration|\.svg/i);
      const restored = parseDraft(json, sample);
      assert.deepEqual(restored.plan, plan);
      assert.equal(restored.lesson.sentences[0]!.en, 'A tiny tree.');
      assert.equal(restored.lesson.sentences[0]!.audioUrl, undefined);
      assert.equal(enrichLesson(restored.lesson).sentences.length, lesson.sentences.length);
      assert.equal(pathOf(restored.lesson)?.pivot, pathOf(lesson)?.pivot);
      assert.equal(pathOf(choosePath(restored.lesson, 1, 1))?.route, 1);
    }
  }
});
test('原创故事复用已确认的文本，恢复时不下载外部资源', () => {
  const plan = templatePlan(input);
  const lesson = sample('small-pet', input.gradeBand);
  lesson.sampleId = undefined;
  lesson.source = 'custom';
  const restored = parseDraft(serializeDraft(plan, lesson), sample);
  assert.equal(restored.lesson.source, 'custom');
  assert.equal(restored.lesson.coverIllustration, '/valley.svg');
  assert.deepEqual(
    restored.lesson.sentences.map((l) => l.en),
    lesson.sentences.map((l) => l.en),
  );
  assert.equal(pathOf(restored.lesson)?.pivot, pathOf(lesson)?.pivot);
});
test('无效时间、篡改的文字草稿和联系方式不会被采用', () => {
  const plan = templatePlan(input),
    lesson = sample('red-ball', input.gradeBand);
  const json = serializeDraft(plan, lesson);
  assert.throws(() => parseDraft(json.replace('"minutes":25', '"minutes":26'), sample));
  assert.throws(() => parseDraft(json.replace('"sentenceIndex":0', '"sentenceIndex":99'), sample));
  plan.steps[0]!.prompt = 'test@example.com';
  assert.equal(validPlan(plan), false);
  assert.throws(() => serializeDraft(plan, lesson));
});

test('恢复分镜、词卡图和未修改的朗读只采用本地书架素材，不信任草稿中的文件路径', () => {
  const plan = templatePlan(input);
  for (const item of SAMPLE_CATALOG) {
    const lesson = sample(item.id, input.gradeBand);
    const raw = JSON.parse(serializeDraft(plan, lesson));
    raw.lines[0].illustration = 'https://invalid.example/photo.jpg';
    raw.words[0].audioUrl = 'blob:private-clip';
    const restored = parseDraft(JSON.stringify(raw), sample).lesson;
    assert.deepEqual(
      restored.sentences.map((s) => [s.illustration, s.audioUrl]),
      lesson.sentences.map((s) => [s.illustration, s.audioUrl]),
    );
    assert.deepEqual(
      restored.words.map((w) => [w.illustration, w.audioUrl]),
      lesson.words.map((w) => [w.illustration, w.audioUrl]),
    );
    if (item.id === 'red-ball') {
      assert.equal(restored.sentences[1]!.illustration, '/playground/roll.svg');
      assert.equal(restored.words[2]!.illustration, '/playground/bench.svg');
    }
    raw.lines[0].en = 'We can play outside.';
    raw.words[0].word = 'outside';
    const edited = parseDraft(JSON.stringify(raw), sample).lesson;
    assert.equal(edited.sentences[0]!.audioUrl, undefined);
    assert.equal(edited.words[0]!.audioUrl, undefined);
    assert.equal(edited.words[0]!.illustration, undefined);
  }
});
test('all grade variants can launch, but incomplete edits and ambiguous pairs cannot', () => {
  for (const item of SAMPLE_CATALOG)
    for (const grade of ['1-2', '3-4', '5-6'] as const) {
      const book = enrichLesson(buildSampleLesson(item.id, grade));
      assert.equal(lessonWarning(book), '', item.id);
      const words = book.words.map((w, i) =>
        i === 1 ? { ...w, word: ' ' + book.words[0]!.word.toUpperCase() } : w,
      );
      assert.match(lessonWarning({ ...book, words }), /重复/);
      assert.match(
        lessonWarning({ ...book, sentences: book.sentences.map((s) => ({ ...s, zh: ' ' })) }),
        /句子/,
      );
    }
});
