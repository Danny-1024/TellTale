// 仅供服务器离线操作及容器内的备份进程调用。没有 HTTP 恢复入口。
import { DatabaseSync } from 'node:sqlite';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const DAY = 86_400_000;
const MAX_AGE = 30 * DAY;
const FAMILY = 'v3/do/telltale-FamilyStore';
const validName = /^[a-f0-9]{64}\.sqlite$/;
const archiveName = /^snapshot-(\d{13})$/;
const hash = (data) => createHash('sha256').update(data).digest('hex');
const check = (condition, code) => {
  if (!condition) throw new Error(code);
};
const mkdir = (dir) => mkdirSync(dir, { recursive: true, mode: 0o700 });
const json = (data) => Buffer.from(JSON.stringify(data));
const timestamp = () => Date.now();
// 只拷贝长期家庭资料、成人随机登录码摘要和有效私有媒体。排除访问会话、导出、临时课堂及操作回执。
const tables = [
  'family',
  'adult_credentials',
  'family_consent_events',
  'family_learning_records',
  'family_approved',
  'family_reviews',
  'family_suggestions',
  'private_files',
  'private_parts',
  '__miniflare_do_name',
];
const scopes = new Set([
  'family',
  'adult',
  'child',
  'learningRecords',
  'adultVoice',
  'artworkSharing',
]);

export function backupKey(value) {
  check(typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value), 'BACKUP_KEY_INVALID');
  return Buffer.from(value, 'hex');
}

// 每个密文单独使用随机 nonce，认证上下文限定备份批次与对象，独立保存的清单也必须通过认证。
export function seal(data, key, context) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from('telltale-archive-v1:' + context));
  const content = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), content]);
}
export function open(data, key, context) {
  check(data.length > 28, 'BACKUP_EMPTY');
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  decipher.setAAD(Buffer.from('telltale-archive-v1:' + context));
  decipher.setAuthTag(data.subarray(12, 28));
  try {
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
  } catch (cause) {
    throw new Error('BACKUP_AUTHENTICATION_FAILED', { cause });
  }
}

// 每次服务检查校验最新一份备份的索引及所有密文的摘要，防止把空目录误判为可恢复。
export function verifySnapshot({ vault, id, key, now = timestamp() }) {
  const info = indexOf({ vault, id, key, now });
  for (const { name, digest } of info.objects) {
    check(validName.test(name), 'BACKUP_NAME_INVALID');
    check(
      hash(open(readFileSync(join(vault, id, name + '.enc')), key, id + '/' + name)) === digest,
      'BACKUP_HASH_INVALID',
    );
  }
  return { id, families: info.objects.length, files: info.files };
}

const entries = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((item) => validName.test(item.name))
    .map((item) => {
      check(item.isFile(), 'BACKUP_SOURCE_INVALID');
      return item.name;
    });
function readTransaction(path, fn) {
  const db = new DatabaseSync(path, { readOnly: true, timeout: 5000 });
  try {
    db.exec('PRAGMA query_only=ON; BEGIN');
    return fn(db);
  } finally {
    db.close();
  }
}
function tableSql(db, table) {
  return db.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?").get(table)?.sql;
}

function verifyFiles(db, state) {
  check(
    db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok',
    'BACKUP_INTEGRITY_FAILED',
  );
  const allowed = new Set(state.children.map((c) => c.id));
  const records = new Map(
    db
      .prepare('SELECT id,child_id FROM family_learning_records')
      .all()
      .map((r) => [r.id, r.child_id]),
  );
  for (const table of [
    'family_learning_records',
    'family_approved',
    'family_reviews',
    'family_suggestions',
    'private_files',
  ]) {
    for (const { child_id } of db.prepare('SELECT DISTINCT child_id FROM ' + table).iterate())
      check(allowed.has(child_id), 'BACKUP_CHILD_ORPHAN');
  }
  for (const { record_id, child_id } of db
    .prepare('SELECT record_id,child_id FROM family_approved')
    .iterate()) {
    check(records.get(record_id) === child_id, 'BACKUP_LESSON_ORPHAN');
  }
  check(
    !db
      .prepare(
        'SELECT 1 FROM private_parts WHERE file_id NOT IN (SELECT id FROM private_files) LIMIT 1',
      )
      .get(),
    'BACKUP_FILE_ORPHAN',
  );
  const parts = db.prepare('SELECT part,data FROM private_parts WHERE file_id=? ORDER BY part');
  let files = 0;
  for (const item of db.prepare('SELECT * FROM private_files').iterate()) {
    const info = JSON.parse(item.value);
    check(
      ['image', 'artwork'].includes(item.kind) &&
        info.kind === item.kind &&
        info.id === item.id &&
        info.childId === item.child_id &&
        info.recordId === item.record_id &&
        records.get(item.record_id) === item.child_id &&
        info.version === item.version,
      'BACKUP_FILE_SCOPE',
    );
    const digest = createHash('sha256');
    let size = 0,
      index = 0;
    for (const part of parts.iterate(item.id)) {
      check(part.part === index++, 'BACKUP_PART_MISSING');
      digest.update(part.data);
      size += part.data.byteLength;
    }
    check(
      size > 0 && size === info.size && digest.digest('hex') === info.sha256,
      'BACKUP_MEDIA_INVALID',
    );
    files++;
  }
  return files;
}

