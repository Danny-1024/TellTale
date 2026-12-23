import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const classroomIndex = readFileSync(new URL('../src/classroom/index.ts', import.meta.url), 'utf8');
const storyStage = readFileSync(
  new URL('../src/classroom/StoryStage.vue', import.meta.url),
  'utf8',
);
const stageTopBar = readFileSync(
  new URL('../src/classroom/StageTopBar.vue', import.meta.url),
  'utf8',
);

test('src/classroom/index.ts exports zero-PIN storybook engine components', () => {
  for (const name of [
    'ClassroomRestCard',
    'OrgGameArena',
    'StageTopBar',
    'StorySpread',
    'StoryStage',
  ]) {
    assert.match(classroomIndex, new RegExp(`export\\s*\\{\\s*default\\s+as\\s+${name}\\s*\\}`));
  }
  assert.doesNotMatch(classroomIndex, /AdultUnlockModal/);
});

test('StoryStage runs reading -> 3 mini-games -> picture book without any lock PIN', () => {
  assert.match(storyStage, /StorySpread/);
  assert.match(storyStage, /OrgGameArena/);
  assert.match(storyStage, /renderBook/);
  assert.match(storyStage, /保存小绘本图片/);
  assert.match(storyStage, /用 1 分钟登记本节课/);
  assert.doesNotMatch(storyStage, /adultCode|AdultUnlockModal|6 位口令/);
  assert.doesNotMatch(stageTopBar, /name="lock"/);
});
