import assert from 'node:assert/strict';
import test from 'node:test';
import { HOME_LINKS, resolveAppPath } from '../src/entry/routes';
import { courseEntry } from '../src/course/experience';

test('访客示范与临时课堂隔离，旧家庭和分享地址可直接打开', () => {
  assert.equal(resolveAppPath(HOME_LINKS.demo), '/demo');
  assert.equal(resolveAppPath(HOME_LINKS.workspace), '/teach');
  assert.equal(resolveAppPath('/demo/'), '/demo');
  assert.equal(resolveAppPath(HOME_LINKS.family), '/family');
  assert.equal(resolveAppPath('/shared#example'), '/shared');
  assert.equal(resolveAppPath('/course?sample=park-morning'), '/course');
});
test('志愿者从首页直达自编课准备', () => {
  const link = new URL(HOME_LINKS.teach, 'http://localhost');
  assert.equal(resolveAppPath(link.pathname), '/course');
  assert.deepEqual(courseEntry(Object.fromEntries(link.searchParams)), {
    chosen: 'custom',
    sampleId: null,
  });
});
