import type { GradeBand, PlanDuration } from '@telltale/contracts';
import type { QuizStats } from './gameDeck';
export const phases = ['grade', 'story', 'generate', 'read', 'games', 'wrap'] as const;
export type Phase = (typeof phases)[number];
export const labels: Record<Phase, string> = {
  grade: '选年级',
  story: '讲故事',
  generate: '生成',
  read: '听读',
  games: '三题',
  wrap: '绘本',
};
export interface ClassReport {
  theme: string;
  gradeBand: GradeBand;
  groupSize: number;
  minutes: PlanDuration;
  seconds: number;
  reading: { pages: number; listened: number; shared: number; acted: boolean };
  stats: QuizStats;
  speakers: number;
  games: string[];
}
export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
export function timing(durations: number[], index: number, elapsed: number[], minutes: number) {
  const used = elapsed.reduce((a, b) => a + b, 0);
  const totalLeft = minutes * 60 - used;
  const phaseLeft = (durations[index] ?? 0) * 60 - (elapsed[index] ?? 0);
  const after = durations.slice(index + 1, 6).reduce((a, b) => a + b, 0) * 60;
  const cue =
    index < 5 && totalLeft <= 120
      ? '留两分钟回顾，精简演读，测验可以跳题。'
      : phaseLeft <= 0
        ? '本环节已到建议时间，方便时进入下一步。'
        : totalLeft < after + phaseLeft - 60
          ? '进度稍慢，试试精简玩法。'
          : totalLeft > after + phaseLeft + 60
            ? '时间充足，可以加练一轮。'
            : '按孩子的节奏继续。';
  return { used, totalLeft, phaseLeft, cue };
}
// One in-memory handoff. No raw story, media, aliases, or URL parameters.
let pending: ClassReport | undefined;
export function stageReport(report: ClassReport) {
  pending = report;
}
export function takeReport() {
  const data = pending;
  pending = undefined;
  return data;
}
export function reportNote(data: ClassReport) {
  return [
    '主题 ' + data.theme,
    '实上 ' + formatClock(data.seconds) + ' / 计划 ' + data.minutes + ' 分钟',
    `听读翻页 ${data.reading.listened}/${data.reading.pages} · 轮读翻页 ${data.reading.shared}/${data.reading.pages}${data.reading.acted ? ' · 已演读' : ''}`,
    `小组首答正确 ${data.stats.firstCorrect}/3 · 完成 ${data.stats.completed} · 跳过 ${data.stats.skipped} · 提示 ${data.stats.hints} · 重试 ${data.stats.retries} · 加练 ${data.stats.extras}`,
    ...(data.speakers ? [`已标记表达 ${data.speakers} 人`] : []),
    ...(data.games.length ? [data.games.join('、')] : []),
  ]
    .join(' · ')
    .slice(0, 210);
}
