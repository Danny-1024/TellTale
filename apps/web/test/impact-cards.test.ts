import assert from 'node:assert/strict';
import test from 'node:test';
import type { ImpactRow } from '@telltale/contracts';
import { canonical, importRows, scoreHint, writableRows } from '../src/pages/teach/impact/cards';

function fixture(ref: string): ImpactRow {
  return {
    ref,
    role: 'partner',
    order: 'none',
    pre: '',
    post: '',
    delayed: '',
    reason: '',
    followId: '',
    due: false,
    options: [],
  };
}

test('纸卡不同题序对应原课词项，缺测和辅助不折算总分', () => {
  assert.equal(canonical('54321=00001'), '10000');
  assert.equal(canonical('３５１２４＝１０１ＡＭ'), '1a1m0');
  assert.equal(scoreHint('11110'), '4 / 5');
  assert.equal(scoreHint('00000'), '0 / 5');
  assert.equal(scoreHint(''), '未录入');
  assert.equal(scoreHint('1a1m0'), '非完整独立作答');
  assert.throws(() => canonical('22134=10000'), /题序/);
  assert.throws(() => canonical('10m0'), /5 位/);
});

test('批量纸卡按授权编号匹配，错误指出行号，不污染未保存的现场表', () => {
  const original = [fixture('L1'), fixture('L2')];
  const paper = 'L2\t11000\t11110\nL1 54321=00001 11110';
  const next = importRows(paper, original);
  assert.deepEqual(
    next.map((r) => [r.ref, r.pre, r.post]),
    [
      ['L1', '10000', '11110'],
      ['L2', '11000', '11110'],
    ],
  );
  assert.deepEqual(importRows(paper, next), next);
  assert.deepEqual(importRows('L2 - -', next), next);
  assert.throws(() => importRows(paper + '\nL1 00000 10000', original), /第 3 行.*重复/);
  assert.throws(() => importRows(paper + '\nL3 00000 10000', original), /第 3 行.*授权/);
  assert.throws(() => importRows('L1 00000 10000 11100', original), /未到期/);
  assert.equal(original[0]?.pre, '');
});

test('粘贴电子表格时保留空白列，不把复测误记到前测或后测', () => {
  const original = [{ ...fixture('L1'), due: true, pre: '11111', post: '11110' }];
  const [entry] = importRows('L1\t\t\tmmmmm\t缺席', original);
  assert.deepEqual(entry, { ...original[0], delayed: 'mmmmm', reason: '缺席' });
  assert.throws(() => importRows('\tL1\t11000\t11110', original), /授权/);
});

test('只写可编辑字段，辅助及缺测有原因，下次课复测须匹配可选课次', () => {
  const rows = [
    { ...fixture('A'), due: true, options: [{ sessionId: 'allowed', activityId: 'next' }] },
    { ...fixture('B'), due: true },
  ];
  const staged = importRows('A 10000 11110 11100\nB 11000 11110 mmmmm 缺席', rows);
  assert.throws(() => writableRows(staged), /请选择/);
  staged[0]!.followId = 'allowed';
  const result = writableRows(staged);
  assert.deepEqual(result[0], {
    ref: 'A',
    role: 'partner',
    order: 'none',
    pre: '10000',
    post: '11110',
    delayed: '11100',
    reason: '',
    followId: 'allowed',
  });
  assert.equal(result[1]?.delayed, 'mmmmm');
  assert.equal(result[1]?.reason, '缺席');
  assert.throws(() => writableRows(importRows('A 1a000 11110', rows)), /辅助/);
  assert.throws(
    () => writableRows([{ ...fixture('A'), delayed: 'mmmmm', reason: '缺席' }]),
    /未到期/,
  );
});
