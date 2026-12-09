import assert from 'node:assert/strict';
import test from 'node:test';
import { checkNarrative, sampleBook, validateBook } from '../packages/contracts/src/storybook.ts';

test('成人整理的生活经历可保留食物、亲属和手艺，规范空白并拒绝过短或超长输入', () => {
  const cake = '我和奶奶做红桃粿。我用木头模具压出花纹。';
  assert.equal(checkNarrative('  ' + cake + '\n'), cake);
  assert.equal(checkNarrative('大家在公园里  \n  观察小鸟。'), '大家在公园里 观察小鸟。');
  assert.equal(checkNarrative('花'.repeat(300)).length, 300);
  assert.throws(() => checkNarrative('花'.repeat(301)), /300/);
  assert.throws(() => checkNarrative('花\u200b花'), /补充/);
});

test('本地拒绝可识别的故事、标题、译文、词卡和文化卡，不在错误中回显内容', () => {
  for (const source of [
    '我叫测试甲，今天在看书。',
    '在测试小\u200b 学二年级一班学习。',
    '我住在测试街道。',
    '就在测试路１２３号。',
    '请找我 ００１\u200b－００２—００３',
    '请给test@example.invalid写信。',
    'My name is Test and I like birds.',
  ]) {
    assert.throws(
      () => checkNarrative(source),
      (e: unknown) =>
        e instanceof Error && e.message.includes('身份') && !e.message.includes(source),
    );
  }
  const base = sampleBook('cake');
  assert.throws(() => validateBook({ ...base, title: 'Our School' }, 2), /英文标题.*身份/);
  base.lines[0]!.zh = '就在测试小学。';
  assert.throws(() => validateBook(base, 2), /第1句.*身份/);
  const other = sampleBook('cake');
  other.words[1]!.example = 'My wooden school desk.';
  assert.throws(() => validateBook(other, 2), /第2张词卡例句.*身份/);
  assert.throws(
    () =>
      validateBook(
        { ...base, ...sampleBook('cake'), culture: { ...base.culture, source: '联系我获取信息' } },
        2,
      ),
    /核实来源.*身份/,
  );
});

test('1至6年级分别检查8、12、16词边界并准确定位，拒绝无效年级', () => {
  const book = sampleBook('cake');
  for (const [grade, limit] of [8, 8, 12, 12, 16, 16].entries()) {
    const line = book.lines[0]!;
    line.en = 'Grandma and I make red peach cakes' + ' today'.repeat(limit - 7) + '.';
    assert.equal(validateBook(book, grade + 1).lines[0]!.en, line.en);
    line.en = 'Today ' + line.en;
    assert.throws(
      () => validateBook(book, grade + 1),
      new RegExp('第1句超过' + limit + '个英文词'),
    );
  }
  for (const grade of [0, 1.5, 7, Number.NaN])
    assert.throws(() => validateBook(book, grade), /年级/);
  book.lines[0]!.en = 'Grandma and I make red peach cakes today-now.';
  assert.throws(() => validateBook(book, 2), /第1句超过8/);
});

test('一页一句、5张词卡与文化卡均受约束，拒绝注入未经验证的题目和答案', () => {
  const book = sampleBook('cake');
  for (const lines of [book.lines.slice(1), book.lines.concat(book.lines)]) {
    assert.throws(() => validateBook({ ...book, lines }, 2), /3至5/);
  }
  assert.throws(() => validateBook({ ...book, words: book.words.slice(1) }, 2), /5张/);
  assert.throws(
    () => validateBook({ ...book, culture: { ...book.culture, source: '  ' } }, 2),
    /核实来源/,
  );
  assert.throws(() => validateBook({ ...book, answers: ['wrong'] }, 2), /格式/);
  book.lines[1]!.zh = 'only English';
  assert.throws(() => validateBook(book, 2), /第2句.*中文/);
  book.lines[1]!.en = 'I use a wooden mold. We press it.';
  assert.throws(() => validateBook(book, 2), /第2句.*一句/);
});

test('两份预置内容的每张词卡都能唯一还原原句，释义不重复且无外部答案', () => {
  for (const kind of ['cake', 'bird'] as const) {
    const book = sampleBook(kind);
    assert.deepEqual(validateBook(book, 1), book);
    for (const card of book.words) {
      const source = book.lines[card.line]!.en;
      const blank = source.replace(/[A-Za-z]+(?:[-'][A-Za-z]+)*/gu, (w) =>
        w.toLowerCase() === card.en ? '____' : w,
      );
      assert.equal(blank.split('____').length, 2);
      const valid = book.words.filter(
        (w) => blank.replace('____', w.en).toLowerCase() === source.toLowerCase(),
      );
      assert.deepEqual(valid, [card]);
    }
    book.words[1]!.zh = book.words[0]!.zh + '。';
    assert.throws(() => validateBook(book, 1), /释义不能重复/);
  }
});

test('拒绝词卡错句、同词多义、无效重点词、无词例句、歧义填空及子串匹配', () => {
  const book = sampleBook('bird');
  for (const focus of [
    ['bird'],
    ['bird', 'sing', 'tree', 'wind'],
    ['tree', 'Tree'],
    ['tree', 'leaf'],
  ])
    assert.throws(() => validateBook({ ...book, focus }, 1), /重点词/);
  assert.deepEqual(validateBook({ ...book, focus: ['Tree', 'sing'] }, 1).focus, ['tree', 'sing']);
  const wrong = (patch: Partial<(typeof book.words)[number]>) =>
    validateBook({ ...book, words: [{ ...book.words[0]!, ...patch }, ...book.words.slice(1)] }, 1);
  assert.throws(() => wrong({ line: 99 }), /请选择正文/);
  assert.throws(() => wrong({ line: 1 }), /完整出现一次/);
  assert.throws(() => wrong({ en: 'Tree', example: 'A tree.' }), /目标词不能重复/);
  assert.throws(() => wrong({ example: 'I see a bluebird.' }), /缺少/);
  for (const en of [
    'A bluebird sits in a tree.',
    'A bird-like shape on a tree.',
    'A bird sees a bird in a tree.',
  ]) {
    book.lines[0]!.en = en;
    assert.throws(() => validateBook(book, 1), /完整出现一次/);
  }
});
