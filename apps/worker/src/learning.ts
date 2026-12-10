import type { CourseSummary, StoryLesson } from '@telltale/contracts';
import type { LearningRecordInput, LearningRecord, WordEvidence } from '@telltale/contracts/family';
import { digest } from './security';

export interface FamilyCourse {
  familyId: string;
  adultId: string;
  sessionHash: string;
  childId: string;
  reviewWords: { word: string; meaning: string }[];
  suggestion?: string;
  voiceInput: boolean;
}
export interface ApprovedEvidence {
  lesson: StoryLesson;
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
