import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  sampleBook,
  type OrgMember,
  type OrgPlan,
  type OrgSession,
} from '../packages/contracts/src/index.ts';
import { OrgBooks } from '../apps/worker/src/org-books.ts';

const m: OrgMember = { orgId: 'a', groupId: 'g', role: 'volunteer', memberId: 'one' };
const request = {
  consent: true,
  grade: 2,
  width: 1,
  height: 1,
  rgb: 'AQID',
  metadata: {
    owner: '合成样例',
    permit: 'TEST-A',
    theme: '自然',
    gradeBand: '1–2 年级',
    title: 'Bird',
    titleZh: '鸟',
    words: 'bird, tree',
    background: '小鸟飞上树。',
    lesson: '小鸟和树',
    question: '小鸟在哪里？',
  },
};
function fixture(t: test.TestContext) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sql = {
    exec(query: string, ...values: (string | number | null)[]) {
      const rows = db.prepare(query).all(...values);
      return { toArray: () => rows, one: () => rows[0] };
    },
  } as unknown as SqlStorage;
  const books = new OrgBooks(sql, {});
  const save = (d: unknown, op = crypto.randomUUID()) =>
    books.photos.execute('photo-save', d, m, op, 0);
  return { books, save, db };
}
test('权属与年龄段由服务端校验，仅接受对应大小的 RGB 裸像素，限制每组数量', (t) => {
  const { save, db } = fixture(t);
  for (const patch of [
    { consent: false },
    { grade: 4 },
    { height: 513 },
    { width: 2 },
    { rgb: 'A===' },
    { metadata: { ...request.metadata, permit: '' } },
    { metadata: { ...request.metadata, question: '电话 123456789' } },
    { location: 'gps' },
    { metadata: { ...request.metadata, owner: '未知' } },
  ]) {
    assert.throws(() => save({ ...request, ...patch }));
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM org_photos').get()?.n, 0);
  save({ ...request, width: 512, height: 512, rgb: 'A'.repeat(512 * 512 * 4) });
  for (let i = 1; i < 12; i++) save({ ...request, rgb: Buffer.from([i, 0, 0]).toString('base64') });
  assert.throws(() => save(request), /图库已满/);
});
test('同组可复用，跨组织不可见，重试不重复，撤回清除登记并阻止换代号重放', (t) => {
  const {
    save,
    db,
    books: { photos },
  } = fixture(t);
  const op = crypto.randomUUID();
  const first = save(request, op);
  assert.deepEqual(save(request, op), first);
  assert.deepEqual(save(request), first);
  assert.throws(() => save({ ...request, rgb: 'AgID' }, op));
  assert.equal(photos.pixels({ ...m, memberId: 'two' }, op).rgb, request.rgb);
  assert.throws(() => photos.pixels({ ...m, orgId: 'b' }, op));
  for (const sid of ['first', 'second']) photos.bind(sid, op);
  const revoke = () =>
    photos.execute(
      'photo-revoke',
      { photoId: op },
      { ...m, memberId: 'two' },
      crypto.randomUUID(),
      1,
    );
  assert.deepEqual(revoke(), revoke());
  assert.equal(photos.linked('first'), undefined);
  assert.equal(photos.linked('second'), undefined);
  assert.throws(() => save(request, op));
  assert.throws(() => save({ ...request, metadata: { ...request.metadata, permit: 'OTHER' } }));
  assert.equal(db.prepare('SELECT count(*) AS n FROM org_photos').get()?.n, 0);
  const tombstone = db.prepare('SELECT * FROM org_photo_revoked').get()!;
  for (const key of ['rgb', 'info', 'credit']) assert.ok(!(key in tombstone));
});
test('审核只允许同年龄段看图课绑定，清理单课、撤销审核与全组撤回分别生效', async (t) => {
  const { save, books } = fixture(t);
  const photoId = crypto.randomUUID();
  save(request, photoId);
  const id = crypto.randomUUID();
  const approval = {
    entry: 'picture',
    photoId,
    consent: true,
    pretest: true,
    book: sampleBook('bird'),
  };
  const execute = (action: string, data: object, expected: number, grade = 2) =>
    books.execute(
      action,
      { sessionId: id, ...data },
      m,
      crypto.randomUUID(),
      expected,
      () => ({ sessionId: id, planVersion: 1, phase: 'prepared' }) as OrgSession,
      () => ({ version: 1, grade }) as OrgPlan,
    );
  await assert.rejects(execute('book-approve', { ...approval, entry: 'life' }, 0));
  await assert.rejects(execute('book-approve', approval, 0, 4));
  await execute('book-approve', approval, 0);
  assert.equal(books.photos.linked(id), photoId);
  await execute('book-reset', {}, 1);
  assert.equal(books.photos.linked(id), undefined);
  await execute('book-approve', approval, 2);
  await execute('book-unlink', { photoId }, 3);
  assert.equal(books.photos.linked(id), undefined);
  await execute('book-reset', {}, 3);
  await execute('book-approve', approval, 4);
  books.clear(id);
  assert.equal(books.photos.linked(id), undefined);
  assert.equal(books.photos.pixels(m, photoId).rgb, request.rgb);
  books.photos.execute('photo-revoke', { photoId }, m, crypto.randomUUID(), 1);
  await assert.rejects(execute('book-approve', approval, 0));
});
