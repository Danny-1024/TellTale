import type { CourseSnapshot, CourseSummary, StoryLesson } from '@telltale/contracts';
import type {
  FamilySuggestion,
  LearningRecordInput,
  LearningRecord,
  WordEvidence,
} from '@telltale/contracts/family';
import { digest } from './security';

type CourseSettings = CourseSnapshot['settings'];
export interface FamilyCourse {
  familyId: string;
  adultId: string;
  sessionHash: string;
  childId: string;
  reviewWords: { word: string; meaning: string }[];
  suggestion?: string;
  voiceInput: boolean;
  englishStart?: 'new' | 'words' | 'sentences';
  gradeBand: NonNullable<CourseSettings['gradeBand']>;
  adopted?: { difficulty: StoryLesson['difficulty']; settings?: CourseSettings };
}
export interface ApprovedEvidence {
  lesson: StoryLesson;
  settings?: CourseSettings;
  events: { kind: string; targetId: string; at?: string }[];
  storyHash: string;
  questionHashes: Record<string, string[]>;
}
const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
export const meaningKey = (word: string, meaning: string) =>
  normalize(word) + '|' + normalize(meaning);

// 词义、故事正文和练习内容分别比较，刷新 UUID 或调换选项顺序不会变成一道新题。
export async function learningEvidence(
  courseId: string,
  childId: string,
  startedAt: number,
  lesson: StoryLesson,
  summary: CourseSummary,
  events: ApprovedEvidence['events'],
  settings?: CourseSettings,
) {
  const start = new Date(startedAt).toISOString();
  const finish = summary.finishedAt!;
  const record: LearningRecordInput = {
    operationId: courseId,
    courseId,
    childId,
    contentVersionId: lesson.id,
    startedAt: start,
    finishedAt: finish,
    status: summary.reason === 'completed' ? 'completed' : 'ended_early',
    attempts: summary.attempts.map((a) => ({
      exerciseId: a.exerciseId,
      targetId: a.targetId,
      result: a.result,
      evidence: a.evidence,
      createdAt: a.createdAt,
      support: a.support ?? [],
    })),
    wordEvidence: [],
  };
  const approved: ApprovedEvidence = {
    lesson,
    ...(settings ? { settings } : {}),
    events,
    storyHash: await digest(normalize(lesson.sentences.map((s) => s.en).join(' '))),
    questionHashes: {},
  };
  for (const item of summary.wordResults) {
    if (!item.sentenceViewed && !item.cardViewed && !item.attempts.length) continue;
    const wordKey = meaningKey(item.word, item.meaning);
    const word = lesson.words.find((w) => w.id === item.wordId)!;
    const times = events
      .filter(
        (e) =>
          (e.kind === 'sentence' && e.targetId === word.sentenceId) ||
          (e.kind === 'word' && e.targetId === item.wordId),
      )
      .map((e) => e.at ?? start);
    times.push(...item.attempts.map((a) => a.createdAt));
    times.sort();
    const independent = item.attempts.filter(
      (a) => a.result === 'correct' && a.evidence === 'independent',
    );
    const evidence: WordEvidence = {
      wordKey,
      word: item.word,
      status: item.status,
      firstSeenAt: times[0] ?? start,
      lastSeenAt: times.at(-1) ?? finish,
      independentCount: independent.length,
      supportedCount: item.attempts.filter(
        (a) => a.result === 'correct' && ['retry', 'supported'].includes(a.evidence),
      ).length,
    };
    record.wordEvidence.push(evidence);
    approved.questionHashes[wordKey] = await Promise.all(
      independent.map((a) => {
        const question = lesson.exercises.find((e) => e.id === a.exerciseId)!;
        const choices = [...question.options, ...question.left, ...question.right]
          .map((c) => normalize(c.text))
          .sort();
        return digest(
          JSON.stringify([
            question.type,
            normalize(question.prompt),
            normalize(question.sentence ?? ''),
            choices,
          ]),
        );
      }),
    );
  }
  return { record, approved };
}

