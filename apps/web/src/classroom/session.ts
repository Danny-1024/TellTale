import type { GradeBand, PlanDuration } from '@telltale/contracts';
export const phases = ['warm', 'create', 'read', 'games', 'theatre', 'wrap'] as const;
export type Phase = (typeof phases)[number];
export const labels: Record<Phase, string> = {
  warm: '猜图',
  create: '共创',
  read: '共读',
  games: '闯关',
  theatre: '剧场',
  wrap: '回顾',
};
export const challenge: Record<Phase, string> = {
  warm: '请两位伙伴分别说一个看得见、一个只能猜到的细节，让全组辨一辨。',
  create: '再想一个相反的开头。两位伙伴各说一个理由，大家用手势投票。',
  read: '先隐藏中文，换一个角色来复述。其他人听到本课的词时拍一下手。',
  games: '再来一轮，换伙伴出题。',
  theatre: '让观众闭上眼睛，只听语气猜角色。交换角色再来一次。',
  wrap: '把喜欢的一句话换一个词，说给右边的伙伴听。',
};
export interface ClassReport {
  theme: string;
  gradeBand: GradeBand;
  groupSize: number;
  minutes: PlanDuration;
  seconds: number;
  parts: Phase[];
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
  const after = durations.slice(index + 1).reduce((a, b) => a + b, 0) * 60;
  const cue =
    index < 5 && totalLeft <= 120
      ? '留两分钟回顾，可以直接进入最后一环。'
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
    '完成 ' + (data.parts.map((p) => labels[p]).join('、') || '尚未确认'),
    '游戏 ' + (data.games.join('、') || '未完成'),
  ]
    .join(' · ')
    .slice(0, 210);
}
