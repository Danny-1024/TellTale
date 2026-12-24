import { pathOf } from '../classroom/storyPath';
import {
  GRADE_BAND_DIFFICULTY,
  PLAN_STEPS,
  PLAN_TIMES,
  hasContactInformation,
  type LessonData,
  type LessonPlanRequest,
  type LessonPlanResponse,
  templatePlan as makeTemplate,
} from '@telltale/contracts';
import { SAMPLE_CATALOG, sampleById, type SampleId } from './sampleCatalog';

export function templatePlan(input: LessonPlanRequest): LessonPlanResponse {
  return makeTemplate(input);
}

export function suggestStory(theme: string): SampleId | undefined {
  const key = theme.trim().toLowerCase();
  const byTitle = SAMPLE_CATALOG.find(
    (c) => key.includes(c.title) || key.includes(c.titleEn.toLowerCase()),
  );
  if (byTitle) return byTitle.id;
  const matches: [RegExp, SampleId][] = [
    [/龟|兔|跑步|坚持|race|hare|tortoise/, 'hare-tortoise'],
    [/狮|鼠|互助|帮助|勇敢|lion|mouse/, 'lion-mouse'],
    [/乌鸦|喝水|聪明|crow|pitcher/, 'crow-pitcher'],
    [/狐狸|葡萄|跳高|fox|grapes/, 'fox-grapes'],
    [/球|方位|线索|寻找|探秘|位置|ball/, 'red-ball'],
    [/雨|彩虹|天气|水坑|rain|weather/, 'after-rain'],
    [/周末|探望|奶奶|生日|蛋糕|weekend/, 'happy-weekend'],
    [/晚饭|食物|美食|厨|家人|家庭|餐|family|dinner|food/, 'family-dinner'],
    [/学校|朋友|同学|上学|校园|学习|school|friend/, 'school-day'],
    [/宠物|动物|小猫|小狗|pet|cat|dog/, 'small-pet'],
    [/公园|树|自然|早晨|户外|春|小鸟|park|tree|bird/, 'park-morning'],
  ];
  if (/星球|地球|月球|气球|火星/.test(key)) return undefined;
  return matches.find(([pattern]) => pattern.test(key))?.[1];
}

export function validPlan(plan: LessonPlanResponse) {
  const times = PLAN_TIMES[plan?.minutes];
  const text = (value: string, limit: number) =>
    typeof value === 'string' &&
    !!value.trim() &&
    value.length <= limit &&
    !hasContactInformation(value);
  return Boolean(
    times &&
    text(plan.theme, 40) &&
    ['1-2', '3-4', '5-6'].includes(plan.gradeBand) &&
    Number.isInteger(plan.groupSize) &&
    plan.groupSize >= 1 &&
    plan.groupSize <= 20 &&
    Array.isArray(plan.steps) &&
    plan.steps.length === PLAN_STEPS.length &&
    plan.steps.every(
      (step, i) =>
        step?.title === PLAN_STEPS[i] &&
        step.minutes === times[i] &&
        text(step.action, 200) &&
        text(step.prompt, 160) &&
        text(step.backup, 160),
    ),
  );
}

// Only confirmed teaching text and indices may cross the session boundary.
// Rebuild all media from bundled assets. A custom draft has a local fallback cover.
export const draftKey = 'telltale.lesson.plan.v1';
export function serializePlanOnly(plan: LessonPlanResponse) {
  if (!validPlan(plan)) throw new Error('Invalid plan');
  const { gradeBand, groupSize, minutes, source, theme, steps } = plan;
  return JSON.stringify({
    planOnly: true,
    plan: {
      gradeBand,
      groupSize,
      minutes,
      source,
      theme,
      steps: steps.map(({ title, minutes, action, prompt, backup }) => ({
        title,
        minutes,
        action,
        prompt,
        backup,
      })),
    },
  });
}
export function serializeDraft(plan: LessonPlanResponse, lesson: LessonData) {
  if (!validPlan(plan) || lesson.gradeBand !== plan.gradeBand)
    throw new Error('Invalid lesson plan');
  const { theme, gradeBand, groupSize, minutes, source, steps } = plan;
  const body = {
    pivot: pathOf(lesson)?.pivot,
    plan: {
      theme,
      gradeBand,
      groupSize,
      minutes,
      source,
      steps: steps.map(({ title, minutes, action, prompt, backup }) => ({
        title,
        minutes,
        action,
        prompt,
        backup,
      })),
    },
    id: sampleById(lesson.sampleId)?.id,
    title: lesson.title,
    titleEn: lesson.titleEn,
    lines: lesson.sentences.map(({ en, zh }) => ({ en, zh })),
    words: lesson.words.map(({ word, meaning, sentenceIndex }) => ({
      word,
      meaning,
      sentenceIndex,
    })),
  };
  const data = JSON.stringify(body);
  if (hasContactInformation(data)) throw new Error('Remove personal information');
  return data;
}