// 仅兼容已发布的三种早期结构。空表只补到内存副本，不向旧持久卷写入，也不为历史账号生成新凭据。
const introduced = {
  adult_credentials:
    'CREATE TABLE adult_credentials(adult_id TEXT PRIMARY KEY,digest TEXT UNIQUE NOT NULL)',
  family_approved:
    'CREATE TABLE family_approved(record_id TEXT PRIMARY KEY,child_id TEXT NOT NULL,value TEXT NOT NULL)',
  private_files:
    'CREATE TABLE private_files(id TEXT PRIMARY KEY,kind TEXT NOT NULL,child_id TEXT NOT NULL,record_id TEXT NOT NULL,version TEXT NOT NULL,value TEXT NOT NULL,UNIQUE(kind,child_id,record_id,version))',
  private_parts:
    'CREATE TABLE private_parts(file_id TEXT NOT NULL,part INTEGER NOT NULL,data BLOB NOT NULL,PRIMARY KEY(file_id,part))',
};
function olderSchema(source) {
  const present = Object.keys(introduced)
    .map((name) => (tableSql(source, name) ? '1' : '0'))
    .join('');
  if (present === '1111') return;
  // 媒体表必须成对。后期才添加的删除清单、归属表若存在，缺表视为损坏，禁止补空。
  check(
    ['0000', '1000', '1100'].includes(present) &&
      !tableSql(source, 'family_deletions') &&
      !tableSql(source, 'family_owners'),
    'BACKUP_SCHEMA_UNSUPPORTED',
  );
}
function copyApproved(source) {
  if (!tableSql(source, 'family')) return null;
  const row = source.prepare('SELECT value FROM family WHERE id=1').get();
  if (!row) return null;
  const state = JSON.parse(row.value);
  olderSchema(source);
  const target = new DatabaseSync(':memory:');
  try {
    // 在新数据库重建白名单，避免 SQLite 空闲页或 WAL 中的已删除数据进入备份。
    target.exec('BEGIN');
    for (const table of tables) {
      const sql = tableSql(source, table);
      if (!sql && table === '__miniflare_do_name') continue;
      if (!sql && Object.hasOwn(introduced, table)) {
        target.exec(introduced[table]);
        continue;
      }
      check(sql, 'BACKUP_SCHEMA_UNSUPPORTED');
      target.exec(sql);
      let condition = '';
      if (table === 'private_files') condition = " WHERE kind IN ('image','artwork')";
      if (table === 'private_parts')
        condition =
          " WHERE file_id IN (SELECT id FROM private_files WHERE kind IN ('image','artwork'))";
      const query = source.prepare('SELECT * FROM ' + table + condition);
      const columns = query.columns().map((c) => c.name);
      const insert = target.prepare(
        'INSERT INTO ' + table + ' VALUES(' + columns.map(() => '?').join(',') + ')',
      );
      for (const record of query.iterate()) insert.run(...columns.map((name) => record[name]));
    }
    target.exec('COMMIT');
    const files = verifyFiles(target, state);
    return {
      bytes: target.serialize(),
      files,
      beforeLedger: !tableSql(source, 'family_deletions'),
    };
  } finally {
    target.close();
  }
}
function writeNew(path, data) {
  writeFileSync(path, data, { flag: 'wx', mode: 0o600, flush: true });
}
export function listBackups(vault, now = timestamp()) {
  if (!existsSync(vault)) return [];
  return readdirSync(vault, { withFileTypes: true })
    .flatMap((entry) => {
      const match = archiveName.exec(entry.name);
      if (!match || !entry.isDirectory()) return [];
      const created = Number(match[1]);
      check(created <= now, 'BACKUP_DATE_INVALID');
      return [{ id: entry.name, created, expired: now - created >= MAX_AGE }];
    })
    .sort((a, b) => b.created - a.created);
}
export function prune(vault, now = timestamp()) {
  const expired = listBackups(vault, now).filter((b) => b.expired);
  for (const b of expired) rmSync(join(vault, b.id), { recursive: true });
  return expired.length;
}

