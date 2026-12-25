import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('CourseView unifies zero-login story class and 20-30 min lesson prep with compact chrome', () => {
  assert.match(courseView, /上故事课/);
  assert.match(courseView, /20–30 分钟备课/);
  assert.match(courseView, /LessonSetupPanel/);
  assert.match(courseView, /LessonPreviewPanel/);
  assert.match(courseView, /LessonPlanPanel/);
  assert.match(courseView, /StoryStage/);
  assert.doesNotMatch(courseView, /show-page-header/);
  assert.doesNotMatch(courseView, /教师助手/);
  assert.doesNotMatch(courseView, /adultCode|AdultUnlockModal|type="password"/);
});

test('LessonSetupPanel keeps single-screen story input and primary CTA without removed ballot/ideas chrome', () => {
  assert.equal(existsSync(new URL('../src/course/StoryBallot.vue', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/course/storyIdeas.ts', import.meta.url)), false);
  assert.match(setupPanel, /GRADE_BAND_OPTIONS/);
  assert.match(setupPanel, /SAMPLE_CATALOG/);
  assert.match(setupPanel, /BUILT_IN_PHOTOS/);
  assert.match(setupPanel, /生成英文故事和词卡/);
  assert.doesNotMatch(setupPanel, /StoryBallot|故事灵感盒|讲故事分工/);
  assert.match(previewPanel, /v-if="props\.aiImageEnabled"/);
  assert.doesNotMatch(previewPanel, /type="checkbox"/);
  assert.doesNotMatch(planPanel, /<style scoped>/);
  assert.match(planPanel, /localTemplate/);
  assert.match(planPanel, /window\.print/);
});
