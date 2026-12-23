import test from 'node:test';
import assert from 'node:assert/strict';
import { localImage, paginate, wrap } from '../src/course/book-export';
import { a4Pdf } from '../src/course/pdf';

test('长句保留中文标点、英文单词和超长词尾，折行宽度受控', () => {
  const size = (s: string) =>
    Array.from(s).reduce((w, c) => w + (/\p{Script=Han}/u.test(c) ? 2 : 1), 0);
  for (const text of [
    '我和奶奶做红桃粿。我用木头模具压出花纹。'.repeat(4),
    'We made this beautiful pink cake with a wooden mold and shared it over breakfast.',
    'This is a supercalifragilisticexpialidocious story!',
  ]) {
    const lines = wrap(text, 18, size);
    assert.equal(lines.join('').replaceAll(' ', ''), text.replaceAll(' ', ''));
    assert.ok(lines.every((line) => size(line) <= 18 && line.trim()));
  }
  assert.deepEqual(wrap('one two three', 7, size), ['one two', 'three']);
  assert.deepEqual(wrap('我去公园。', 8, size), ['我去公', '园。']);
  assert.deepEqual(wrap('one two.', 7, size), ['one', 'two.']);
});

test('分段分页不会拆开同一句双语或丢失末尾词表', () => {
  const items = [300, 500, 600, 400, 300].map((height) => ({ height }));
  const sheets = paginate(items, 800);
  assert.deepEqual(
    sheets.map((sheet) => sheet.length),
    [2, 1, 2],
  );
  assert.deepEqual(sheets.flat(), items);
  assert.throws(() => paginate([{ height: 801 }], 800));
});

test('允许同源图、本机 blob 和 base64 data URL，拒绝跨域和脚本 URL', () => {
  const origin = 'http://127.0.0.1:8797';
  assert.equal(localImage('/valley.svg', origin), origin + '/valley.svg');
  assert.equal(localImage('blob:' + origin + '/abc', origin), 'blob:' + origin + '/abc');
  assert.equal(
    localImage('data:image/svg+xml;base64,PHN2Zz4=', origin),
    'data:image/svg+xml;base64,PHN2Zz4=',
  );
  for (const src of [
    '',
    '//other.test/p.png',
    'https://example.org',
    'blob:https://example.org/x',
    'javascript:alert(1)',
    'data:text/html;base64,abc',
  ]) {
    assert.throws(() => localImage(src, origin));
  }
});

test('A4 打印件包含独立的页面资源，二进制偏移可回读，无外部链接', async () => {
  const image = new Blob([new Uint8Array([255, 216, 255, 0, 2, 254, 255, 217])], {
    type: 'image/jpeg',
  });
  const file = a4Pdf([image, image], 1440, 2037);
  assert.equal(file.type, 'application/pdf');
  const raw = Buffer.from(await file.arrayBuffer()).toString('latin1');
  assert.match(raw, /^%PDF-1.4/);
  assert.equal(raw.match(/\/MediaBox \[0 0 595.28 841.89\]/g)?.length, 2);
  assert.match(raw, /\/Kids \[3 0 R 6 0 R\] \/Count 2/);
  assert.doesNotMatch(raw, /https?:|\/URI|\/JavaScript/);
  const xref = Number(raw.match(/startxref\n(\d+)/)?.[1]);
  assert.equal(raw.slice(xref, xref + 4), 'xref');
  const rows = [...raw.matchAll(/^(\d{10}) 00000 n /gm)];
  assert.equal(rows.length, 8);
  for (const [i, row] of rows.entries())
    assert.ok(raw.slice(Number(row[1])).startsWith(`${i + 1} 0 obj\n`));
  assert.throws(() => a4Pdf([], 1440, 2037));
});