export function snapshot({ root, vault, key, now = timestamp() }) {
  const dir = join(root, FAMILY);
  check(existsSync(dir), 'BACKUP_SOURCE_MISSING');
  mkdir(vault);
  const id = 'snapshot-' + now;
  check(archiveName.test(id) && !existsSync(join(vault, id)), 'BACKUP_ID_INVALID');
  const stage = mkdtempSync(join(vault, '.writing-'));
  const objects = [];
  let files = 0;
  try {
    for (const name of entries(dir)) {
      const result = readTransaction(join(dir, name), copyApproved);
      if (!result) continue;
      const encrypted = seal(result.bytes, key, id + '/' + name);
      const path = join(stage, name + '.enc');
      writeNew(path, encrypted);
      const digest = hash(result.bytes);
      check(hash(open(readFileSync(path), key, id + '/' + name)) === digest, 'BACKUP_WRITE_FAILED');
      objects.push({ name, digest, beforeLedger: result.beforeLedger });
      files += result.files;
    }
    const info = { format: 1, created: now, objects, files };
    writeNew(join(stage, 'index.enc'), seal(json(info), key, id));
    renameSync(stage, join(vault, id));
    return { id, families: objects.length, files };
  } finally {
    if (existsSync(stage)) rmSync(stage, { recursive: true });
  }
}

function indexOf({ vault, id, key, now }) {
  check(archiveName.test(id), 'BACKUP_ID_INVALID');
  const info = JSON.parse(open(readFileSync(join(vault, id, 'index.enc')), key, id).toString());
  check(
    info.format === 1 && id === 'snapshot-' + info.created && Array.isArray(info.objects),
    'BACKUP_INDEX_INVALID',
  );
  check(info.created <= now && now - info.created < MAX_AGE, 'BACKUP_EXPIRED');
  return info;
}

// 离线恢复前从停止写入的权威卷取最新删除清单，不能使用快照当日的一份，更不能在无清单时默认放行。
export function captureLedger({ root, vault, id, key, now = timestamp() }) {
  const info = indexOf({ vault, id, key, now });
  const dir = join(root, FAMILY);
  const names = new Set(entries(dir));
  const ledger = [];
  for (const { name, digest, beforeLedger } of info.objects) {
    check(validName.test(name) && names.has(name), 'LEDGER_SOURCE_MISSING');
    ledger.push(
      readTransaction(join(dir, name), (db) => {
        const tracked = !!tableSql(db, 'family_deletions');
        if (!tracked) {
          // 首次升级前未打开的旧档案尚无清单。必须由加密索引证明当时就没有清单，且权威卷完整内容逐字节未变。
          check(beforeLedger === true, 'LEDGER_UNAVAILABLE');
          const unchanged = copyApproved(db);
          check(unchanged && hash(unchanged.bytes) === digest, 'LEDGER_UNAVAILABLE');
        }
        const rows = tracked
          ? db.prepare('SELECT scope,subject_hash,removed_at FROM family_deletions').all()
          : [];
        check(
          rows.every(
            (r) =>
              scopes.has(r.scope) && /^[a-f0-9]{64}$/.test(r.subject_hash) && r.removed_at <= now,
          ),
          'LEDGER_INVALID',
        );
        const current = db.prepare('SELECT value FROM family WHERE id=1').get();
        check(current || rows.some((r) => r.scope === 'family'), 'LEDGER_INCOMPLETE');
        // 即使清单被意外截短，当前卷已不存在的儿童或成人也不能重新获得访问。
        const live = current ? JSON.parse(current.value) : null;
        const active = live
          ? {
              family: retired('family', live.id),
              children: live.children.map((c) => retired('child', c.id)),
              adults: live.adults.map((a) => retired('adult', a.id)),
              consent: Object.keys(live.consents).filter((k) => live.consents[k].granted),
            }
          : null;
        return { name, rows, active };
      }),
    );
  }
  return seal(json({ id, asOf: now, ledger }), key, 'restore:' + id);
}
const retired = (scope, id) => hash('telltale-retired-v1:' + scope + ':' + id);

