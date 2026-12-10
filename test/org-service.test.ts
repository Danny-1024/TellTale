import { strict as assert } from 'node:assert';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import type { OrgMember } from '@telltale/contracts';
import { OrgService } from '../apps/worker/src/org-service.ts';
import { HttpError } from '../apps/worker/src/security.ts';

const minute = 60000;
const time = Date.parse('2026-12-27T11:30:00+08:00');
const member = (groupId: string, orgId = 'A'): OrgMember => ({
  orgId,
  memberId: crypto.randomUUID(),
  groupId,
  role: groupId ? 'volunteer' : 'admin',
});
const manager = member(''),
  teacher = member('demo'),
  other = member('other'),
  foreign = member('demo', 'B');
const denied = (code: string) => (e: unknown) => e instanceof HttpError && e.code === code;
function setup(t: test.TestContext) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE org_members(org_id TEXT,member_id TEXT,role TEXT,group_id TEXT,revoked_at INTEGER);
 CREATE TABLE org_classes(id TEXT,org_id TEXT,group_id TEXT,activity_id TEXT,owner TEXT,phase TEXT,view TEXT,created_at INTEGER,closed_at INTEGER);
 CREATE TABLE impact_lessons(id TEXT,started INTEGER,review TEXT);
 CREATE TABLE org_activities(org_id TEXT,activity_id TEXT,source TEXT);`);
  for (const m of [manager, teacher, other, foreign])
    db.prepare('INSERT INTO org_members VALUES(?,?,?,?,NULL)').run(
      m.orgId,
      m.memberId,
      m.role,
      m.groupId,
    );
  function session(
    m: OrgMember,
    activity: string,
    offset: number,
    stage = 'test',
    elapsed = 20 * minute,
  ) {
    const id = crypto.randomUUID(),
      start = time + offset * minute;
    db.prepare('INSERT OR IGNORE INTO org_activities VALUES(?,?,?)').run(m.orgId, activity, stage);
    db.prepare("INSERT INTO impact_lessons VALUES(?,?,'pending')").run(id, start);
    db.prepare('INSERT INTO org_classes VALUES(?,?,?,?,?,?,?,?,?)').run(
      id,
      m.orgId,
      m.groupId,
      activity,
      m.memberId,
      'cleaned',
      JSON.stringify({ elapsedMs: elapsed }),
      start,
      start + elapsed,
    );
    return id;
  }
  const sql = {
    exec(query: string, ...values: (string | number | null)[]) {
      const rows = db.prepare(query).all(...values);
      return { toArray: () => rows };
    },
  } as unknown as SqlStorage;
  const app = new OrgService(sql);
  const pilot = new OrgService(sql, 'pilot');
  function call(
    action: string,
    data: unknown = {},
    who = manager,
    expected = 0,
    now = time,
    id: string = crypto.randomUUID(),
  ) {
    return app.execute('service-' + action, data, who, id, expected, now) as {
      id: string;
      version: number;
    };
  }
  const base = session(teacher, 'activity-one', -30);
  const summary = (ids = [base], group?: string) => app.summary('A', ids, group);
  return { call, summary, db, pilot, app, session, base };
}
const train = {
  memberId: teacher.memberId,
  role: 'lead',
  attended: true,
  minutes: 45,
  practice: 'passed',
  ended: time - 60 * minute,
};
test('培训与独立授课分开，签到重放、时长、实操与授课时序均核实', (t) => {
  const { call, base, summary, session, pilot } = setup(t);
  const sign = { sessionId: base, independent: true };
  assert.throws(() => call('train', train, teacher), denied('SERVICE_SCOPE'));
  assert.throws(
    () => call('train', { ...train, memberId: foreign.memberId }),
    denied('SERVICE_SCOPE'),
  );
  assert.throws(() => call('train', { ...train, ended: time + minute }), denied('TRAIN_TIME'));
  call('train', { ...train, minutes: 44, ended: time - 240 * minute });
  assert.equal(summary().trained, 0);
  call('train', { ...train, practice: 'retry', ended: time - 180 * minute });
  assert.deepEqual(summary(), { trained: 1, independent: 0, verified: 0, pending: 0 });
  call('train', { ...train, ended: time });
  assert.throws(() => call('independent', sign), denied('TRAIN_REQUIRED'));
  const op = crypto.randomUUID();
  const first = call('train', train, manager, 0, time, op);
  assert.deepEqual(call('train', train, manager, 0, time, op), first);
  assert.deepEqual(call('train', train), first);
  assert.throws(() => call('train', { ...train, minutes: 50 }), denied('SERVICE_VERSION'));
  assert.throws(() => call('independent', sign, manager, 0, time, op), denied('SERVICE_VERSION'));
  assert.equal(summary().independent, 0);
  assert.throws(() => call('independent', sign, teacher), denied('SERVICE_SCOPE'));
  call('independent', sign);
  call('independent', sign);
  const second = session(teacher, 'activity-two', -10, 'test', 5 * minute);
  call('independent', { ...sign, sessionId: second });
  assert.equal(summary([base, second]).independent, 1);
  assert.equal(summary([]).independent, 0);
  assert.equal(summary([base], 'other').trained, 0);
  assert.equal(pilot.summary('A', [base]).trained, 0);
  const data = appList(call('list', {}, teacher));
  assert.equal(data.training.length, 4);
  assert.equal(data.independent.length, 2);
});

type List = {
  training: unknown[];
  independent: unknown[];
  feedback: unknown[];
  lessons: unknown[];
};
const appList = (v: unknown) => v as List;
test('注销、跨组和跨机构隔离，拒绝已取消的课及其他来源，也不保存带身份线索的反馈', (t) => {
  const { call, session, db, base } = setup(t);
  const input = { sessionId: base, from: 'volunteer', text: '提示很快就消失了。' };
  assert.throws(
    () => call('feedback', { ...input, text: '我叫测试，我在测试小学。' }, teacher),
    denied('SERVICE_NOTE'),
  );
  const hidden = [
    session(other, 'team-b', -50),
    session(foreign, 'team-c', -50),
    session(teacher, 'unused', -50, 'test', 0),
    session(teacher, 'test-pilot', -50, 'pilot'),
    session(teacher, 'history', -50, 'history'),
  ];
  for (const sessionId of hidden)
    assert.throws(
      () => call('feedback', { ...input, sessionId }, teacher),
      denied('SERVICE_SCOPE'),
    );
  assert.equal(appList(call('list', {}, teacher)).lessons.length, 1);
  const receipt = call('feedback', input, teacher);
  const duplicate = call('feedback', { ...input, text: '提示 很快就消失了' }, manager);
  assert.deepEqual(receipt, duplicate);
  assert.equal(appList(call('list', {}, other)).feedback.length, 0);
  assert.equal(appList(call('list', {}, manager)).feedback.length, 1);
  db.prepare('UPDATE org_members SET revoked_at=? WHERE member_id=?').run(time, teacher.memberId);
  assert.throws(() => call('list', {}, teacher), denied('SERVICE_SCOPE'));
  assert.throws(() => call('feedback', input, teacher), denied('SERVICE_SCOPE'));
});
test('反馈必须关联改版和之后独立活动的同组复验，尚未改善同样记录，按版本去重', (t) => {
  const { call, session, summary, base, db } = setup(t);
  const input = { sessionId: base, from: 'volunteer', text: '示范中的提示消失得太快。' };
  const a = call('feedback', input, teacher);
  const b = call('feedback', { ...input, text: '提示不易辨认。' });
  const c = call('feedback', { ...input, text: '希望再增加合作环节。' });
  const after = session(teacher, 'later', 10);
  const otherGroup = session(other, 'elsewhere', 10);
  const tooEarly = session(teacher, 'previous', -5);
  const revision = { id: a.id, analysis: '提示区域太小，已放大文字。', release: 'r-01' };
  const retest = { id: a.id, sessionId: after, result: '仍不易辨认，需继续观察。' };
  const now = time + 60 * minute;
  assert.throws(() => call('change', revision, teacher, 1), denied('SERVICE_SCOPE'));
  assert.throws(() => call('verify', retest, manager, 1, now), denied('RETEST_REQUIRED'));
  call('change', revision, manager, 1);
  assert.throws(() => call('change', revision, manager, 1), denied('SERVICE_VERSION'));
  assert.equal(summary().verified, 0);
  for (const sessionId of [tooEarly, otherGroup, base])
    assert.throws(
      () => call('verify', { ...retest, sessionId }, manager, 2, now),
      denied('RETEST_REQUIRED'),
    );
  assert.throws(() => call('verify', retest, manager, 2), denied('RETEST_REQUIRED'));
  call('verify', retest, manager, 2, now);
  call('change', { ...revision, id: b.id }, manager, 1);
  call('verify', { ...retest, id: b.id }, manager, 2, now);
  call('change', { ...revision, id: c.id, release: 'r-02' }, manager, 1);
  assert.deepEqual(summary([base, after]), { trained: 0, independent: 0, verified: 1, pending: 1 });
  assert.equal(summary([base]).verified, 0);
  assert.equal(summary([after]).verified, 0);
  assert.throws(() => call('verify', retest, manager, 3, now), denied('SERVICE_VERSION'));
  for (const review of ['demo', 'history']) {
    db.prepare('UPDATE impact_lessons SET review=? WHERE id=?').run(review, after);
    assert.equal(summary([base, after]).verified, 0);
  }
});
