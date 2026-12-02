import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { serve } from './isolated-workerd.mjs';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { client, verifyLearning } from './family-browser-client.mjs';
import {
  snapshot,
  restore,
  captureLedger,
  prune,
  listBackups,
  backupKey,
} from '../apps/worker/operations/family-backups.mjs';

// 两个独立的 workerd 进程与状态目录，只在隔离的临时课程和虚构家庭执行恢复。
const vaultFiles = (path) =>
  readdirSync(path).filter((file) => /^[0-9a-f]{64}\.sqlite$/.test(file));
test(
  '加密快照恢复到独立 workerd，过滤删除、撤回、注销、导出与会话，保留其他家庭绘本',
  { timeout: 120000 },
  async (t) => {
    mkdirSync('.work-dev/runtime', { recursive: true });
    const base = mkdtempSync(resolve('.work-dev/restore-check-'));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const root = join(base, 'source'),
      vault = join(base, 'vault'),
      output = join(base, 'recovered');
    const key = backupKey(randomBytes(32).toString('hex'));
    const config = { root, vault, key };
    const envPath = join(base, '.dev.vars');
    writeFileSync(envPath, 'TELLTALE_LOCAL_ILLUSTRATIONS=1\n', { mode: 0o600 });
    const source = await serve(root, 4613, envPath);
    t.after(async () => await source.close());
    const primary = client(source.origin),
      partner = client(source.origin),
      retired = client(source.origin);
    await primary.request('family/session', { action: 'register' }, 201);
    const invitation = await primary.request('family/invitations', {}, 200, { verify: true });
    await partner.request('family/session', { action: 'join', code: invitation.code }, 201);
    await primary.consent('learningRecords');
    await primary.consent('adultVoice');
    const remove = await primary.child('删除样本');
    const keep = await primary.child('保留样本');
    await retired.request('family/session', { action: 'register' }, 201);
    // 机构口令和临时课程使用另一个命名空间，不能出现在输出目录。
    const group = client(source.origin);
    await group.request(
      'session',
      {
        kind: 'class',
        adultCode: '523017',
        settings: { showChinese: true, volume: 1, reduceMotion: true },
      },
      201,
    );
    let id;
    await verifyLearning(source.origin, fetch, {
      async records({ parent, first, records, png }) {
        const before = Date.now();
        const summary = snapshot(config);
        id = summary.id;
        assert.equal(summary.families, 3);
        assert(summary.files >= 1);
        for (const file of readdirSync(join(vault, id))) {
          const bytes = readFileSync(join(vault, id, file));
          for (const sentinel of ['SQLite format 3', '保留样本', primary.code(), first])
            assert(!bytes.includes(Buffer.from(sentinel)));
        }
        await primary.command('deleteChild', { childId: remove }, true);
        await primary.consent('adultVoice', false);
        await partner.leave();
        await retired.remove();
        const start = Date.now();
        const ledger = captureLedger({ ...config, id });
        const input = { ...config, id, output, ledger };
        assert.throws(() => restore({ ...input, ledger: null }), /LEDGER_REQUIRED/);
        assert.throws(() => restore({ ...input, now: Date.now() + 300001 }), /LEDGER_STALE/);
        assert.throws(() => restore({ ...input, key: randomBytes(32) }), /AUTHENTICATION_FAILED/);
        assert.throws(
          () => restore({ ...input, now: Date.now() + 30 * 86400000 }),
          /BACKUP_EXPIRED/,
        );
        const corrupted = Buffer.from(ledger);
        corrupted[corrupted.length - 1] ^= 1;
        assert.throws(() => restore({ ...input, ledger: corrupted }), /AUTHENTICATION_FAILED/);
        assert(!existsSync(output));
        const after = restore(input);
        assert.equal(after.omitted, 1);
        assert.equal(after.families, 2);
        assert.equal(after.files, summary.files);
        assert.throws(() => restore(input), /REQUIRES_NEW/);
        const folder = join(output, 'v3/do/telltale-FamilyStore');
        assert.deepEqual(readdirSync(join(output, 'v3/do')), ['telltale-FamilyStore']);
        assert.equal(vaultFiles(folder).length, 2);
        for (const file of vaultFiles(folder)) {
          const db = new DatabaseSync(join(folder, file), { readOnly: true });
          try {
            for (const table of [
              'adult_sessions',
              'adult_invitations',
              'family_shares',
              'family_exports',
              'family_operations',
              'family_recipients',
            ]) {
              assert(!db.prepare('SELECT name FROM sqlite_schema WHERE name=?').get(table));
            }
            assert.equal(
              db.prepare("SELECT COUNT(*) AS n FROM private_files WHERE kind='export'").get().n,
              0,
            );
            assert(!readFileSync(join(folder, file)).includes(Buffer.from('删除样本')));
          } finally {
            db.close();
          }
        }
        const second = await serve(output, 4614, envPath);
        try {
          const current = client(second.origin);
          await current.request('family/session', { action: 'login', code: primary.code() }, 201);
          const state = await current.family();
          assert.equal(state.adults.length, 1);
          assert.deepEqual(
            state.children.map((c) => c.id),
            [keep],
          );
          assert(!state.consents.adultVoice.granted);
          await current.authorize(keep);
          // 已删除的主体应与从未存在的档案一样不可见。
          assert.equal(
            (await current.request('family/records?childId=' + remove, undefined, 404)).error.code,
            'RESOURCE_NOT_FOUND',
          );
          for (const account of [partner, retired])
            await client(second.origin).request(
              'family/session',
              { action: 'login', code: account.code() },
              401,
            );
          const other = client(second.origin);
          await other.request('family/session', { action: 'login', code: parent.code() }, 201);
          await other.authorize(first);
          const art = await other.request(
            'family/artwork?childId=' + first + '&recordId=' + records[0].id,
          );
          assert(Buffer.from(png).equals(Buffer.from(art)));
          t.diagnostic(
            '已备份 3 个虚构家庭，恢复 2 个家庭、' +
              after.files +
              ' 个文件，作品逐字节一致。准备耗时 ' +
              (start - before) +
              'ms，恢复至登录读取 ' +
              (Date.now() - start) +
              'ms。',
          );
        } finally {
          await second.close();
        }
      },
    });
    // 旧备份再恢复一次，期间原家庭已撤回学习授权并注销，旧作品也必须消失。
    await primary.consent('learningRecords', false);
    const ledger = captureLedger({ ...config, id });
    const final = restore({ ...config, ledger, id, output: join(base, 'final') });
    assert.deepEqual(final, { families: 1, files: 0, omitted: 2 });
    const remainingDir = join(base, 'final/v3/do/telltale-FamilyStore');
    const remaining = new DatabaseSync(join(remainingDir, vaultFiles(remainingDir)[0]), {
      readOnly: true,
    });
    try {
      assert.deepEqual(
        JSON.parse(remaining.prepare('SELECT value FROM family').get().value).children,
        [],
      );
    } finally {
      remaining.close();
    }
    assert.equal(listBackups(vault).length, 1);
    assert.equal(prune(vault, Date.now() + 30 * 86400000), 1);
    assert.equal(listBackups(vault).length, 0);
    await primary.remove();
  },
);

