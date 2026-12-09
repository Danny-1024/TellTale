import assert from 'node:assert/strict';
import test from 'node:test';
import {
  band,
  localDerivative,
  photoCredit,
  pixelChunksOnly,
  type PhotoEntry,
} from '../src/pages/teach/print/photo';

const entry: PhotoEntry = {
  title: 'A Bird',
  titleZh: '小鸟',
  theme: '自然',
  gradeBand: band(2),
  owner: '合成样例',
  words: 'bird, tree',
  background: '小鸟停在树上。',
  lesson: '小鸟与树',
  question: '你看到了什么？',
  permit: 'TEST-A',
};
test('权属、分级、适龄和本课授权通过才提供画面来源，授权代号不进入绘本', () => {
  assert.equal(photoCredit(entry, 1, true), '合成样例 · 小鸟 / A Bird');
  assert.throws(() => photoCredit(entry, 2, false));
  assert.throws(() => photoCredit(entry, 3, true));
  for (const diff of [
    { permit: '' },
    { owner: '未核实' },
    { theme: '未知' },
    { lesson: '' },
    { background: '我叫小明' },
    { question: '电话 123456789' },
  ]) {
    assert.throws(() => photoCredit({ ...entry, ...diff }, 2, true));
  }
});
test('衍生图拒绝定位、EXIF、文本和附加数据', () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
  );
  assert.ok(pixelChunksOnly(png));
  for (const name of ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'oFFs']) {
    const chunk = Buffer.alloc(15);
    chunk.writeUInt32BE(3);
    chunk.write(name + 'GPS', 4);
    assert.equal(
      pixelChunksOnly(Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)])),
      false,
    );
  }
  assert.equal(pixelChunksOnly(png.subarray(0, -1)), false);
  assert.equal(pixelChunksOnly(Buffer.concat([png, Buffer.from('GPS')])), false);
});
test('伪造 MIME 和非图片在解码前拒绝', async () => {
  for (const type of ['image/jpeg', 'image/png', 'image/svg+xml']) {
    await assert.rejects(localDerivative(new Blob(['<svg></svg>'], { type })), /JPEG/);
  }
});