export function parseDraft(
  data: string,
  sample: (id: SampleId, band: LessonData['gradeBand']) => LessonData,
) {
  const { plan, id, title, titleEn, lines, words, pivot } = JSON.parse(data) as {
    plan: LessonPlanResponse;
    id?: string;
    pivot?: number;
    title: string;
    titleEn: string;
    lines: LessonData['sentences'];
    words: LessonData['words'];
  };
  const text = (s: string) => typeof s === 'string' && s.length <= 500 && !!s.trim();
  if (
    !validPlan(plan) ||
    !text(title) ||
    !text(titleEn) ||
    hasContactInformation(data) ||
    !Array.isArray(lines) ||
    lines.length < 3 ||
    lines.length > 24 ||
    !lines.every((l) => text(l.en) && text(l.zh)) ||
    !Array.isArray(words) ||
    words.length < 3 ||
    words.length > 12 ||
    !words.every(
      (w) =>
        text(w.word) &&
        text(w.meaning) &&
        Number.isInteger(w.sentenceIndex) &&
        lines[w.sentenceIndex],
    )
  )
    throw new Error('Invalid draft');
  const card = sampleById(id);
  const original = card ? sample(card.id, plan.gradeBand) : undefined;
  const options = words.slice(0, 3).map((w) => w.word);
  const first = words[0]!;
  const lesson: LessonData = {
    gradeBand: plan.gradeBand,
    difficulty: GRADE_BAND_DIFFICULTY[plan.gradeBand],
    title,
    titleEn,
    source: card ? 'sample' : 'custom',
    sampleId: card?.id,
    coverIllustration: original?.coverIllustration ?? '/valley.svg',
    sentences: lines.map(({ en, zh }, i) => {
      const base = original?.sentences[i];
      return {
        en,
        zh,
        illustration: base?.illustration ?? '/valley.svg',
        audioUrl: base?.en === en ? base.audioUrl : undefined,
      };
    }),
    words: words.map(({ word, meaning, sentenceIndex }, i) => {
      const base = original?.words[i];
      return {
        word,
        meaning,
        sentenceIndex,
        ...(base?.word === word
          ? { audioUrl: base.audioUrl, illustration: base.illustration }
          : {}),
      };
    }),
    choice: { prompt: first.meaning, options, correct: 0, wordIndex: 0, hint: first.meaning },
    match: { wordIndices: [1, 2], hint: '找一找对应的词义。' },
    cloze: {
      sentenceIndex: first.sentenceIndex,
      wordIndex: 0,
      sentence: lines[first.sentenceIndex]!.en.replace(first.word, '____'),
      options,
      correct: 0,
      hint: first.meaning,
    },
  };
  const target = original ? pathOf(original)?.pivot : pivot;
  if (typeof target !== 'number' || !Number.isInteger(target) || target < 0 || !lines[target])
    throw new Error('Missing story cue');
  const storyPath = { pivot: target, count: lesson.sentences.length, friend: 0, route: 0 };
  return { plan, lesson: { ...lesson, storyPath } };
}
export function lessonWarning(lesson: LessonData) {
  if (!lesson.title.trim() || !lesson.titleEn.trim()) return '请补全绘本的中英文标题。';

  if (lesson.sentences.some((s) => !s.zh.trim() || !s.en.trim()))
    return '请补全故事中的中英文句子。';
  const words = lesson.words.map((w) => w.word.trim().toLowerCase());
  if (words.includes('') || lesson.words.some((w) => !w.meaning.trim()))
    return '请补全词卡中的单词和释义。';
  return new Set(words).size !== words.length ? '请把重复的单词换成不同的词，方便孩子配对。' : '';
}
