import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test, { type TestContext } from 'node:test';
import type { OrgMember, OrgPlan, OrgSession } from '@telltale/contracts';
import { OrgClassroom } from '../apps/worker/src/org-classroom.ts';
import { HttpError } from '../apps/worker/src/security.ts';

const now = Date.parse('2027-01-03T09:30:00+08:00');
const owner: OrgMember = {
  orgId: 'alpha',
  groupId: 'blue',
  memberId: crypto.randomUUID(),
  role: 'volunteer',
};
const partner: OrgMember = { ...owner, memberId: crypto.randomUUID() };
const otherGroup: OrgMember = { ...owner, memberId: crypto.randomUUID(), groupId: 'green' };
const otherOrg: OrgMember = { ...owner, memberId: crypto.randomUUID(), orgId: 'beta' };
const plan: OrgPlan = {
  planId: crypto.randomUUID(),
  version: 1,
  source: 'preset',
  theme: '过年',
  grade: 2,
  size: 4,
  minutes: 20,
  level: '英语起步',
  groupId: owner.groupId,
  steps: [
    {
      title: '讲故事',
      minutes: 20,
      action: '轮流讲故事',
      prompt: '你在家吃什么？',
      backup: '想吃什么？',
    },
  ],
};
const lesson = {
  activityId: 'activity_a',
  planId: plan.planId,
  planVersion: 1,
  learnerRefs: [] as string[],
  pin: '350624',
};
const permit = { learnerRef: 'P01', purpose: 'learning', granted: true, proof: 'proof_a' };
const answers = ['correct', 'wrong', 'assisted', 'missing', 'correct'];

