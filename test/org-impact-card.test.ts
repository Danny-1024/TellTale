import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import {
  sampleBook,
  type Analysis,
  type ImpactCard,
  type ImpactNote,
  type OrgMember,
  type OrgPlan,
  type OrgSession,
} from '../packages/contracts/src/index.ts';
import { importRows, writableRows } from '../apps/web/src/pages/teach/impact/cards.ts';
import { OrgClassroom } from '../apps/worker/src/org-classroom.ts';
import { OrgImpact } from '../apps/worker/src/org-impact.ts';
import { HttpError } from '../apps/worker/src/security.ts';

const day = 86_400_000;
// 次课为上海 2 月 1 日 00:50，按 UTC 错算会把两课都放进 1 月。
const start = Date.parse('2027-01-31T00:30:00+08:00');
const duration = 20 * 60_000;
const due = start + duration + day;
const owner: OrgMember = {
  orgId: 'alpha',
  groupId: 'blue',
  memberId: crypto.randomUUID(),
  role: 'volunteer',
};
const admin: OrgMember = { ...owner, memberId: crypto.randomUUID(), role: 'admin' };
const other: OrgMember = { ...owner, memberId: crypto.randomUUID(), groupId: 'green' };
const plan: OrgPlan = {
  planId: crypto.randomUUID(),
  version: 1,
  source: 'preset',
  theme: '过年',
  grade: 2,
  size: 3,
  minutes: 20,
  level: '英语起步',
  groupId: owner.groupId,
  steps: [
    { title: '讲故事', minutes: 20, action: '轮流讲故事', prompt: '想吃什么？', backup: '看图' },
  ],
};
const note: ImpactNote = {
  size: 3,
  mode: 'standard',
  early: false,
  issue: '',
  minutes: 20,
  paper: true,
  stories: 1,
  works: 0,
  observations: ['yes', 'no', 'declined', 'unknown'],
};

function fixture(t: TestContext, source: 'pilot' | 'test' = 'test') {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE org_books(id TEXT PRIMARY KEY,version INTEGER,content TEXT)');
  const sql = {
    exec(query: string, ...args: (number | string | null)[]) {
      const stmt = db.prepare(query);
      if (!stmt.columns().length) return { rowsWritten: stmt.run(...args).changes };
      const rows = stmt.all(...args).map((row) => ({ ...row }));
      return {
        toArray: () => rows,
        one: () => {
          assert.equal(rows.length, 1);
          return rows[0];
        },
      };
    },
  } as unknown as ConstructorParameters<typeof OrgClassroom>[0];
  const classroom = new OrgClassroom(sql, () => plan, source);
  const impact = new OrgImpact(sql, source, {
    summary: () => ({ trained: 0, independent: 0, verified: 0, pending: 0 }),
  });
  let now = start - 1000;
  function run(
    action: string,
    input: unknown,
    version = 0,
    actor = owner,
    op: string = crypto.randomUUID(),
  ) {
    return impact.execute(action, input, actor, op, version, now);
  }
  function classroomRun(action: string, input: unknown, version = 0) {
    return classroom.execute(action, input, owner, crypto.randomUUID(), version, now);
  }
  function consent(learnerRef: string, granted: boolean, version: number) {
    classroomRun('consent', { learnerRef, granted, purpose: 'learning', proof: 'signed' }, version);
    impact.purge();
  }
  function teach(activityId: string, at: number, learnerRefs: string[]) {
    now = at - 1;
    const pin = '476591';
    const prepared = classroomRun('start', {
      activityId,
      planId: plan.planId,
      planVersion: 1,
      learnerRefs,
      pin,
    }) as OrgSession;
    const { sessionId } = prepared;
    db.prepare('INSERT INTO org_books VALUES(?,1,?)').run(
      sessionId,
      JSON.stringify(sampleBook('cake')),
    );
    now = at;
    const active = classroomRun(
      'advance',
      { sessionId, command: 'confirm' },
      prepared.version,
    ) as OrgSession;
    impact.capture(active, 'confirm', 0);
    now += duration;
    const closed = classroomRun(
      'advance',
      { sessionId, command: 'finish', pin, games: 3 },
      active.version,
    ) as OrgSession;
    impact.capture(closed, 'finish', 3);
    db.prepare('DELETE FROM org_books WHERE id=?').run(sessionId);
    return sessionId;
  }
  consent('A', true, 0);
  consent('B', true, 0);
  const sessionId = teach('first', start, ['A', 'B']);
  const card = () => run('impact-card', { sessionId }) as ImpactCard;
  const report = (filter: object = { activity: 'first' }, actor = admin) =>
    run('impact-report', filter, 0, actor) as {
      report: Analysis;
      items: { included: boolean }[];
      publicSummary: unknown;
    };
  const record = (id = sessionId) =>
    run('impact-note', { sessionId: id, note, reason: '' }) as ImpactCard;
  const review = (review: string, id = sessionId) =>
    run(
      'impact-review',
      { sessionId: id, review, overlap: 0 },
      (run('impact-card', { sessionId: id }) as ImpactCard).version,
      admin,
    );
  return { db, sessionId, run, card, report, consent, teach, record, review };
}

