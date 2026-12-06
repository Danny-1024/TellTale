import { instructionFor } from './instructions';
import { sampleById, type SampleId } from './sampleCatalog';
import type { CourseSnapshot } from '@telltale/contracts';

export function nextLessonPreparation(session: CourseSnapshot) {
  if (session.phase !== 'finished' || !session.lesson || !session.summary)
    throw new Error('请先结束本课并读取练习结果。');
  // 只继承成人确认的难度和显示设置，学习结果及私人内容由旧课堂清理。
  return {
    difficulty: session.lesson.difficulty,
    settings: { ...session.settings },
    suggestion: session.summary.suggestion,
  };
}

export const REVIEW_TABS = [
  ['story', '故事'],
  ['words', '词卡'],
  ['exercises', '练习'],
  ['focus', '重点词'],
] as const;

export type ReviewTab = (typeof REVIEW_TABS)[number][0];

export const STORY_PROMPTS = [
  ['人物', '人物：'],
  ['地点', '地点：'],
  ['事件', '一件小事：'],
  ['心情', '心情：'],
  ['结尾', '结尾：'],
] as const;

// 已有同一提示时不重复插入，避免成人确认前的故事被提示词撑乱。
export function appendStoryPrompt(story: string, label: string): string {
  if (story.includes(label)) return story;
  const prefix = story && !story.endsWith('\n') ? '\n' : '';
  return `${story}${prefix}${label}`;
}

// 句子导航停在第一句和最后一句，不绕回。
export function adjacentSentence(
  current: number,
  length: number,
  direction: -1 | 1,
): number | null {
  if (length <= 0) return null;
  const next = current + direction;
  if (next < 0 || next >= length) return null;
  return next;
}

// 首页用 sample 指定示例；mode=custom 进入自编故事。未知示例不改变默认选择。
export function courseEntry(query: { sample?: unknown; mode?: unknown }): {
  chosen: 'sample' | 'custom';
  sampleId: SampleId | null;
} {
  const sample = sampleById(typeof query.sample === 'string' ? query.sample : null);
  if (sample) return { chosen: 'sample', sampleId: sample.id };
  if (query.mode === 'custom') return { chosen: 'custom', sampleId: null };
  return { chosen: 'custom', sampleId: null };
}

// 休息页显示恢复后要做的步骤，与同一阶段的预录语音共用文案。
export function learningInstruction(stage: string, type?: string, done = false) {
  return instructionFor(stage, type, done).text;
}

// 准备页与结果页只改变当前显示，不能把这些页面的休息写入学习记录。
export function recordsLearningRest(stage: string, phase?: CourseSnapshot['phase']) {
  return phase === 'learning' && ['cover', 'listen', 'practice'].includes(stage);
}

// 只解释预定义的错误类别，避免把供应商原文、内部路径或课堂标识显示给使用者。
export function preparationMessage(code?: string | null) {
  if (code === 'SAFETY_PERSONAL_INFORMATION' || code === 'PERSONAL_INFORMATION')
    return '文字中可能含有联系方式，请删除后重试。';
  if (code === 'SAFETY_INPUT_REJECTED')
    return '故事暂未通过儿童内容检查。请修改原文或改用虚构情节。';
  if (
    code === 'SAFETY_REJECTED' ||
    code === 'ILLUSTRATION_TEXT_FLAGGED' ||
    code === 'DEEPSEEK_CONTENT_FILTER'
  )
    return '课程文字暂未通过儿童内容检查，请修改故事或教学内容。';
  if (code === 'SAFETY_UNAVAILABLE')
    return '暂时无法完成文字安全检查。请稍后再试，通过检查前不能交给孩子。';
  if (code === 'GENERATION_QUEUE_TIMEOUT' || code === 'DEEPSEEK_HTTP_429')
    return '排队时间过长，请稍后重试。';
  if (code === 'GENERATION_DEADLINE' || code === 'DEEPSEEK_HTTP_408')
    return '故事生成超过可用时间，请缩短故事并重试。';
  if (code === 'CONTENT_CONSTRAINT_UNSATISFIED')
    return '这次没有用到全部复习词，请补充相应的情节后重试。';
  if (code?.startsWith('CONTENT_INVALID'))
    return '句子、词卡或题目没有通过检查。请尝试简化情节后重新生成。';
  if (code === 'PROVIDER_RESULT_UNKNOWN') return '生成中断，已经停止处理。请检查故事并重新发起。';
  if (code === 'INPUT_NEEDS_DETAIL') return '请补充故事中的人物和发生的事情。';
  return '暂时无法准备故事，请检查输入或稍后重试。';
}
