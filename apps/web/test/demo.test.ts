import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import type { ReviewContent } from '@telltale/contracts';
import { demoPages, demoWords } from '../src/pages/demo';

test('公开示范的句子、词卡和素材与公园原课逐项一致，图片与预录语音全部在本地', async () => {
  // 只在测试时加载 Worker 生成的课程，不把服务端依赖引入 Web 构建。
  const content = await import(new URL('../../worker/src/content.ts', import.meta.url).href);
  const { lesson }: ReviewContent = content.sampleContent('park-morning');
  assert.deepEqual(
    demoPages.map(({ en, zh, imageUrl, audioUrl }) => ({ en, zh, imageUrl, audioUrl })),
    lesson.sentences.map(({ en, zh, imageUrl, audioUrl }) => ({ en, zh, imageUrl, audioUrl })),
  );
  assert.deepEqual(
    demoWords,
    lesson.words.map(({ word, meaning, imageUrl, audioUrl }) => ({
      word,
      meaning,
      imageUrl,
      audioUrl,
    })),
  );
  for (const item of [...demoPages, ...demoWords]) {
    for (const path of [item.imageUrl, item.audioUrl]) {
      assert.match(path, /^\/(samples|spots)\/[a-z\d/-]+\.(svg|mp3)$/);
      assert(statSync(new URL('../public' + path, import.meta.url)).size > 0, path);
    }
  }
});

test('点词保留大小写、空格和标点，五张词卡全部可达', () => {
  const seen = new Set();
  for (const page of demoPages) {
    assert.equal(page.parts.map((part) => part.text).join(''), page.en);
    for (const part of page.parts) {
      if (!part.card) continue;
      assert.equal(part.card.word, part.text.toLowerCase());
      seen.add(part.card.word);
    }
  }
  assert.deepEqual(seen, new Set(['mom', 'park', 'dog', 'ball', 'tail']));
});
