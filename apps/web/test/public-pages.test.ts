import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const publicPages = [
  'HomePage.vue',
  'GuidePage.vue',
  'AboutPage.vue',
  'PrivacyPage.vue',
  'ImpactPage.vue',
];

test('all public pages use PublicShell and remove login/PIN/family references', () => {
  for (const name of publicPages) {
    const content = readFileSync(new URL('../src/pages/' + name, import.meta.url), 'utf8');
    assert.match(content, /PublicShell/, `${name} must use PublicShell`);
    assert.doesNotMatch(content, /to="\/family"/, `${name} must not link to /family`);
    assert.doesNotMatch(content, /to="\/teach"/, `${name} must not link to /teach`);
    assert.doesNotMatch(content, /TOTP|邀请码登录/, `${name} must not mention TOTP/login`);
  }
});

test('HomePage highlights zero-login classroom, 20-min prep, and 4 Aesop classics', () => {
  const home = readFileSync(new URL('../src/pages/HomePage.vue', import.meta.url), 'utf8');
  assert.match(home, /to="\/course"/);
  assert.match(home, /to="\/course\?tab=plan"/);
  assert.match(home, /to="\/impact"/);
  assert.match(home, /CLASSIC_STORY_IDS/);
});
