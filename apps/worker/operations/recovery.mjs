// 服务端离线运维。停写后将两个域的撤回记录封入第三处存储，恢复时不再依赖源卷。
import { createHash } from 'node:crypto';
import {
  existsSync,
  realpathSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
  lstatSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import {
  snapshot,
  verifySnapshot,
  captureLedger,
  restore,
  open,
  seal,
  listBackups,
} from './family-backups.mjs';
import { orgSnapshot, verifyOrgSnapshot, captureOrgLedger, restoreOrg } from './org-backups.mjs';

const digest = (data) => createHash('sha256').update(data).digest('hex');
function check(ok, code) {
  if (!ok) throw new Error(code);
}
function canonical(path) {
  const p = resolve(path);
  return existsSync(p) ? realpathSync(p) : join(canonical(dirname(p)), p.slice(dirname(p).length));
}
export function separate(...paths) {
  const dirs = paths.map((p) => canonical(p) + sep);
  check(
    dirs.every((p, i) => p !== sep + sep && dirs.every((q, j) => i === j || !p.startsWith(q))),
    'BACKUP_VOLUME_OVERLAP',
  );
}
export function verifyPair(config) {
  const family = verifySnapshot(config);
  return { ...family, ...verifyOrgSnapshot(config) };
}
export function pairedSnapshot({ root, vault, key, now = Date.now() }) {
  separate(root, vault);
  mkdirSync(vault, { mode: 0o700, recursive: true });
  const org = join(vault, 'organizations');
  mkdirSync(org, { mode: 0o700, recursive: true });
  check(!lstatSync(org).isSymbolicLink(), 'BACKUP_VOLUME_OVERLAP');
  const prior = listBackups(org, now)[0];
  const stage = mkdtempSync(join(vault, '.writing-'));
  try {
    const config = { root, vault: stage, key, now };
    const { id } = snapshot(config);
    const result = orgSnapshot(config);
    if (!result.objects && prior && !prior.expired) {
      check(
        !verifyOrgSnapshot({ vault, key, now, id: prior.id }).objects,
        'BACKUP_ORG_SOURCE_LOST',
      );
    }
    const pair = verifyPair({ ...config, id });
    check(!existsSync(join(vault, id)) && !existsSync(join(org, id)), 'BACKUP_ID_INVALID');
    // 家庭索引最后发布。中途退出没有可用的半批次，两个索引都必须认证通过。
    renameSync(join(stage, 'organizations', id), join(org, id));
    renameSync(join(stage, id), join(vault, id));
    return pair;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
function context({ key, ledgerKey, id }) {
  check(ledgerKey?.length === 32 && !key.equals(ledgerKey), 'LEDGER_INDEPENDENT_KEY_REQUIRED');
  return 'offline-pair-v1:' + id;
}
export function freeze(config) {
  const { root, vault, id, ledgerPath, ledgerKey, now = Date.now() } = config;
  const aad = context(config);
  separate(root, vault, ledgerPath);
  const args = { ...config, now };
  verifyPair(args);
  const family = captureLedger(args).toString('base64');
  const org = captureOrgLedger(args).toString('base64');
  const bytes = seal(Buffer.from(JSON.stringify({ family, org })), ledgerKey, aad);
  writeFileSync(ledgerPath, bytes, { mode: 0o600, flag: 'wx', flush: true });
  check(readFileSync(ledgerPath).equals(bytes), 'LEDGER_WRITE_FAILED');
  return { id, asOf: now, expires: now + 300000, sha256: digest(bytes) };
}
export function restorePair(config) {
  const { root, vault, id, ledgerKey, ledgerPath, receipt, now = Date.now() } = config;
  const aad = context(config);
  const target = resolve(config.output);
  separate(root, vault, ledgerPath, target);
  check(!existsSync(target), 'RESTORE_REQUIRES_NEW_DIRECTORY');
  check(lstatSync(ledgerPath).isFile(), 'LEDGER_REQUIRED');
  const bytes = readFileSync(ledgerPath);
  // 摘要由停写控制方从最新回执提供，不能从随快照传入的文件自行推导。
  check(receipt === digest(bytes), 'LEDGER_RECEIPT_MISMATCH');
  const proof = JSON.parse(open(bytes, ledgerKey, aad).toString());
  const stage = mkdtempSync(join(dirname(target), '.restore-pair-'));
  try {
    const args = { ...config, now, output: join(stage, 'volume') };
    const family = restore({ ...args, ledger: Buffer.from(proof.family, 'base64') });
    const org = restoreOrg({ ...args, ledger: Buffer.from(proof.org, 'base64') });
    check(!existsSync(target), 'RESTORE_REQUIRES_NEW_DIRECTORY');
    renameSync(args.output, target);
    return { id, family, org };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
