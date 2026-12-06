import assert from 'node:assert/strict';
import test from 'node:test';
import type { FamilyCommand, FamilySnapshot } from '@telltale/contracts/family';
import { familyModel } from '../src/family/model';
import { FamilyApi, FamilyApiError, type FamilyClient } from '../src/family/api';

const snapshot = (): FamilySnapshot => ({
  id: crypto.randomUUID(),
  schemaVersion: 2,
  adults: [
    {
      id: crypto.randomUUID(),
      schemaVersion: 1,
      createdAt: '2026-12-10T00:00:00Z',
      updatedAt: '2026-12-10T00:00:00Z',
    },
  ],
  revision: 1,
  createdAt: '2026-12-10T00:00:00Z',
  updatedAt: '2026-12-10T00:00:00Z',
  guardianDeclaredAt: null,
  consents: {
    learningRecords: { granted: true, policyVersion: 'v1', changedAt: null },
    adultVoice: { granted: false, policyVersion: null, changedAt: null },
    artworkSharing: { granted: false, policyVersion: null, changedAt: null },
  },
  children: [],
});
const client = (value: FamilySnapshot): FamilyClient => ({
  read: async () => structuredClone(value),
  command: async () => ({ family: structuredClone(value), childId: null }),
  clear() {},
});
test('默认传输保持浏览器fetch的全局接收者', async (t) => {
  t.mock.method(globalThis, 'fetch', function (this: unknown) {
    assert.equal(this, globalThis);
    return Promise.resolve(Response.json({ family: null, csrf: 'fixture' }));
  });
  assert.equal(await new FamilyApi().read(), null);
});

test('家庭限额拒绝时向界面保留服务端给出的北京时间，不自动重发', async (t) => {
  // 测试只替换客户端传输，窗口长度和真实 429 另由 workerd 集成测试核对。
  const message = '创建家庭过于频繁，请在北京时间 12月21日 06:12:35 后重试。';
  const transport = t.mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { error: { code: 'RATE_LIMITED', message } },
      { status: 429, headers: { 'Retry-After': '53' } },
    ),
  );
  await assert.rejects(
    new FamilyApi().authenticate('register', ''),
    (error: unknown) =>
      error instanceof FamilyApiError &&
      error.status === 429 &&
      error.code === 'RATE_LIMITED' &&
      error.message === message,
  );
  assert.equal(transport.mock.callCount(), 1);
});

test('隐藏或离页后迟到资料不能重新出现在界面', async () => {
  let finish!: (value: FamilySnapshot) => void;
  const api = client(snapshot());
  api.read = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const model = familyModel(api),
    loading = model.load();
  model.clear();
  finish(snapshot());
  await loading;
  assert.equal(model.family.value, null);
  assert.equal(model.ready.value, false);
});
test('版本冲突保留草稿，明确重新读取后才替换', async () => {
  const api = client(snapshot());
  api.command = async () => {
    throw new FamilyApiError(409, 'REVISION_CONFLICT', '资料已更新');
  };
  const model = familyModel(api);
  await model.load();
  model.draft.value.nickname = '虚构草稿';
  await model.save();
  assert.equal(model.draft.value.nickname, '虚构草稿');
  assert.equal(model.conflict.value, true);
  await model.load();
  assert.equal(model.draft.value.nickname, '');
  assert.equal(model.conflict.value, false);
});
test('网络结果未知时禁止重复新建，重试沿用同一操作编号', async () => {
  const value = snapshot(),
    api = client(value),
    commands: FamilyCommand[] = [];
  api.command = async (command) => {
    commands.push(JSON.parse(JSON.stringify(command)));
    if (commands.length === 1) throw new FamilyApiError(0, 'NETWORK_ERROR', '连接没有完成');
    return { family: value, childId: null };
  };
  const model = familyModel(api);
  await model.load();
  model.draft.value.nickname = '虚构昵称';
  await model.save();
  await model.save();
  assert.equal(commands.length, 1);
  await model.retry();
  assert.equal(commands.length, 2);
  assert.deepEqual(commands[0], commands[1]);
  assert.equal(model.pending.value, null);
});
test('身份失效清理私人档案与编辑，不沿用监护声明', async () => {
  const api = client(snapshot()),
    model = familyModel(api);
  await model.load();
  model.guardian.value = true;
  model.draft.value.nickname = '虚构昵称';
  api.command = async () => {
    throw new FamilyApiError(401, 'FAMILY_IDENTITY_REQUIRED', '需要登录');
  };
  await model.save();
  assert.equal(model.family.value, null);
  assert.equal(model.draft.value.nickname, '');
  assert.equal(model.guardian.value, false);
});
test('独立授权保留未保存草稿，撤回记录授权才清空', async () => {
  const value = snapshot(),
    api = client(value),
    model = familyModel(api);
  await model.load();
  model.guardian.value = true;
  model.draft.value.nickname = '尚未保存';
  await model.consent('adultVoice', true);
  assert.equal(model.draft.value.nickname, '尚未保存');
  api.command = async () => ({
    family: {
      ...value,
      consents: {
        ...value.consents,
        learningRecords: { granted: false, policyVersion: 'v1', changedAt: null },
      },
    },
    childId: null,
  });
  await model.consent('learningRecords', false);
  assert.equal(model.draft.value.nickname, '');
});
test('服务端故障也保留原操作编号供重试', async () => {
  const api = client(snapshot()),
    model = familyModel(api);
  api.command = async () => {
    throw new FamilyApiError(503, 'SERVICE_ERROR', '暂不可用');
  };
  await model.load();
  model.draft.value.nickname = '虚构昵称';
  await model.save();
  assert(model.pending.value);
  assert.equal(model.draft.value.nickname, '虚构昵称');
});
test('清理后迟到CSRF不会回写，下次操作只用新读取的值', async () => {
  let finish!: (response: Response) => void;
  const headers: string[] = [];
  const api = new FamilyApi(async (_input, init) => {
    if (init?.method === 'GET')
      return new Promise((resolve) => {
        finish = resolve;
      });
    headers.push(new Headers(init?.headers).get('X-CSRF-Token')!);
    return Response.json({ family: snapshot(), childId: null });
  });
  const loading = api.read();
  api.clear();
  finish(Response.json({ family: null, csrf: 'stale' }));
  await loading;
  await api.command({ action: 'createFamily', operationId: crypto.randomUUID() });
  assert.deepEqual(headers, ['']);
});
