import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBook } from '@telltale/contracts';
import { createLibrary, parkBook, clips } from '../src/pages/teach/library';
test('已备故事仅复用逐字对应的英语，换版本和课次均隔离', () => {
  const book = validateBook(parkBook(), 2);
  const library = createLibrary();
  const assets = library.assets('a', 1);
  assert.equal(clips(book, assets).filter(Boolean).length, 5);
  book.lines[0]!.en = 'We see a little bird.';
  assert.equal(clips(book, assets)[0], '');
  assets.audio[0] = 'test';
  assert.equal(clips(book, library.assets('a', 1))[0], 'test');
  assert.equal(clips(book, library.assets('b', 1))[0], '');
  assert.equal(clips(book, library.assets('a', 2))[0], '');
  library.dispose();
});
