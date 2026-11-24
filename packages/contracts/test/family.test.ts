import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { validateFamilyContract as validateContract } from '../src/family.js';

// 全部为虚构资料，结构校验不作为真实短信身份验收。
const profile = { nickname: '小猫', gradeBand: '1-2', englishStart: 'new', avatarId: 'cat' };
test('家庭档案只接受四项白名单且昵称以Unicode字符计数', () => {
  assert(validateContract('ChildProfileInput', profile));
  assert(validateContract('ChildProfileInput', { ...profile, nickname: '🐱'.repeat(20) }));
  for (const nickname of ['', ' ', ' 小猫', '小猫 ', '\u0000', '小\n猫', '🐱'.repeat(21)])
    assert(!validateContract('ChildProfileInput', { ...profile, nickname }));
  for (const extra of [
    { school: '不保存学校' },
    { adultId: randomUUID() },
    { diagnosis: '不保存诊断' },
  ])
    assert(!validateContract('ChildProfileInput', { ...profile, ...extra }));
  assert(
    !validateContract('ChildProfileInput', { ...profile, avatarId: 'https://example.test/photo' }),
  );
  assert(!validateContract('ChildProfileInput', { ...profile, gradeBand: '7-8' }));
});
test('授权及修改合同拒绝默认授权、未知类型和客户端归属', () => {
  const command = {
    action: 'setConsent',
    operationId: randomUUID(),
    expectedRevision: 1,
    kind: 'adultVoice',
    granted: false,
    guardianDeclared: false,
    policyVersion: '2026-12-v1',
  };
  assert(validateContract('FamilyCommand', command));
  const missing = { ...command };
  Reflect.deleteProperty(missing, 'granted');
  assert(!validateContract('FamilyCommand', missing));
  assert(!validateContract('FamilyCommand', { ...command, granted: 'false' }));
  assert(!validateContract('FamilyCommand', { ...command, kind: 'all' }));
  assert(!validateContract('FamilyCommand', { ...command, adultId: randomUUID() }));
  assert(!validateContract('FamilyCommand', { ...command, expectedRevision: 0 }));
});
