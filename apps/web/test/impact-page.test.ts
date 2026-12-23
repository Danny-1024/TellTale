import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const impactPage = readFileSync(new URL('../src/pages/ImpactPage.vue', import.meta.url), 'utf8');

test('ImpactPage displays all 4 application metrics, passphrase-gated write, and CSV/JSON export', () => {
  assert.match(impactPage, /1\. 服务规模/);
  assert.match(impactPage, /2\. 词汇掌握提升/);
  assert.match(impactPage, /3\. 已培训志愿者/);
  assert.match(impactPage, /4\. 反馈驱动改版/);
  assert.match(impactPage, /导出申请数据 \(CSV\)/);
  assert.match(impactPage, /导出完整数据 \(JSON\)/);
  assert.match(impactPage, /submitImpactRecord/);
  assert.match(impactPage, /submitImpactMeta/);
  assert.match(impactPage, /type="password"/);
});
