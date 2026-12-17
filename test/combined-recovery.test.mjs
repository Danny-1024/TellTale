import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  existsSync,
  writeFileSync,
  renameSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import test from 'node:test';
import { serve } from './isolated-workerd.mjs';
import { client } from './family-browser-client.mjs';
import { maintain } from '../apps/worker/operations/maintenance.mjs';
import {
  freeze,
  restorePair,
  pairedSnapshot,
  separate,
} from '../apps/worker/operations/recovery.mjs';

function fixture(t) {
  mkdirSync('.work-dev/runtime', { recursive: true });
  const base = mkdtempSync(resolve('.work-dev/paired-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'source'),
    vault = join(base, 'archive'),
    output = join(base, 'new'),
    ledgerPath = join(base, 'control');
  mkdirSync(join(root, 'v3/do/telltale-FamilyStore'), { recursive: true });
  mkdirSync(vault);
  return {
    base,
    root,
    vault,
    output,
    ledgerPath,
    key: randomBytes(32),
    ledgerKey: randomBytes(32),
  };
}

test('双域定时备份拒绝卷重叠、清单过期和半批恢复，过期快照同步清除', (t) => {
  const c = fixture(t);
  const { root, vault, output, base, key } = c;
  const link = join(base, 'alias');
  symlinkSync(root, link);
  assert.throws(() => separate(join(link, 'nested'), root), /OVERLAP/);
  assert.throws(() => pairedSnapshot({ ...c, vault: join(root, 'archive') }), /OVERLAP/);
  const now = Date.now();
  assert.equal(maintain(c, now).backupAt, now);
  assert.equal(maintain(c, now + 60000).backupAt, now);
  const id = 'snapshot-' + now;
  const args = { ...c, id, now };
  assert.throws(() => freeze({ ...args, ledgerKey: key }), /INDEPENDENT_KEY/);
  assert.throws(() => freeze({ ...args, ledgerPath: join(vault, 'control') }), /OVERLAP/);
  const proof = freeze(args);
  const input = { ...args, receipt: proof.sha256 };
  assert.throws(() => restorePair({ ...input, now: now + 300000 }), /STALE/);
  assert.throws(
    () => restorePair({ ...input, ledgerKey: randomBytes(32) }),
    /AUTHENTICATION_FAILED/,
  );
  assert.throws(() => restorePair({ ...input, receipt: null }), /RECEIPT_MISMATCH/);
  const org = join(vault, 'organizations', id);
  writeFileSync(join(org, 'index.enc'), randomBytes(96));
  assert.throws(() => restorePair(input), /AUTHENTICATION_FAILED/);
  assert(!existsSync(output));
  assert(!readdirSync(base).some((p) => p.startsWith('.restore-')));
  assert.throws(() => maintain({ ...c, verify: true }, now + 120000), /AUTHENTICATION_FAILED/);
  const later = now + 30 * 86400000;
  assert.equal(maintain(c, later).backupAt, later);
  assert(!existsSync(org) && !existsSync(join(vault, id)));
});

test('离线命令仅接受停写回执，删除档案后移走原卷，恢复不含旧记录', async (t) => {
  const c = fixture(t);
  const { base, root, vault, key, output, ledgerPath, ledgerKey } = c;
  const file = join(base, 'test.env');
  writeFileSync(file, 'TELLTALE_LOCAL_ILLUSTRATIONS=1\n', { mode: 0o600 });
  const env = {
    TELLTALE_STATE_DIR: root,
    TELLTALE_BACKUP_DIR: vault,
    TELLTALE_BACKUP_KEY: key.toString('hex'),
    TELLTALE_LEDGER_FILE: ledgerPath,
    TELLTALE_LEDGER_KEY: ledgerKey.toString('hex'),
  };
  const run = (args, code = 0) => {
    const proc = spawnSync(process.execPath, ['apps/worker/operations/maintenance.mjs', ...args], {
      env,
      encoding: 'utf8',
    });
    assert.equal(proc.status, code, proc.stderr);
    return JSON.parse(code ? proc.stderr : proc.stdout);
  };
  const source = await serve(root, 8846, file);
  let id;
  try {
    const adult = client(source.origin);
    await adult.request('family/session', { action: 'register' }, 201);
    await adult.consent('learningRecords');
    const remove = await adult.child('撤回样本');
    await adult.child('保留样本');
    const pair = run(['snapshot']);
    id = pair.id;
    assert.equal(pair.families, 1);
    assert.deepEqual(run(['verify', id]), pair);
    await adult.command('deleteChild', { childId: remove }, true);
  } finally {
    await source.close();
  }
  assert.equal(run(['freeze', id], 1).errorCode, 'MAINTENANCE_ARGUMENT_INVALID');
  env.TELLTALE_OFFLINE_RESTORE = '1';
  const proof = run(['freeze', id]);
  renameSync(root, join(base, 'unavailable'));
  assert.equal(run(['restore', id, output], 1).errorCode, 'LEDGER_RECEIPT_MISMATCH');
  env.TELLTALE_LEDGER_SHA256 = proof.sha256;
  const result = run(['restore', id, output]);
  assert.equal(result.family.families, 1);
  assert.equal(result.org.objects, 0);
  assert(!existsSync(root));
  const dir = join(output, 'v3/do/telltale-FamilyStore');
  const bytes = readFileSync(join(dir, readdirSync(dir)[0]));
  assert(bytes.includes(Buffer.from('保留样本')));
  assert(!bytes.includes(Buffer.from('撤回样本')));
  assert.equal(run(['restore', id, output], 1).errorCode, 'RESTORE_REQUIRES_NEW_DIRECTORY');
});
