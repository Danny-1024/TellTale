import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('legacy desk.css, StoryReader.vue, and StoryGames.vue are removed', () => {
  assert.equal(existsSync(new URL('../src/pages/teach/desk.css', import.meta.url)), false);
  assert.equal(
    existsSync(new URL('../src/pages/teach/reader/StoryReader.vue', import.meta.url)),
    false,
  );
  assert.equal(
    existsSync(new URL('../src/pages/teach/reader/StoryGames.vue', import.meta.url)),
    false,
  );
});

test('VolunteerPanel and AdminPanel adopt WorkspaceShell', () => {
  const volunteer = readFileSync(
    new URL('../src/pages/teach/VolunteerPanel.vue', import.meta.url),
    'utf8',
  );
  const admin = readFileSync(new URL('../src/pages/teach/AdminPanel.vue', import.meta.url), 'utf8');
  assert.match(volunteer, /WorkspaceShell/);
  assert.match(volunteer, /UiStepper/);
  assert.match(admin, /WorkspaceShell/);
});

test('Classroom delegates directly to unified OrgStoryStage', () => {
  const classroom = readFileSync(
    new URL('../src/pages/teach/Classroom.vue', import.meta.url),
    'utf8',
  );
  assert.match(classroom, /OrgStoryStage/);
  assert.doesNotMatch(classroom, /StoryReader/);
});

test('AccessPanel auto-detects TI- invites and provides no-account entries', () => {
  const access = readFileSync(
    new URL('../src/pages/teach/AccessPanel.vue', import.meta.url),
    'utf8',
  );
  assert.match(access, /ti-/i);
  assert.match(access, /\/course\?mode=custom/);
  assert.match(access, /\/offline\//);
});

test('BookStudio uses 3-step UiStepper and RecordPanel uses UiSegmented', () => {
  const studio = readFileSync(
    new URL('../src/pages/teach/BookStudio.vue', import.meta.url),
    'utf8',
  );
  const record = readFileSync(
    new URL('../src/pages/teach/impact/RecordPanel.vue', import.meta.url),
    'utf8',
  );
  assert.match(studio, /UiStepper/);
  assert.match(record, /UiSegmented/);
});
