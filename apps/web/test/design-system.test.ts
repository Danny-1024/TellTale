import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const themeCss = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');
const uiIndex = readFileSync(new URL('../src/ui/index.ts', import.meta.url), 'utf8');
const familyPage = readFileSync(new URL('../src/pages/FamilyPage.vue', import.meta.url), 'utf8');

function extractTokens(css: string): Map<string, string> {
  const map = new Map<string, string>();
  const matches = css.matchAll(/(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g);
  for (const match of matches) {
    if (match[1] && match[2]) map.set(match[1], match[2].toLowerCase());
  }
  return map;
}

function luminance(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = parseInt(hex.slice(2 * i + 1, 2 * i + 3), 16) / 255;
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + weight * linear;
  }, 0);
}

function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)];
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('theme.css uses Tailwind v4 + Nunito fonts with all legacy CSS removed', () => {
  assert.match(themeCss, /@import\s+'tailwindcss';/);
  assert.match(themeCss, /Nunito-700\.ttf/);
  assert.match(themeCss, /Nunito-800\.ttf/);
  assert.doesNotMatch(themeCss, /@layer\s+legacy/);
  assert.doesNotMatch(themeCss, /course\/style\.css/);
  assert.equal(existsSync(new URL('../src/course/style.css', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/pages/SitePage.vue', import.meta.url)), false);
  assert.match(familyPage, /PublicShell/);
  assert.match(familyPage, /UiTabs/);
  assert.doesNotMatch(familyPage, /<style\s+scoped>/);
});

test('theme.css color tokens meet WCAG AA contrast requirements', () => {
  const tokens = extractTokens(themeCss);
  const req = (name: string) => {
    const value = tokens.get(name);
    assert.ok(value, `Missing token ${name}`);
    return value;
  };

  assert.ok(contrast(req('--color-ink'), req('--color-paper')) >= 4.5);
  assert.ok(contrast(req('--color-ink'), req('--color-surface')) >= 4.5);
  assert.ok(contrast(req('--color-ink'), req('--color-mint')) >= 4.5);
  assert.ok(contrast(req('--color-ink-muted'), req('--color-paper')) >= 4.5);
  assert.ok(contrast('#ffffff', req('--color-forest')) >= 4.5);
  assert.ok(contrast(req('--color-terracotta-deep'), req('--color-paper')) >= 4.5);
  assert.ok(contrast(req('--color-danger'), req('--color-danger-soft')) >= 4.5);
  assert.ok(contrast(req('--color-focus'), req('--color-paper')) >= 3.0);
  assert.ok(contrast(req('--color-border-strong'), req('--color-surface')) >= 3.0);
});

test('src/ui/index.ts exports all 12 core UI primitives', () => {
  const expected = [
    'UiAlert',
    'UiBadge',
    'UiButton',
    'UiCard',
    'UiDrawer',
    'UiEmptyState',
    'UiField',
    'UiIcon',
    'UiModal',
    'UiSegmented',
    'UiStepper',
    'UiTabs',
  ];
  for (const name of expected) {
    assert.match(uiIndex, new RegExp(`export\\s*\\{\\s*default\\s+as\\s+${name}\\s*\\}`));
  }
});
