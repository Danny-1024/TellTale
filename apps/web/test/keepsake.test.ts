import test from 'node:test';
import assert from 'node:assert/strict';
import { score, change, storySheets } from '../src/pages/teach/impact/personal';
test('个人报告不将未到期、空白、缺测、辅助视作零分', () => {
  for (const v of ['', 'm0000', '10a01', '1001', '000000']) {
    assert.equal(score(v), null);
    assert.equal(change(v, '11110'), '未配对 / N/A');
    assert.equal(change('10000', v), '未配对 / N/A');
  }
  assert.equal(score('00000'), 0);
  assert.equal(change('10000', '11110'), '+3');
  assert.equal(change('11111', '10000'), '-4');
});
test('个人故事长标题与五个双语段不缩字、不拆段，页内高度可容纳', () => {
  const story = {
    title: 'W'.repeat(180),
    titleZh: '星'.repeat(40),
    lines: Array.from('ABCDE', (end) => ({
      en: 'W'.repeat(179) + end,
      zh: '风'.repeat(99) + end,
    })),
  };
  const pages = storySheets(story, (s, px) => s.length * px);
  assert.ok(pages.length > 1);
  for (const sheet of pages) {
    assert.ok(sheet.reduce((sum, pair) => sum + pair.height, 0) <= 1370);
    for (const { first, second } of sheet)
      for (const part of [first, second])
        assert.ok(part.rows.every((row) => row.length * part.px <= 1036));
  }
  const [heading, ...lines] = pages.flat();
  assert.equal(heading?.first.rows.join(''), story.titleZh);
  assert.equal(heading?.second.rows.join(''), story.title);
  assert.deepEqual(
    lines.map(({ first, second }) => ({ en: first.rows.join(''), zh: second.rows.join('') })),
    story.lines,
  );
});
