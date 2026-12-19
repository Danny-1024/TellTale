import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileStyle } from 'vue/compiler-sfc';

const source = readFileSync(new URL('../src/course/style.css', import.meta.url), 'utf8');
const style = compileStyle({ source, filename: 'style.css', id: 'learning' });

// 用实际 Vue 样式编译器校对规则顺序。真实缩放、焦点和软键盘仍需按设备验收。
test('横屏和高倍缩放时，儿童课堂最后应用整页滚动规则', () => {
  assert.equal(style.errors.length, 0);
  const root = style.rawResult?.root;
  assert(root);
  const actual = new Map<string, string>();
  root.walkRules((rule) => {
    if (
      !['.child-course', '.child-course .content', '.child-course .learning-footer'].includes(
        rule.selector,
      )
    )
      return;
    const parent = rule.parent;
    if (parent?.type === 'atrule' && !parent.params.includes('max-height')) return;
    rule.walkDecls((item) => {
      actual.set(rule.selector + ' ' + item.prop, item.value);
    });
  });
  assert.equal(actual.get('.child-course height'), 'auto');
  assert.equal(actual.get('.child-course overflow'), 'visible');
  assert.equal(actual.get('.child-course .content overflow'), 'visible');
  assert.equal(actual.get('.child-course .content overflow-y'), 'visible');
  assert.equal(actual.get('.child-course .content flex'), 'none');
  assert.equal(actual.get('.child-course .learning-footer position'), 'static');
});

// 验证采用的实际儿童主题色，而非根据颜色名称推断可读性。
test('儿童课堂正文、主按钮、支持区域、控件边线和焦点对比度符合约定', () => {
  const values = new Map<string, string>();
  style.rawResult?.root.walkRules((rule) => {
    if (!['.child-course', '.child-course :focus-visible'].includes(rule.selector)) return;
    rule.walkDecls((d) => {
      values.set(d.prop, d.value);
    });
  });
  const luminance = (hex: string) => {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const s = parseInt(hex.slice(2 * i + 1, 2 * i + 3), 16) / 255;
      return sum + weight * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
    }, 0);
  };
  const contrast = (a: string, b: string) => {
    const pair = [a, b].map((value) => luminance(values.get(value) ?? value));
    return (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
  };
  assert(contrast('--ink', 'background') >= 4.5);
  assert(contrast('--ink', '--mint') >= 4.5);
  assert(contrast('--blue', '#ffffff') >= 4.5);
  assert(contrast('--control-border', 'background') >= 3);
  assert(contrast(values.get('outline')?.split(' ').at(-1) ?? '', 'background') >= 3);
});
