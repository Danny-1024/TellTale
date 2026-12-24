import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const courseView = readFileSync(new URL('../src/course/CourseView.vue', import.meta.url), 'utf8');
const setupPanel = readFileSync(
  new URL('../src/course/LessonSetupPanel.vue', import.meta.url),
  'utf8',
);
const previewPanel = readFileSync(
  new URL('../src/course/LessonPreviewPanel.vue', import.meta.url),
  'utf8',
);
const planPanel = readFileSync(
  new URL('../src/course/LessonPlanPanel.vue', import.meta.url),
  'utf8',
);

test('CourseView unifies zero-login story class and 20-min lesson prep', () => {
  assert.match(courseView, /上故事课/);
  assert.match(courseView, /20–30 分钟备课/);
  assert.match(courseView, /LessonSetupPanel/);
  assert.match(courseView, /LessonPreviewPanel/);
  assert.match(courseView, /LessonPlanPanel/);
  assert.match(courseView, /StoryStage/);
  assert.doesNotMatch(courseView, /adultCode|AdultUnlockModal|type="password"/);
});

test('LessonSetupPanel and LessonPreviewPanel avoid review checklists and hide AI image when disabled', () => {
  assert.match(setupPanel, /GRADE_BAND_OPTIONS/);
  assert.match(setupPanel, /SAMPLE_CATALOG/);
  assert.match(setupPanel, /BUILT_IN_PHOTOS/);
  assert.match(previewPanel, /v-if="props\.aiImageEnabled"/);
  assert.doesNotMatch(previewPanel, /type="checkbox"/);
  assert.match(planPanel, /localTemplate/);
  assert.match(planPanel, /window\.print/);
});