function denied(fn: () => unknown, status: number) {
  assert.throws(fn, (e) => e instanceof HttpError && e.status === status);
}
function scores(card: ImpactCard, paper: string, followId = '') {
  const { words, wordVersion, sessionId } = card;
  const draft = importRows(paper, card.rows);
  if (followId) draft[0]!.followId = followId;
  return { sessionId, words, wordVersion, rows: writableRows(draft), reason: '' };
}

test('复测从原课结束算到下次开课，差 1 毫秒即使下课已跨过界限也不计入', (t) => {
  const { record, teach, card, run, report } = fixture(t);
  record();
  const tooEarly = teach('early', due - 1, ['A', 'B']);
  const c = card();
  assert.equal(c.rows[0]?.due, false);
  assert.deepEqual(c.rows[0]?.options, []);
  const payload = scores(c, 'A 10000 11110\nB 11000 11110');
  Object.assign(payload.rows[0]!, { delayed: '11100', followId: tooEarly });
  denied(() => run('impact-scores', payload, c.version), 400);
  assert.equal(report().report.learning.completion.delayed.expected, 0);
  assert.equal(card().version, c.version);
});

test('恰满 24 小时，纸表换序、缺席及两种重放，逐项复算阶段四示例', (t) => {
  const { record, teach, card, report, run, db } = fixture(t);
  const initial = record();
  assert.equal(initial.games, 3);
  assert.equal(initial.words.length, 5);
  const next = teach('next', due, ['A']);
  const c = card();
  assert.equal(c.rows[1]?.due, true);
  assert.deepEqual(c.rows[1]?.options, []);
  assert.deepEqual(c.rows[0]?.options, [{ sessionId: next, activityId: 'next' }]);
  const paper = 'A 10000 54321=01111 54321=00111\nB 11000 11110 mmmmm 缺席';
  assert.throws(() => scores(c, paper + '\nA 10000 11110', next), /第 3 行.*重复/);
  assert.throws(() => scores(c, paper.replace('54321', '54322'), next), /第 1 行.*题序/);
  const payload = scores(c, paper, next);
  const missingReason = structuredClone(payload);
  missingReason.rows[1]!.reason = '';
  denied(() => run('impact-scores', missingReason, c.version), 400);
  const wrongAttendance = structuredClone(payload);
  wrongAttendance.rows[1]!.followId = next;
  denied(() => run('impact-scores', wrongAttendance, c.version), 400);
  const op = crypto.randomUUID();
  const saved = run('impact-scores', payload, c.version, owner, op) as ImpactCard;
  assert.equal(saved.rows[0]?.post, '11110');
  assert.equal(saved.rows[0]?.delayed, '11100');
  assert.equal(saved.version, c.version + 1);
  const result = report().report;
  assert.deepEqual(run('impact-scores', payload, c.version, owner, op), saved);
  assert.deepEqual(run('impact-scores', scores(saved, paper, next), saved.version), saved);
  assert.equal(db.prepare('SELECT count(*) AS n FROM impact_answers').get()!.n, 2);
  assert.deepEqual(report().report, result);
  const { learning } = result;
  assert.equal(learning.immediate.mean, 2.5);
  assert.equal(learning.delayed.mean, 2);
  assert.equal(learning.delayed.pairs, 1);
  assert.equal(learning.delayed.meanDays, 1);
  assert.deepEqual(learning.reasons, [{ label: '缺席', count: 1 }]);
  assert.deepEqual(learning.retention, { numerator: 2, denominator: 3, rate: 2 / 3 });
  assert.deepEqual(learning.completion.delayed, {
    complete: 1,
    expected: 2,
    assisted: 0,
    missing: 1,
  });
  assert.equal(learning.completion.delayed.complete / learning.completion.delayed.expected, 0.5);
  assert.equal(result.anonymous, 1);
  assert.equal(result.visits, 3);
  assert.equal(result.participants, 2);
});

