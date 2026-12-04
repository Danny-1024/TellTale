import assert from 'node:assert/strict';
import test from 'node:test';
import type { CourseSnapshot } from '@telltale/contracts';
import { LessonAudio, speechRate } from '../src/course/media';
import { SAMPLE_CATALOG, SAMPLE_IDS, samplesByTheme } from '../src/course/sampleCatalog';
import { resolveAppPath } from '../src/entry/routes';
import {
  preparationMessage,
  learningInstruction,
  recordsLearningRest,
  adjacentSentence,
  appendStoryPrompt,
  courseEntry,
  nextLessonPreparation,
  REVIEW_TABS,
} from '../src/course/experience';

test('十本课程故事按主题提供且标识不重复', () => {
  assert.equal(SAMPLE_CATALOG.length, 10);
  assert.deepEqual(
    SAMPLE_CATALOG.map((item) => item.id),
    [...SAMPLE_IDS],
  );
  assert.equal(new Set(SAMPLE_CATALOG.map((item) => item.title)).size, 10);
  const grouped = samplesByTheme().flatMap((group) => group.items);
  assert.equal(grouped.length, 10);
  assert.deepEqual(
    samplesByTheme()
      .find((group) => group.theme === '经典故事')
      ?.items.map((item) => item.id),
    ['hare-tortoise', 'lion-mouse', 'crow-pitcher', 'fox-grapes'],
  );
});

test('未知路径回到首页', () => {
  assert.equal(resolveAppPath('/course'), '/course');
  assert.equal(resolveAppPath('/guide/'), '/guide');
  assert.equal(resolveAppPath('/shared#private'), '/shared');
  assert.equal(resolveAppPath('/missing'), '/');
});

test('首页入口识别内置课程和自编故事', () => {
  assert.deepEqual(courseEntry({ sample: 'school-day' }), {
    chosen: 'sample',
    sampleId: 'school-day',
  });
  assert.deepEqual(courseEntry({ sample: 'hare-tortoise' }), {
    chosen: 'sample',
    sampleId: 'hare-tortoise',
  });
  assert.deepEqual(courseEntry({ mode: 'custom' }), { chosen: 'custom', sampleId: null });
  assert.deepEqual(courseEntry({ sample: 'missing' }), { chosen: 'custom', sampleId: null });
});

test('故事提示不重复插入', () => {
  assert.equal(appendStoryPrompt('', '人物：'), '人物：');
  assert.equal(appendStoryPrompt('小明去公园', '地点：'), '小明去公园\n地点：');
  assert.equal(appendStoryPrompt('人物：小明', '人物：'), '人物：小明');
});

test('下一课只继承设置与建议并拒绝未完成课堂', () => {
  const session: CourseSnapshot = {
    id: 'previous-course',
    favoriteWordIds: ['old-word'],
    mistakes: [],
    mode: 'child',
    phase: 'finished',
    kind: 'class',
    settings: { showChinese: false, volume: 0.4, reduceMotion: true },
    lesson: {
      id: 'old-lesson',
      revision: 1,
      title: '旧故事',
      titleEn: 'Previous story',
      source: 'custom',
      difficulty: 'M',
      sentences: [],
      words: [],
      exercises: [],
    },
    job: null,
    summary: {
      reason: 'early',
      sentences: 0,
      words: 0,
      completed: 0,
      skipped: 0,
      attempts: [],
      suggestion: '先回顾故事，再自己选择。',
      finishedAt: null,
      wordResults: [],
    },
    expiresAt: Date.now() + 60_000,
  };
  const preparation = nextLessonPreparation(session);
  assert.deepEqual(preparation, {
    difficulty: 'M',
    settings: { showChinese: false, volume: 0.4, reduceMotion: true },
    suggestion: session.summary!.suggestion,
  });
  preparation.settings.volume = 0.1;
  assert.equal(session.settings.volume, 0.4);
  assert.throws(() => nextLessonPreparation({ ...session, phase: 'learning' }), /先结束本课/);
  assert.throws(() => nextLessonPreparation({ ...session, summary: null }), /读取练习结果/);
});

