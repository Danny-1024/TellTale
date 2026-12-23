import assert from 'node:assert/strict';
import test from 'node:test';
import { HOME_LINKS, resolveAppPath } from '../src/entry/routes';

test('精简路由只保留核心公开与公益入口，未知路径回到首页', () => {
  assert.equal(resolveAppPath(HOME_LINKS.course), '/course');
  assert.equal(resolveAppPath(HOME_LINKS.plan), '/course');
  assert.equal(resolveAppPath(HOME_LINKS.demo), '/course');
  assert.equal(resolveAppPath(HOME_LINKS.impact), '/impact');
  assert.equal(resolveAppPath('/guide/'), '/guide');
  assert.equal(resolveAppPath('/about'), '/about');
  assert.equal(resolveAppPath('/privacy'), '/privacy');
  assert.equal(resolveAppPath('/family'), '/');
  assert.equal(resolveAppPath('/shared'), '/');
  assert.equal(resolveAppPath('/missing'), '/');
});