function fixture(t: TestContext) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sql = {
    exec(query: string, ...args: (number | string | null)[]) {
      if (query.trim().startsWith('CREATE')) return db.exec(query);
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
  const open = () =>
    new OrgClassroom(
      sql,
      (actor, id) => {
        assert.equal(id, plan.planId);
        return { ...plan, groupId: actor.groupId };
      },
      'test',
    );
  const classroom = open();
  function run(
    action: string,
    input: unknown,
    version = 0,
    actor = owner,
    at = now,
    op: string = crypto.randomUUID(),
  ) {
    return classroom.execute(action, input, actor, op, version, at);
  }
  function transition(session: OrgSession, command: string, at = now, pin?: string) {
    return run(
      'advance',
      { sessionId: session.sessionId, command, pin },
      session.version,
      owner,
      at,
    ) as OrgSession;
  }
  function assessed() {
    const { grantId } = run('consent', permit) as { grantId: string };
    const prepared = run('start', { ...lesson, learnerRefs: ['P01'] }) as OrgSession;
    const active = transition(prepared, 'confirm', now + 1000);
    const closed = transition(active, 'finish', now + 2000, lesson.pin);
    const record = { grantId, sessionId: closed.sessionId, answers };
    const op = crypto.randomUUID();
    assert.deepEqual(run('posttest', record, 0, owner, now + 3000, op), { version: 1 });
    return { record, closed, op };
  }
  return { classroom, db, run, transition, assessed, open };
}

function denied(fn: () => unknown, status: number) {
  assert.throws(fn, (e) => e instanceof HttpError && e.status === status);
}

test('小组共享授权证据，课次限本人控制，跨组和同号其他机构不得读取', (t) => {
  const { run, assessed } = fixture(t);
  const { record } = assessed();
  const { grantId, sessionId } = record;
  assert.deepEqual(run('evidence', { grantId }, 0, partner), { items: [{ sessionId, answers }] });
  denied(() => run('session', { sessionId }, 0, partner), 403);
  assert.deepEqual(run('sessions', {}, 0, partner), { sessions: [] });
  denied(() => run('consent', permit, 0, otherGroup), 403);
  const b = run('consent', permit, 0, otherOrg) as { grantId: string };
  assert.notEqual(b.grantId, grantId);
  for (const actor of [otherGroup, otherOrg]) {
    denied(() => run('session', { sessionId }, 0, actor), 403);
    denied(() => run('evidence', { grantId }, 0, actor), 403);
    denied(() => run('posttest', record, 0, actor), 403);
    assert.deepEqual(run('sessions', {}, 0, actor), { sessions: [] });
  }
  assert.deepEqual(run('evidence', { grantId: b.grantId }, 0, otherOrg), { items: [] });
  denied(() => run('evidence', { grantId }, 0, { ...owner, role: 'admin' }), 403);
});

test('拒绝长期记录仍可匿名参与，保存与公开授权独立，四人课只写有授权的两人', (t) => {
  const { run, db } = fixture(t);
  run('consent', { ...permit, granted: false });
  run('consent', { ...permit, purpose: 'save' });
  assert.deepEqual(run('authorization', { purpose: 'publish', learnerRef: 'P01' }), { version: 0 });
  denied(() => run('start', { ...lesson, learnerRefs: ['P01'] }), 403);
  for (const learnerRef of ['P02', 'P03']) run('consent', { ...permit, learnerRef });
  denied(() => run('start', { ...lesson, learnerRefs: ['P02', 'P02'] }), 400);
  const s = run('start', { ...lesson, learnerRefs: ['P02', 'P03'] }) as OrgSession;
  assert.equal(s.size, 4);
  assert.doesNotMatch(JSON.stringify(s), /P01|P02|P03|350624|proof_a|grantId/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM org_attendance').get()!.n, 2);
  assert.equal(db.prepare('SELECT source FROM org_activities').get()!.source, 'test');
  assert.equal(
    db.prepare('SELECT learner_ref FROM org_grants WHERE granted=0').get()!.learner_ref,
    null,
  );
});

test('撤回擦除出席、学习编号和证明，重启及重新授权后旧证据不能恢复', (t) => {
  const { run, db, assessed, open } = fixture(t);
  const { record, op } = assessed();
  const { grantId } = record;
  assert.deepEqual(run('posttest', record, 0, owner, now + 3500, op), { version: 1 });
  const change = { ...permit, granted: false };
  denied(() => run('consent', change, 0), 409);
  run('consent', change, 1, owner, now + 4000);
  denied(() => run('evidence', { grantId }, 0, owner, now + 5000), 403);
  denied(() => run('posttest', record, 0, owner, now + 5000, op), 403);
  assert.deepEqual(run('consents', {}, 0, owner, now + 5000), { items: [] });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM org_attendance').get()!.n, 0);
  const row = db.prepare('SELECT learner_ref, proof,revoked_at FROM org_grants').get()!;
  assert.equal(row.learner_ref, null);
  assert.equal(row.proof, null);
  assert.equal(row.revoked_at, now + 4000);
  denied(() => open().restore(owner, record, now + 6000), 403);
  const scope = { purpose: 'learning', learnerRef: 'P01' };
  const revocation = run('authorization', scope, 0, owner, now + 6000) as { version: number };
  assert.deepEqual(revocation, { version: 2 });
  denied(() => run('authorization', scope, 0, otherGroup, now + 6000), 403);
  denied(() => run('consent', permit, 1, owner, now + 6000), 409);
  const fresh = run('consent', permit, revocation.version, owner, now + 7000) as {
    grantId: string;
  };
  assert.notEqual(fresh.grantId, grantId);
  assert.deepEqual(run('authorization', scope, 0, partner, now + 8000), { version: 3 });
  denied(() => open().restore(owner, record, now + 8000), 403);
  denied(() => run('evidence', { grantId }, 0, owner, now + 8000), 403);
  assert.deepEqual(run('evidence', { grantId: fresh.grantId }, 0, owner, now + 8000), {
    items: [],
  });
});

test('复核期限以最后一次实际开课为准，满十二个月拒绝旧授权的读取、新课及恢复', (t) => {
  const { run, assessed, open } = fixture(t);
  const { record, op } = assessed();
  const { grantId } = record;
  const expiry = Date.parse('2028-01-03T09:30:01+08:00');
  assert.deepEqual(run('evidence', { grantId }, 0, owner, expiry - 1), {
    items: [{ sessionId: record.sessionId, answers }],
  });
  denied(() => run('evidence', { grantId }, 0, owner, expiry), 403);
  denied(() => run('posttest', record, 0, owner, expiry, op), 403);
  assert.deepEqual(run('consents', {}, 0, owner, expiry), { items: [] });
  denied(
    () =>
      run('start', { ...lesson, activityId: 'expired', learnerRefs: ['P01'] }, 0, owner, expiry),
    403,
  );
  denied(() => open().restore(owner, record, expiry), 403);
});

test('开课重放只产生一课；重复编号变更内容、旧教案版本和同组重复课次均被拒绝', (t) => {
  const { run, db } = fixture(t);
  const op = crypto.randomUUID();
  denied(() => run('start', { ...lesson, planVersion: 2 }), 409);
  const first = run('start', lesson, 0, owner, now, op) as OrgSession;
  assert.deepEqual(run('start', lesson, 0, owner, now + 500, op), first);
  denied(() => run('start', { ...lesson, activityId: 'other' }, 0, owner, now + 500, op), 409);
  denied(() => run('start', lesson, 0, partner), 409);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM org_classes').get()!.n, 1);
  const second = run('start', lesson, 0, otherGroup) as OrgSession;
  assert.notEqual(second.sessionId, first.sessionId);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM org_activities').get()!.n, 1);
});

test('四人轮值、暂停和重开沿用同一课次，锁屏时隔离历史与成人表单，清理隐藏教案', (t) => {
  const { run, transition, classroom } = fixture(t);
  const previous = run('start', { ...lesson, activityId: 'other' }) as OrgSession;
  const first = run('start', lesson) as OrgSession;
  let active = transition(first, 'confirm');
  assert.equal(classroom.locked(owner), first.sessionId);
  for (let turn = 1; turn < 4; turn++) {
    active = transition(active, 'rotate', now + turn * 1000);
    assert.equal(active.turn, turn);
  }
  const pause = transition(active, 'pause', now + 8000);
  assert.equal(pause.elapsedMs, 8000);
  assert.equal(pause.runningSince, null);
  assert.deepEqual(run('sessions', {}), { sessions: [pause] });
  denied(() => run('session', { sessionId: previous.sessionId }), 403);
  denied(() => run('consent', permit), 403);
  denied(() => run('consents', {}), 403);
  denied(() => transition(pause, 'rotate'), 409);
  denied(() => transition(pause, 'clean'), 409);
  denied(() => transition(pause, 'finish'), 403);
  const resumed = transition(pause, 'resume', now + 20_000);
  assert.equal(resumed.sessionId, first.sessionId);
  const closed = transition(resumed, 'finish', now + 25_000, lesson.pin);
  assert.equal(closed.elapsedMs, 13_000);
  assert.equal(classroom.locked(owner), undefined);
  const cleaned = transition(closed, 'clean', now + 26_000);
  assert.equal(cleaned.phase, 'cleaned');
  assert.equal(cleaned.steps, undefined);
  assert.deepEqual(run('sessions', {}), { sessions: [previous] });
  denied(() => transition(cleaned, 'confirm'), 409);
});

test('成人锁连续五次失败后即使重开课堂也必须等满十分钟', (t) => {
  const { run, transition, open } = fixture(t);
  const active = transition(run('start', lesson) as OrgSession, 'confirm');
  for (let i = 1; i <= 5; i++)
    denied(() => transition(active, 'finish', now, '111111'), i === 5 ? 429 : 403);
  const command = { sessionId: active.sessionId, command: 'finish', pin: lesson.pin };
  denied(
    () =>
      open().execute('advance', command, owner, crypto.randomUUID(), active.version, now + 599_999),
    429,
  );
  const closed = open().execute(
    'advance',
    command,
    owner,
    crypto.randomUUID(),
    active.version,
    now + 600_000,
  ) as OrgSession;
  assert.equal(closed.phase, 'closed');
});