test('句子导航停在两端', () => {
  assert.equal(adjacentSentence(0, 5, -1), null);
  assert.equal(adjacentSentence(0, 5, 1), 1);
  assert.equal(adjacentSentence(4, 5, 1), null);
  assert.equal(adjacentSentence(2, 0, 1), null);
});

test('审核视图包含故事、词卡、练习和重点词', () => {
  assert.deepEqual(
    REVIEW_TABS.map(([id]) => id),
    ['story', 'words', 'exercises', 'focus'],
  );
});

test('朗读语速跟随难度，缺少语音时保留文字学习', async () => {
  assert.equal(speechRate('L'), 0.85);
  assert.equal(speechRate('M'), 1);
  assert.equal(speechRate('H'), 1.1);
  const audio = new LessonAudio(() => undefined);
  await assert.rejects(() => audio.speak('park', 1), /朗读语音/);
});
test('停止时取消私有音频，旧加载结果不能再创建播放器', async () => {
  const audio = new LessonAudio((playing) => assert(!playing));
  let deliver!: (blob: Blob) => void;
  const loading = audio.play(
    '/api/v1/course/audio/' + crypto.randomUUID(),
    1,
    () =>
      new Promise((resolve) => {
        deliver = resolve;
      }),
  );
  audio.stop();
  deliver(new Blob(['test']));
  await loading;
});

test('八个儿童页面都有独立指令，准备、预览和已结束状态不写入休息记录', () => {
  const pages = ['choose', 'cover', 'listen', 'practice', 'rest', 'summary', 'book', 'report'];
  assert.equal(new Set(pages.map((page) => learningInstruction(page))).size, 8);
  assert.match(learningInstruction('practice', 'match'), /英文.*中文/);
  assert.match(learningInstruction('practice', 'cloze'), /空格/);
  assert.match(learningInstruction('practice', 'match', true), /下一题/);
  for (const page of pages) {
    assert.equal(
      recordsLearningRest(page, 'learning'),
      ['cover', 'listen', 'practice'].includes(page),
    );
    for (const phase of ['prepare', 'finished'] as const)
      assert.equal(recordsLearningRest(page, phase), false);
  }
});

test('隔离设备语音引擎核对固定中文指令和音量，停止后迟到的事件不影响下一段', async () => {
  const utterances: SpeechSynthesisUtterance[] = [];
  const states: boolean[] = [];
  // 只替代宿主语音接口，不把此用例当作设备音质或读屏验收。
  const saved = Object.getOwnPropertyDescriptors(globalThis);
  Object.defineProperty(globalThis, 'speechSynthesis', {
    configurable: true,
    value: { speak: (item: SpeechSynthesisUtterance) => utterances.push(item), cancel() {} },
  });
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
    configurable: true,
    value: class {
      constructor(public text: string) {}
    },
  });
  try {
    const audio = new LessonAudio((playing) => states.push(playing));
    const first = audio.speak(learningInstruction('choose'), 0.9, 'zh-CN', 0.2);
    const second = audio.speak('park', 1);
    assert.equal(utterances[0]?.lang, 'zh-CN');
    assert.equal(utterances[0]?.volume, 0.2);
    assert.equal(utterances[1]?.lang, 'en-US');
    utterances[0]!.onend?.call(utterances[0]!, {} as SpeechSynthesisEvent);
    await first;
    assert.equal(states.at(-1), true);
    utterances[1]!.onend?.call(utterances[1]!, {} as SpeechSynthesisEvent);
    await second;
    assert.equal(states.at(-1), false);
  } finally {
    for (const key of ['speechSynthesis', 'SpeechSynthesisUtterance'] as const) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]!);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
test('故事准备失败用日常中文说明原因，隐藏未知的原始返回', () => {
  assert.match(preparationMessage('SAFETY_UNAVAILABLE'), /无法完成文字安全检查/);
  assert.match(preparationMessage('SAFETY_INPUT_REJECTED'), /虚构情节/);
  assert.match(preparationMessage('CONTENT_CONSTRAINT_UNSATISFIED'), /复习词/);
  assert.match(preparationMessage('GENERATION_DEADLINE'), /时间/);
  for (const example of [
    'example-input',
    'CONTENT_INVALID: example-input',
    'SAFETY_REJECTED: example-input',
  ])
    assert(!preparationMessage(example).includes('example-input'));
});