test('旧版家庭表按历史顺序兼容，任何不明缺表或旧卷变更均停止恢复', async (t) => {
  mkdirSync('.work-dev/runtime', { recursive: true });
  const base = mkdtempSync(resolve('.work-dev/legacy-family-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'source'),
    vault = join(base, 'vault');
  const envPath = join(base, '.dev.vars');
  writeFileSync(envPath, 'TELLTALE_LOCAL_ILLUSTRATIONS=1\n', { mode: 0o600 });
  const source = await serve(root, 4669, envPath);
  const owner = client(source.origin);
  try {
    await owner.request('family/session', { action: 'register' }, 201);
    await owner.consent('learningRecords');
    await owner.child('迁移试用鹿');
  } finally {
    await source.close();
  }
  const folder = join(root, 'v3/do/telltale-FamilyStore');
  const files = vaultFiles(folder);
  assert.equal(files.length, 1);
  const path = join(folder, files[0]);
  const db = new DatabaseSync(path);
  const local = { root, vault, key: randomBytes(32) };
  try {
    const baseline = snapshot(local);
    // 只在此虚构家庭库逐步构造旧版表集，不写任何项目或部署持久卷。
    db.exec('DROP TABLE family_deletions;');
    assert.throws(() => captureLedger({ ...local, id: baseline.id }), /LEDGER_UNAVAILABLE/);
    db.exec('DROP TABLE private_parts');
    assert.throws(() => snapshot(local), /BACKUP_SCHEMA_UNSUPPORTED/);
    db.exec('DROP TABLE private_files;DROP TABLE family_owners');
    for (const [n, table] of ['private_files', 'family_approved', 'adult_credentials'].entries()) {
      if (n) db.exec('DROP TABLE ' + table);
      const { id, families } = snapshot(local);
      assert.equal(families, 1);
      const ledger = captureLedger({ ...local, id });
      const output = join(base, 'restore-' + n);
      assert.equal(restore({ ...local, id, ledger, output }).families, 1);
      const checked = new DatabaseSync(join(output, 'v3/do/telltale-FamilyStore', files[0]), {
        readOnly: true,
      });
      try {
        assert.equal(
          checked.prepare('SELECT count(*) AS n FROM adult_credentials').get().n,
          n === 2 ? 0 : 1,
        );
        assert.equal(checked.prepare('SELECT count(*) AS n FROM private_files').get().n, 0);
        assert.equal(checked.prepare('SELECT count(*) AS n FROM family_approved').get().n, 0);
      } finally {
        checked.close();
      }
      assert(!db.prepare('SELECT 1 FROM sqlite_schema WHERE name=?').get(table));
      db.exec(
        "UPDATE family SET value=json_set(value,'$.revision',json_extract(value,'$.revision')+1)",
      );
      assert.throws(() => captureLedger({ ...local, id }), /LEDGER_UNAVAILABLE/);
    }
    db.exec('DROP TABLE family_learning_records');
    assert.throws(() => snapshot(local), /BACKUP_SCHEMA_UNSUPPORTED/);
  } finally {
    db.close();
  }
});
