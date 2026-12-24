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
    assert.match(timing(durations, 1, [0, 15], minutes).cue, /加练/);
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
    parts: ['warm', 'theatre'],
    games: ['猜词'],
  });
  const record = takeReport()!;
  assert.equal(record.groupSize, 5);
  assert.equal(
    reportNote(record),
    '主题 红球 · 实上 01:24 / 计划 25 分钟 · 完成 猜图、剧场 · 游戏 猜词',
  );
  assert.equal(takeReport(), undefined);
});
