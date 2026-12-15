import { createMemoryHistory, createRouter } from 'vue-router';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { english, switchLanguage } from '../src/entry/public-language';
import { resolveAppPath } from '../src/entry/routes';
import { demoLessons, demoSteps } from '../src/pages/demo-lessons';
import { rounds } from '../src/pages/teach/reader/rounds';
import type { ReviewContent } from '@telltale/contracts';

test('官网和演示切换语言保留章节、路径、查询与已选步骤，不影响教学和家庭入口', () => {
  for (const path of ['/', '/about', '/demo', '/privacy', '/guide', '/zh', '/en']) {
    const hash = '#origin';
    const query = { lesson: 'park-morning' };
    const next = switchLanguage(path, query, hash);
    assert.equal(english(next.path, next.query), !english(path, query));
    assert.equal(next.query.lesson, query.lesson);
    assert.equal(next.hash, hash);
    assert.equal(resolveAppPath(next.path), next.path);
    assert.equal(switchLanguage(next.path, next.query, hash).path, path);
  }
  for (const p of ['/course', '/family', '/teach', '/shared'])
    assert.equal(english(p, { lang: 'en' }), false);
});
test('两个演示故事的句、词与音画逐一匹配真实预制课程，跳步到游戏也能正确出题', async () => {
  const worker = await import(new URL('../../worker/src/content.ts', import.meta.url).href);
  assert.equal(demoLessons.length, 2);
  assert.equal(demoSteps.length, 6);
  assert.equal(
    demoSteps.reduce((n, s) => n + s[2], 10),
    180,
  );
  for (const { id, book, pages, words } of demoLessons) {
    const { lesson }: ReviewContent = worker.sampleContent(id);
    assert.deepEqual(
      pages.map(({ en, zh, imageUrl, audioUrl }) => ({ en, zh, imageUrl, audioUrl })),
      lesson.sentences.map(({ en, zh, imageUrl, audioUrl }) => ({ en, zh, imageUrl, audioUrl })),
    );
    assert.deepEqual(
      words,
      lesson.words.map(({ word, meaning, imageUrl, audioUrl }) => ({
        word,
        meaning,
        imageUrl,
        audioUrl,
      })),
    );
    for (const item of [...pages, ...words]) {
      for (const url of [item.imageUrl, item.audioUrl]) {
        assert.match(url, /^\/(samples|spots)\/[a-z0-9/-]+\.(svg|mp3)$/);
        assert.ok(statSync(new URL('../public' + url, import.meta.url)).size > 0);
      }
    }
    assert.equal(book.lines.length, pages.length);
    assert.equal(book.words.length, 5);
    const game = rounds(book);
    assert.equal(game.blank.replace('____', game.original), book.lines[game.last.line]?.en);
    assert.equal(game.endings.filter((w) => w === game.last.en).length, 1);
  }
});
test('Vue Router 实际切换首页别名不丢失当前章节', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', alias: ['/zh', '/en'], component: {} }],
  });
  await router.push('/en#growth');
  await router.push(switchLanguage('/en', {}, '#growth'));
  assert.equal(router.currentRoute.value.fullPath, '/zh#growth');
});
