import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const classroomIndex = readFileSync(new URL('../src/classroom/index.ts', import.meta.url), 'utf8');
const courseView = readFileSync(new URL('../src/course/CourseView.vue', import.meta.url), 'utf8');
const courseChild = readFileSync(
  new URL('../src/course/CourseChildStage.vue', import.meta.url),
  'utf8',
);
const adultProof = readFileSync(new URL('../src/family/AdultProof.vue', import.meta.url), 'utf8');

test('src/classroom/index.ts exports all 7 unified classroom engine components', () => {
  const expected = [
    'AdultUnlockModal',
    'ClassroomRestCard',
    'OrgGameArena',
    'OrgStoryStage',
    'StageTopBar',
    'StorySpread',
    'TeacherCueDrawer',
  ];
  for (const name of expected) {
    assert.match(classroomIndex, new RegExp(`export\\s*\\{\\s*default\\s+as\\s+${name}\\s*\\}`));
  }
});

test('CourseView is slimmed down and delegates to modular views and StageTopBar', () => {
  const lines = courseView.split('\n').length;
  assert.ok(lines < 400, `CourseView should stay compact, got ${lines} lines`);
  assert.match(courseView, /CoursePrepareView/);
  assert.match(courseView, /CourseChildStage/);
  assert.match(courseView, /CourseSummaryView/);
  assert.match(courseView, /StageTopBar/);
  assert.match(courseView, /UiModal/);
});

test('CourseChildStage reuses unified StorySpread and ClassroomRestCard', () => {
  assert.match(courseChild, /StorySpread/);
  assert.match(courseChild, /ClassroomRestCard/);
});

test('AdultProof keeps ask/cancel API and visibilitychange cleanup', () => {
  assert.match(adultProof, /defineExpose\(\{\s*ask,\s*cancel\s*\}\)/);
  assert.match(adultProof, /visibilitychange/);
});
