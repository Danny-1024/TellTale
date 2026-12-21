import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');

function extractTokens(css: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of css.matchAll(/(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    if (match[1] && match[2]) map.set(match[1], match[2].toLowerCase());
  }
  return map;
}

function luminance(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = parseInt(hex.slice(2 * i + 1, 2 * i + 3), 16) / 255;
    return (
      sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}

function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)];
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('横屏和高倍缩放时，统一儿童课堂舞台保留整页滚动规则', () => {
  const mediaMatch = source.match(/@media\s*\(max-height:\s*540px\)\s*\{([\s\S]*?)\n\s*\}/);
  assert.ok(mediaMatch?.[1], 'Missing @media (max-height: 540px) block');
  const block = mediaMatch[1];
  assert.match(block, /\.tt-child-stage/);
  assert.match(block, /height:\s*auto/);
  assert.match(block, /overflow:\s*visible/);
  assert.match(block, /overflow-y:\s*visible/);
});

test('统一主题正文、主按钮、支持区域、控件边线和焦点对比度符合约定', () => {
  const tokens = extractTokens(source);
  const req = (name: string) => {
    const value = tokens.get(name);
    assert.ok(value, `Missing token ${name}`);
    return value;
  };

  assert.ok(contrast(req('--color-ink'), req('--color-paper')) >= 4.5);
  assert.ok(contrast(req('--color-ink'), req('--color-mint')) >= 4.5);
  assert.ok(contrast('#ffffff', req('--color-forest')) >= 4.5);
  assert.ok(contrast(req('--color-border-strong'), req('--color-surface')) >= 3);
  assert.ok(contrast(req('--color-focus'), req('--color-paper')) >= 3);
});