// 已保存版本也能按词语展开试题。配对以左项的独立目标关联，不能把所有答案归到每个单词。
export function attachQuestions(record: LearningRecord, lesson: StoryLesson) {
  const targets = new Map<
    string,
    { key: string; type: StoryLesson['exercises'][number]['type']; prompt: string }
  >();
  for (const exercise of lesson.exercises) {
    for (const [index, id] of exercise.targetWordIds.entries()) {
      const word = lesson.words.find((item) => item.id === id);
      const target = exercise.type === 'match' ? exercise.left[index]?.id : exercise.id;
      if (!word || !target) continue;
      const context =
        exercise.type === 'cloze'
          ? exercise.sentence
          : exercise.type === 'match'
            ? exercise.left[index]?.text
            : '';
      targets.set(target, {
        key: meaningKey(word.word, word.meaning),
        type: exercise.type,
        prompt: [exercise.prompt, context].filter(Boolean).join(' '),
      });
    }
  }
  for (const item of record.wordEvidence) {
    item.questions = record.attempts.flatMap((attempt, attemptIndex) => {
      const question = targets.get(attempt.targetId);
      return question?.key === item.wordKey
        ? [{ attemptIndex, type: question.type, prompt: question.prompt }]
        : [];
    });
  }
}

// 课堂摘要与家庭建议共用一个人工维护的规则库。没有作答时不推断能力，休息与用时不参与评分。
export function guidance(
  words: { word: string; status: string }[],
  events: { kind: string }[],
  independent: boolean,
): Pick<FamilySuggestion, 'title' | 'reason' | 'reasonCodes' | 'kind'> {
  if (events.some((e) => e.kind === 'rest'))
    return {
      kind: 'general',
      title: '约定休息的方式',
      reason: '本课使用了休息。下次开始前可以一起选一个表示想休息的动作。',
      reasonCodes: ['rest_used'],
    };
  const word = words.find((w) =>
    ['supported', 'retry', 'needs_retry', 'skipped'].includes(w.status),
  );
  if (word)
    return {
      kind: 'word-practice',
      title: '再练习 ' + word.word,
      reason: '本课这个词有使用支持、重做、跳过或未答对的记录。下次可以先听原句，再换一道题。',
      reasonCodes: ['word_needs_practice'],
    };
  if (events.some((e) => e.kind === 'adultHelp' || e.kind === 'hint' || e.kind === 'replay'))
    return {
      kind: 'replay',
      title: '先听原句再自己选择',
      reason: '本课使用过提示、重听或成人协助。下次可以先一起听一句，给孩子留出选择时间。',
      reasonCodes: ['support_used'],
    };
  if (independent)
    return {
      kind: 'independent',
      title: '保持当前难度',
      reason: '本课有独立完成的练习。下次可以请孩子自己选一个新故事。',
      reasonCodes: ['independent_progress'],
    };
  return {
    kind: 'general',
    title: '从喜欢的一句话开始',
    reason: '本课还没有足够的作答记录。下次可以先一起听一句，再由孩子决定是否继续。',
    reasonCodes: ['insufficient_evidence'],
  };
}

// 只有服务端记录的同一儿童、同一词义、间隔达标的新课独立作答才建立延迟证据。
export function delayedEvidence(
  previous: LearningRecord,
  before: ApprovedEvidence,
  current: LearningRecord,
  after: ApprovedEvidence,
  wordKey: string,
) {
  const earlier = previous.wordEvidence.find((w) => w.wordKey === wordKey);
  const now = current.wordEvidence.find((w) => w.wordKey === wordKey);
  if (
    !earlier?.independentCount ||
    !now?.independentCount ||
    current.familyId !== previous.familyId ||
    current.childId !== previous.childId ||
    current.courseId === previous.courseId ||
    current.contentVersionId === previous.contentVersionId ||
    Date.parse(now.firstSeenAt) - Date.parse(earlier.lastSeenAt) < 86400000 ||
    before.storyHash === after.storyHash
  )
    return false;
  const former = before.questionHashes[wordKey] ?? [];
  return (
    former.length > 0 && after.questionHashes[wordKey]?.some((q) => !former.includes(q)) === true
  );
}
