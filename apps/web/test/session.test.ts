import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAN_TIMES } from '@telltale/contracts';
import { timing, formatClock, stageReport, takeReport, reportNote } from '../src/classroom/session';

test('pacing includes real elapsed across stages, leaves review and tolerates overtime', () => {
  for (const minutes of [20, 25, 30] as const) {
    const durations = [...PLAN_TIMES[minutes]];
    const start = timing(durations, 0, [0], minutes);
    assert.equal(start.totalLeft, minutes * 60);
    assert.equal(start.phaseLeft, durations[0]! * 60);
    assert.match(timing(durations, 2, [0, 0, 15], minutes).cue, /加练/);
    assert.match(timing(durations, 1, [400, 15], minutes).cue, /精简/);
    assert.match(timing(durations, 3, [minutes * 60 - 120], minutes).cue, /回顾/);
    assert.equal(timing(durations, 5, [minutes * 60, 0, 0, 0, 0, 10], minutes).totalLeft, -10);
  }
  assert.equal(formatClock(1503.5), '25:03');
  assert.equal(formatClock(-2), '00:00');
});
test('volunteer receives class totals exactly once, with only completed activities', () => {
  stageReport({
    theme: '红球',
    gradeBand: '3-4',
    groupSize: 5,
    minutes: 25,
    seconds: 84,
    reading: { pages: 8, listened: 6, shared: 4, acted: false },
    stats: { firstCorrect: 1, completed: 2, hints: 1, retries: 2, skipped: 1, extras: 3 },
    speakers: 2,
    games: ['猜词'],
  });
  const record = takeReport()!;
  assert.equal(record.groupSize, 5);
  assert.equal(
    reportNote(record),
    '主题 红球 · 实上 01:24 / 计划 25 分钟 · 听读翻页 6/8 · 轮读翻页 4/8 · 小组首答正确 1/3 · 完成 2 · 跳过 1 · 提示 1 · 重试 2 · 加练 3 · 已标记表达 2 人 · 猜词',
  );
  assert.equal(takeReport(), undefined);
});