function filterSnapshot(db, { active, rows }) {
  const state = JSON.parse(db.prepare('SELECT value FROM family WHERE id=1').get().value);
  const removed = (scope, id) =>
    rows.find((r) => r.scope === scope && r.subject_hash === retired(scope, id));
  if (removed('family', state.id)) return null;
  check(active && active.family === retired('family', state.id), 'LEDGER_SCOPE_INVALID');
  db.exec('PRAGMA secure_delete=ON; BEGIN');
  db.exec(
    'CREATE TABLE family_deletions(scope TEXT NOT NULL,subject_hash TEXT NOT NULL,removed_at INTEGER NOT NULL,PRIMARY KEY(scope,subject_hash))',
  );
  for (const row of rows)
    db.prepare('INSERT INTO family_deletions VALUES(?,?,?)').run(
      row.scope,
      row.subject_hash,
      row.removed_at,
    );
  for (const [kind, consent] of Object.entries(state.consents)) {
    const entry = removed(kind, state.id);
    if (
      (entry && (!consent.changedAt || Date.parse(consent.changedAt) <= entry.removed_at)) ||
      !active.consent.includes(kind)
    ) {
      consent.granted = false;
      if (entry) consent.changedAt = new Date(entry.removed_at).toISOString();
    }
  }
  state.adults = state.adults.filter(
    (a) => active.adults.includes(retired('adult', a.id)) && !removed('adult', a.id),
  );
  check(state.adults.length > 0, 'RESTORE_NO_ACTIVE_ADULT');
  const allowed = new Set(state.adults.map((a) => a.id));
  for (const { adult_id } of db.prepare('SELECT adult_id FROM adult_credentials').all()) {
    if (!allowed.has(adult_id))
      db.prepare('DELETE FROM adult_credentials WHERE adult_id=?').run(adult_id);
  }
  state.children = state.children.filter(
    (c) =>
      state.consents.learningRecords.granted &&
      active.children.includes(retired('child', c.id)) &&
      !removed('child', c.id),
  );
  const childIds = new Set(state.children.map((c) => c.id));
  for (const table of [
    'private_files',
    'family_approved',
    'family_learning_records',
    'family_reviews',
    'family_suggestions',
  ]) {
    for (const { child_id } of db.prepare('SELECT DISTINCT child_id FROM ' + table).all()) {
      if (!childIds.has(child_id))
        db.prepare('DELETE FROM ' + table + ' WHERE child_id=?').run(child_id);
    }
  }
  db.exec('DELETE FROM private_parts WHERE file_id NOT IN (SELECT id FROM private_files)');
  state.revision++;
  db.prepare('UPDATE family SET value=? WHERE id=1').run(JSON.stringify(state));
  db.exec('COMMIT; VACUUM');
  return { files: verifyFiles(db, state), bytes: db.serialize() };
}

export function restore({ output, vault, id, key, ledger, now = timestamp() }) {
  check(ledger, 'LEDGER_REQUIRED');
  const info = indexOf({ vault, id, key, now });
  const proof = JSON.parse(open(ledger, key, 'restore:' + id).toString());
  check(
    proof.id === id &&
      proof.asOf >= info.created &&
      proof.asOf <= now &&
      now - proof.asOf < 300_000,
    'LEDGER_STALE',
  );
  check(proof.ledger.length === info.objects.length, 'LEDGER_INCOMPLETE');
  const target = resolve(output);
  check(!existsSync(target), 'RESTORE_REQUIRES_NEW_DIRECTORY');
  mkdir(dirname(target));
  const stage = mkdtempSync(join(dirname(target), '.restoring-'));
  let families = 0,
    files = 0;
  try {
    mkdir(join(stage, FAMILY));
    for (const { name, digest } of info.objects) {
      const entry = proof.ledger.find((item) => item.name === name);
      check(validName.test(name) && entry, 'LEDGER_INCOMPLETE');
      const bytes = open(readFileSync(join(vault, id, name + '.enc')), key, id + '/' + name);
      check(hash(bytes) === digest, 'BACKUP_HASH_INVALID');
      const db = new DatabaseSync(':memory:');
      try {
        db.deserialize(bytes);
        const clean = filterSnapshot(db, entry);
        if (!clean) continue;
        // 在隔离内存中完成过滤和媒体校验，写盘阶段不落任何已撤销对象。
        writeNew(join(stage, FAMILY, name), clean.bytes);
        families++;
        files += clean.files;
      } finally {
        db.close();
      }
    }
    check(!existsSync(target), 'RESTORE_REQUIRES_NEW_DIRECTORY');
    renameSync(stage, target);
    return { families, files, omitted: info.objects.length - families };
  } finally {
    if (existsSync(stage)) rmSync(stage, { recursive: true });
  }
}