test('后端按词义配对，拒绝替换词义和旧版本，跨组不可读写，撤回后旧分数消失', (t) => {
  const { record, sessionId, run, card, report, consent, db } = fixture(t);
  const c = record();
  const payload = scores(c, 'A 00001 01111\nB 00011 01111');
  payload.words.reverse();
  const changed = structuredClone(payload);
  changed.words[0]!.zh = '新词义';
  denied(() => run('impact-scores', changed, c.version), 409);
  denied(() => run('impact-scores', { ...payload, wordVersion: 'stale' }, c.version), 409);
  denied(() => run('impact-card', { sessionId }, 0, other), 403);
  denied(() => run('impact-card', { sessionId }, 0, { ...owner, memberId: other.memberId }), 403);
  denied(() => run('impact-scores', payload, c.version, other), 403);
  denied(() => report({ group: owner.groupId }, other), 403);
  assert.equal(report({}, other).report.sessions, 0);
  assert.equal(card().version, c.version);
  const saved = run('impact-scores', payload, c.version) as ImpactCard;
  assert.deepEqual(
    saved.rows.map((r) => [r.ref, r.pre, r.post]),
    [
      ['A', '10000', '11110'],
      ['B', '11000', '11110'],
    ],
  );
  assert.equal(report().report.learning.immediate.mean, 2.5);
  consent('A', false, 1);
  consent('A', true, 2);
  assert.deepEqual(
    card().rows.map((r) => r.ref),
    ['B'],
  );
  assert.equal(db.prepare('SELECT count(*) AS n FROM impact_answers').get()!.n, 1);
  assert.equal(report().report.learning.immediate.mean, 2);
  denied(() => run('impact-scores', payload, saved.version), 403);
});

test('试点须管理员核实，演示与历史课不计入，跨月按上海时区筛选，更正后重新核实', (t) => {
  const { record, review, report, run, sessionId, card, teach } = fixture(t, 'pilot');
  record();
  assert.equal(report().report.sessions, 0);
  denied(() => run('impact-review', { sessionId, review: 'verified', overlap: 0 }, 1), 403);
  review('verified');
  const next = teach('next', due, ['A']);
  record(next);
  assert.equal(report().report.learning.completion.delayed.expected, 0);
  review('verified', next);
  assert.equal(report().report.learning.completion.delayed.expected, 2);
  assert.equal(report({}).report.sessions, 2);
  assert.equal(report({}).publicSummary, null);
  assert.equal(report({ from: '2027-01-01', to: '2027-01-31' }).report.sessions, 1);
  for (const source of ['demo', 'history']) {
    review(source, next);
    assert.equal(report({}).report.sessions, 1);
    assert.equal(report({ activity: 'next' }).items[0]?.included, false);
    assert.equal(card().rows[0]?.due, false);
  }
  const c = card();
  const update = { sessionId, note: { ...note, minutes: 18 }, reason: '核对纸表时长' };
  denied(() => run('impact-note', { ...update, reason: '' }, c.version), 400);
  denied(() => run('impact-note', update, c.version - 1), 409);
  run('impact-note', update, c.version);
  assert.equal(report({}).report.sessions, 0);
  assert.equal(card().history[0]?.reason, update.reason);
  review('verified');
  assert.equal(report({}).report.serviceMinutes, 18);
});

test('试点整机构达到五人时只公开覆盖数，限制组别、时段、志愿者视角以及撤回后的样本', (t) => {
  const { consent, teach, record, review, report } = fixture(t, 'pilot');
  record();
  review('verified');
  const additional = ['C', 'D', 'E'];
  for (const ref of additional) consent(ref, true, 0);
  const next = teach('next', due, additional);
  record(next);
  assert.equal(report({}).publicSummary, null);
  review('verified', next);
  assert.deepEqual(report({}).publicSummary, { activities: 2, visits: 6, participants: 5 });
  assert.equal(report({ group: owner.groupId }).publicSummary, null);
  assert.equal(report({ from: '2027-01-01', to: '2027-02-28' }).publicSummary, null);
  assert.equal(report({}, owner).publicSummary, null);
  consent('E', false, 1);
  assert.equal(report({}).publicSummary, null);
});
