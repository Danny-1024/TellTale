import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  BUILT_IN_PHOTOS,
  buildSampleLesson,
  SAMPLE_CATALOG,
  SAMPLE_IDS,
} from '../src/course/sampleCatalog';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

test('十本示范故事标识唯一且所有静态资源真实存在', () => {
  assert.equal(SAMPLE_CATALOG.length, 10);
  assert.deepEqual(
    SAMPLE_CATALOG.map((item) => item.id),
    [...SAMPLE_IDS],
  );
  assert.equal(new Set(SAMPLE_CATALOG.map((item) => item.title)).size, 10);

  for (const sample of SAMPLE_CATALOG) {
    const lesson = buildSampleLesson(sample.id, '1-2');
    assert.equal(lesson.sentences.length, 5);
    assert.equal(lesson.words.length, 5);
    assert.ok(existsSync(path.join(publicDir, lesson.coverIllustration)));
    for (const s of lesson.sentences) {
      assert.ok(s.audioUrl && existsSync(path.join(publicDir, s.audioUrl)));
      assert.ok(s.illustration && existsSync(path.join(publicDir, s.illustration)));
    }
    for (const w of lesson.words) {
      assert.ok(w.audioUrl && existsSync(path.join(publicDir, w.audioUrl)));
      assert.ok(w.illustration && existsSync(path.join(publicDir, w.illustration)));
    }
  }
});

test('内置示例图均存在于 public 目录中', () => {
  assert.ok(BUILT_IN_PHOTOS.length >= 4);
  for (const photo of BUILT_IN_PHOTOS) {
    assert.ok(existsSync(path.join(publicDir, photo.url)), `Missing ${photo.url}`);
  }
});
