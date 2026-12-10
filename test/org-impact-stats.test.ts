import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, type StudyRow, type ActivityRow } from '../packages/contracts/src/impact.ts';

const a: StudyRow = {
  subject: 'learner-A',
  mode: 'standard',
  role: 'lead',
  order: 'first',
  pre: '10000',
  post: '11110',
  delayed: '11100',
  due: true,
  days: 7,
};
const b: StudyRow = {
  subject: 'learner-B',
  mode: 'personal',
  role: 'partner',
  order: 'second',
  pre: '11000',
  post: '11110',
  delayed: 'mmmmm',
  reason: '缺席',
  due: true,
};
const minute = 60000;
const start = Date.parse('2027-01-29T09:30:00+08:00');
const nextWeek = start + 7 * 86400000;
const first: ActivityRow = {
  activityId: 'activity-1',
  sessionId: 'session-1',
  owner: 'helper-A',
  start,
  end: start + 25 * minute,
  subjects: [a.subject],
  anonymous: 1,
  stories: 1,
  works: 1,
  early: false,
  observations: ['yes', 'no', 'unknown', 'declined'],
};
const second: ActivityRow = {
  ...first,
  sessionId: 'session-2',
  start: start + 20 * minute,
  end: start + 35 * minute,
  subjects: [a.subject, b.subject],
  anonymous: 0,
  works: 0,
  early: true,
  observations: ['no', 'declined', 'unknown', 'yes'],
};
const third: ActivityRow = {
  ...first,
  activityId: 'activity-2',
  sessionId: 'session-3',
  start: nextWeek,
  end: nextWeek + 25 * minute,
  anonymous: 0,
  observations: ['unknown', 'yes', 'unknown', 'no'],
};

test('手算示例两份即时进步 2.5，延迟变化 2，保持率 2/3，复测完成率 50%', () => {
  const report = analyze([], [a, b]);
  const { immediate, delayed, retention, completion } = report.learning;
  assert.equal(immediate.pairs, 2);
  assert.equal(immediate.mean, 2.5);
  assert.equal(immediate.perPerson, 2.5);
  assert.equal(immediate.positive, 2);
  assert.equal(delayed.pairs, 1);
  assert.equal(delayed.mean, 2);
  assert.equal(delayed.meanDays, 7);
  assert.deepEqual(retention, { numerator: 2, denominator: 3, rate: 2 / 3 });
  assert.deepEqual(completion.delayed, { complete: 1, expected: 2, missing: 1, assisted: 0 });
  assert.deepEqual(report.learning.reasons, [{ label: '缺席', count: 1 }]);
  assert.deepEqual(
    report.groups.map((g) => [g.label, g.immediate.mean]),
    [
      ['普通课', 3],
      ['个人故事课', 2],
      ['主讲', 3],
      ['协作', 2],
      ['先上', 3],
      ['后上', 2],
      ['未设次序', null],
    ],
  );
});

test('同卡多阶段缺测仅列一次原因，未到期不计入，未知原因不回显', () => {
  const { learning } = analyze(
    [],
    [
      { ...a, pre: 'mmmmm', post: '11m10', reason: '拒答' },
      { ...a, pre: 'a0010', reason: '辅助' },
      { ...b, reason: '设备故障' },
      { ...b, due: false },
      { ...b, reason: 'learner-B' },
    ],
  );
  assert.deepEqual(learning.reasons, [
    { label: '拒答', count: 1 },
    { label: '辅助', count: 1 },
    { label: '设备故障', count: 1 },
    { label: '未记录', count: 1 },
  ]);
});

test('同一人多次参与按人平均和按原课配对平均分别计算', () => {
  const sample = analyze(
    [],
    [a, b, { ...a, post: '00000', mode: 'personal', order: 'second' }],
  ).learning;
  assert.equal(sample.immediate.people, 2);
  assert.equal(sample.immediate.pairs, 3);
  assert.equal(sample.immediate.positive, 2);
  assert.equal(sample.immediate.perPerson, 1.5);
  assert.equal(sample.immediate.mean, 4 / 3);
});

test('仅后测、辅助、缺测、非法答案及未到期不计零分，逐词保持与完整配对分别计算', () => {
  const { learning } = analyze(
    [],
    [
      { ...a, pre: undefined, delayed: undefined, due: false },
      { ...a, post: '1a110', delayed: '11m10' },
      { ...a, post: '1x110', days: 0.9 },
      { ...a, post: '110', delayed: undefined },
    ],
  );
  assert.equal(learning.immediate.mean, null);
  assert.equal(learning.delayed.mean, null);
  assert.deepEqual(learning.retention, { numerator: 1, denominator: 1, rate: 1 });
  assert.deepEqual(learning.completion.delayed, {
    complete: 0,
    expected: 2,
    assisted: 0,
    missing: 2,
  });
  assert.deepEqual(learning.completion.post, { complete: 1, expected: 4, assisted: 1, missing: 2 });
  const empty = analyze([], []);
  assert.equal(empty.repeatRate, null);
  assert.equal(empty.learning.retention.rate, null);
  assert.equal(empty.learning.immediate.perPerson, null);
  assert.equal(empty.learning.completion.delayed.expected, 0);
  assert.equal(empty.observations[0]!.rate, null);
});

test('跨组同人、重复课次、跨月再次参加、无编号与重叠服务时段按各自口径复算', () => {
  const january = analyze([first, second], []);
  const february = analyze([third], []);
  assert.equal(january.visits, 3);
  assert.equal(february.visits, 1);
  assert.equal(january.serviceMinutes, 35);
  assert.equal(february.serviceMinutes, 25);
  const report = analyze([third, second, first, first], [a, b]);
  assert.equal(report.activities, 2);
  assert.equal(report.sessions, 3);
  assert.equal(report.participants, 2);
  assert.equal(report.visits, 4);
  assert.equal(report.anonymous, 1);
  assert.equal(report.repeaters, 1);
  assert.equal(report.repeatRate, 0.5);
  assert.equal(report.serviceMinutes, 60);
  assert.equal(report.early, 1);
  assert.equal(report.stories, 3);
  assert.equal(report.works, 2);
  assert.equal(report.volunteers, 1);
  assert.equal(report.observations[0]!.rate, 0.5);
  assert.equal(report.observations[1]!.declined, 1);
  assert.equal(report.observations[2]!.rate, null);
  assert.equal(report.observations[3]!.denominator, 2);
  assert.doesNotMatch(JSON.stringify(report), /helper-|session-|activity-|learner-/);
  const distinct = analyze([first, { ...second, owner: 'helper-B' }], []);
  assert.equal(distinct.volunteers, 2);
  assert.equal(distinct.serviceMinutes, 40);
});

test('同一个学习编号跨两个活动仍计一人两人次，更正覆盖前次快照', () => {
  const report = analyze([first, { ...first, anonymous: 0, works: 0 }, third], []);
  assert.equal(report.participants, 1);
  assert.equal(report.visits, 2);
  assert.equal(report.works, 1);
  assert.equal(report.repeatRate, 1);
});
