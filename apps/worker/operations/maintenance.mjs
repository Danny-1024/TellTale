import { DatabaseSync } from 'node:sqlite';
import { existsSync, readdirSync, statfsSync, statSync, rmSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupKey, listBackups, prune } from './family-backups.mjs';
import { freeze, restorePair, pairedSnapshot, verifyPair, separate } from './recovery.mjs';

const DAY = 86_400_000;
const scopes = ['FamilyStore', 'CourseRoom'];
export function inspectState(root, now = Date.now()) {
  const alerts = new Set();
  let queued = 0;
  // 探测只查任务状态、时限和积压数量，私有内容、编号及原始错误均不进入运维输出。
  for (const scope of scopes) {
    const dir = join(root, 'v3/do/telltale-' + scope);
    if (!existsSync(dir)) {
      alerts.add('STORAGE_MISSING');
      continue;
    }
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (!item.isFile() || !/^[a-f0-9]{64}\.sqlite$/.test(item.name)) continue;
      const db = new DatabaseSync(join(dir, item.name), { readOnly: true, timeout: 2000 });
      try {
        const tables = new Set(
          db
            .prepare("SELECT name FROM sqlite_schema WHERE type='table'")
            .all()
            .map((t) => t.name),
        );
        if (scope === 'CourseRoom' && tables.has('room')) {
          const row = db
            .prepare(
              `SELECT min(json_extract(value,'$.leaseUntil'),json_extract(value,'$.expiresAt')) AS expires,
            json_extract(value,'$.job.status') AS status,json_extract(value,'$.job.deadline') AS deadline
            FROM room WHERE id=1`,
            )
            .get();
          if (!row) continue;
          if (row.expires + 900000 <= now) alerts.add('CLASS_CLEANUP_OVERDUE');
          if (['queued', 'running'].includes(row.status)) {
            queued++;
            if (row.deadline + 5000 < now) alerts.add('QUEUE_STALLED');
          }
        }
        if (scope === 'FamilyStore') {
          if (
            tables.has('family_pending_courses') &&
            db
              .prepare('SELECT 1 FROM family_pending_courses WHERE queued_at<=? LIMIT 1')
              .get(now - 900000)
          )
            alerts.add('CLASS_CLEANUP_OVERDUE');
          if (
            tables.has('family_data_tasks') &&
            db
              .prepare(
                "SELECT 1 FROM family_data_tasks WHERE json_extract(value,'$.status')!='completed' AND json_extract(value,'$.expiresAt')<=? LIMIT 1",
              )
              .get(new Date(now).toISOString())
          )
            alerts.add('DELETION_OVERDUE');
          if (
            tables.has('family_exports') &&
            db
              .prepare(
                "SELECT 1 FROM family_exports WHERE json_extract(value,'$.expiresAt')<=? LIMIT 1",
              )
              .get(new Date(now - 60000).toISOString())
          )
            alerts.add('EXPORT_OVERDUE');
        }
      } finally {
        db.close();
      }
    }
  }
  return { alerts: [...alerts], queued };
}

export function maintain(config, now = Date.now()) {
  const { root, vault } = config;
  separate(root, vault);
  const org = join(vault, 'organizations');
  if (existsSync(org) && lstatSync(org).isSymbolicLink()) throw new Error('BACKUP_VOLUME_OVERLAP');
  const alerts = new Set();
  for (const dir of [root, vault]) {
    const { bavail, bsize } = statfsSync(dir);
    if (bavail * bsize < 256 * 1024 * 1024) alerts.add('DISK_LOW');
  }
  // 留出一分钟的巡检余量，提前清理达到保留上限的密文和中断写入残留。
  if (!existsSync(vault)) throw new Error('BACKUP_VOLUME_MISSING');
  prune(vault, now + 60_000);
  prune(org, now + 60_000);
  for (const entry of readdirSync(vault, { withFileTypes: true })) {
    if (entry.isDirectory() && /^\.writing-[a-zA-Z0-9]{6}$/.test(entry.name)) {
      const dir = join(vault, entry.name);
      if (statSync(dir).mtimeMs < now - 3600000) rmSync(dir, { recursive: true });
    }
  }
  const last = listBackups(vault, now)[0];
  const needed = !last || !existsSync(join(org, last.id)) || now - last.created >= DAY - 120000;
  if (needed && !alerts.has('DISK_LOW')) pairedSnapshot({ ...config, now });
  const current = listBackups(vault, now)[0];
  if (!current || now - current.created >= DAY) alerts.add('BACKUP_OVERDUE');
  // 读回验证写入内容，后续整点再检查一次，避免每分钟解密全部家庭图片。
  if (current && (needed || config.verify || Math.floor(now / 60000) % 60 === 0))
    verifyPair({ ...config, id: current.id, now });
  const state = inspectState(root, now);
  for (const code of state.alerts) alerts.add(code);
  return { alerts: [...alerts], queued: state.queued, backupAt: current?.created ?? 0 };
}
export function configFromEnv(env) {
  return {
    root: resolve(env.TELLTALE_STATE_DIR ?? '.wrangler/state'),
    vault: resolve(env.TELLTALE_BACKUP_DIR ?? '.wrangler/backups'),
    key: backupKey(env.TELLTALE_BACKUP_KEY),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const config = configFromEnv(process.env);
    const [action, id, output] = process.argv.slice(2);
    if (action === 'run' || action === 'start')
      console.log(JSON.stringify(maintain({ ...config, verify: action === 'start' })));
    else if (action === 'list') console.log(JSON.stringify(listBackups(config.vault)));
    else if (action === 'snapshot') console.log(JSON.stringify(pairedSnapshot(config)));
    else if (action === 'verify') console.log(JSON.stringify(verifyPair({ ...config, id })));
    else if (
      ['freeze', 'restore'].includes(action) &&
      id &&
      process.env.TELLTALE_OFFLINE_RESTORE === '1' &&
      process.env.TELLTALE_LEDGER_FILE
    ) {
      const args = {
        ...config,
        id,
        ledgerPath: resolve(process.env.TELLTALE_LEDGER_FILE),
        ledgerKey: backupKey(process.env.TELLTALE_LEDGER_KEY),
      };
      if (action === 'freeze' && !output) console.log(JSON.stringify(freeze(args)));
      else if (action === 'restore' && output)
        console.log(
          JSON.stringify(
            restorePair({ ...args, output, receipt: process.env.TELLTALE_LEDGER_SHA256 }),
          ),
        );
      else throw new Error('MAINTENANCE_ARGUMENT_INVALID');
    } else throw new Error('MAINTENANCE_ARGUMENT_INVALID');
  } catch (cause) {
    const code = /^(?:ORG|RESTORE|LEDGER|BACKUP|MAINTENANCE)_[A-Z_]+$/.test(cause.message)
      ? cause.message
      : 'MAINTENANCE_FAILED';
    console.error(JSON.stringify({ stage: 'maintenance', errorCode: code }));
    process.exitCode = 1;
  }
}
