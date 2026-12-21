import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const publicPages = [
  'HomePage.vue',
  'DemoPage.vue',
  'GuidePage.vue',
  'AboutPage.vue',
  'PrivacyPage.vue',
  'SharedPage.vue',
];

test('all public pages use unified PublicShell and drop legacy SitePage/welcome.css', () => {
  assert.equal(existsSync(new URL('../src/pages/welcome.css', import.meta.url)), false);
  for (const name of publicPages) {
    const content = readFileSync(new URL('../src/pages/' + name, import.meta.url), 'utf8');
    assert.match(content, /PublicShell/, `${name} must use PublicShell`);
    assert.doesNotMatch(content, /welcome\.css/, `${name} must not import welcome.css`);
    assert.doesNotMatch(content, /SitePage/, `${name} must not use legacy SitePage`);
  }
});

test('DemoPage unifies interactive story lesson and classic stories bookshelf', () => {
  const demo = readFileSync(new URL('../src/pages/DemoPage.vue', import.meta.url), 'utf8');
  assert.match(demo, /CLASSIC_STORY_IDS/);
  assert.match(demo, /demoLessons/);
  assert.match(demo, /demoSteps/);
  assert.match(demo, /id="classic-stories"/);
  assert.match(demo, /UiStepper/);
  assert.match(demo, /UiTabs/);
});
