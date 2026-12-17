// 仅供离线运维。机构与家庭共享批次及密钥，密文、命名空间和撤回清单分别认证。
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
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
import { dirname, join } from 'node:path';
import { open, seal } from './family-backups.mjs';

const namespace = 'v3/do/telltale-OrgStore';
const validName = /^[a-f0-9]{64}\.sqlite$/;
const validId = /^snapshot-\d{13}$/;
const hash = (data) => createHash('sha256').update(data).digest('hex');
const json = (data) => Buffer.from(JSON.stringify(data));
const check = (condition, code) => {
  if (!condition) throw new Error(code);
};
const mkdir = (path) => mkdirSync(path, { recursive: true, mode: 0o700 });
const write = (path, data) => writeFileSync(path, data, { flag: 'wx', mode: 0o600, flush: true });
const count = (db, table) => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
const directory = (vault) => join(vault, 'organizations');
const context = (id) => 'org-v1:' + id;

// 仅保留身份操作的去重摘要，阻止重放旧操作再签出相同邀请码。会话、邀请码、课堂口令、
// 生成与答题回执不得进入副本。计费、管理员动态口令计数器在停写时另取最新值。
const counters = [
  'org_admin_counter',
  'org_billing',
  'org_switch',
  'org_identity_receipts',
  'org_photo_revoked',
];
const photoTables = ['org_photos', 'org_photo_links', 'org_photo_revoked'];
const present = (db, table) =>
  !!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(table);
const tables = [
  'institutions',
  'org_members',
  'org_identity_log',
  'org_keys',
  'org_grants',
  'org_activities',
  'org_classes',
  'org_attendance',
  'org_books',
  'org_book_media',
  'org_photos',
  'org_photo_links',
  'org_plans',
  'impact_lessons',
  'impact_answers',
  'impact_audit',
  'org_training',
  'org_independent',
  'org_improvement',
  ...counters,
  '__miniflare_do_name',
];
function entries(root) {
  const dir = join(root, namespace);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((item) => item.name.endsWith('.sqlite') && item.name !== 'metadata.sqlite')
    .map((item) => {
      check(item.isFile() && validName.test(item.name), 'ORG_SOURCE_INVALID');
      return item.name;
    })
    .sort();
}
function integrity(db) {
  check(
    db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok',
    'ORG_INTEGRITY_FAILED',
  );
  check(db.prepare('SELECT secret FROM org_keys WHERE id=1').get()?.secret, 'ORG_KEY_MISSING');
}
function insert(db, table, rows) {
  const columns = db
    .prepare('SELECT * FROM ' + table)
    .columns()
    .map((c) => c.name);
  const stmt = db.prepare(
    'INSERT INTO ' + table + ' VALUES(' + columns.map(() => '?').join(',') + ')',
  );
  for (const row of rows) stmt.run(...columns.map((column) => row[column]));
}
function filter(db, now) {
  // 留下不可用于读取的版本标记，防止旧版同意请求在恢复后从版本 0 重放。
  db.prepare(
    `UPDATE org_grants SET granted=0, learner_ref=NULL, proof=NULL, confirmed_at=NULL, grant_id=NULL
     WHERE granted IS NOT 1 OR revoked_at IS NOT NULL OR review_at IS NULL OR review_at<=?`,
  ).run(now);
  db.exec(`
    DELETE FROM org_classes WHERE phase NOT IN ('closed','cleaned');
    UPDATE org_classes SET lock_state='null';
    DELETE FROM org_activities WHERE NOT EXISTS (SELECT 1 FROM org_classes c
      WHERE c.org_id=org_activities.org_id AND c.activity_id=org_activities.activity_id);
    DELETE FROM org_attendance WHERE NOT EXISTS (SELECT 1 FROM org_classes c
      JOIN org_grants g ON g.org_id=c.org_id AND g.group_id=c.group_id
      WHERE c.id=org_attendance.session_id AND g.grant_id=org_attendance.grant_id AND g.granted=1 AND g.purpose='learning');
    DELETE FROM impact_lessons WHERE id NOT IN (SELECT id FROM org_classes);
    DELETE FROM impact_audit WHERE id NOT IN (SELECT id FROM impact_lessons);
    DELETE FROM impact_answers WHERE id NOT IN (SELECT id FROM impact_lessons) OR NOT EXISTS (
      SELECT 1 FROM org_attendance a WHERE a.session_id=impact_answers.id AND a.grant_id=impact_answers.grant_id);
    DELETE FROM org_books WHERE content IS NULL OR NOT EXISTS (
      SELECT 1 FROM org_classes c JOIN impact_lessons l ON l.id=c.id JOIN impact_answers a ON a.id=c.id
      JOIN org_grants g ON g.grant_id=a.grant_id JOIN org_grants s
        ON s.org_id=c.org_id AND s.group_id=c.group_id AND s.subject=g.subject AND s.purpose='save'
      WHERE c.id=org_books.id AND c.phase='closed' AND s.granted=1 AND s.confirmed_at<=l.started
        AND json_extract(a.value,'$.role')='lead'
        AND 1=(SELECT count(*) FROM impact_answers r WHERE r.id=c.id AND json_extract(r.value,'$.role')='lead'));
    DELETE FROM org_book_media WHERE NOT EXISTS (SELECT 1 FROM org_books b
      WHERE b.id=org_book_media.id AND b.version=org_book_media.version);
    DELETE FROM org_independent WHERE lesson NOT IN (SELECT id FROM org_classes);
    DELETE FROM org_improvement WHERE lesson NOT IN (SELECT id FROM org_classes);
    UPDATE org_switch SET enabled=0;
  `);
  if (photoTables.some((name) => present(db, name))) {
    check(
      photoTables.every((name) => present(db, name)),
      'ORG_PHOTO_SCHEMA_INCOMPLETE',
    );
    db.exec(`
      DELETE FROM org_photos WHERE id IN (SELECT id FROM org_photo_revoked)
        OR fingerprint IN (SELECT fingerprint FROM org_photo_revoked);
      DELETE FROM org_photo_links WHERE NOT EXISTS (
        SELECT 1 FROM org_books b JOIN org_classes c ON c.id=b.id JOIN org_photos p
        ON p.org_id=c.org_id AND p.group_id=c.group_id
        WHERE b.id=org_photo_links.session AND b.entry='picture' AND p.id=org_photo_links.photo);
    `);
  }
}
function copy(root, name, now, run) {
  const source = new DatabaseSync(join(root, namespace, name), { readOnly: true, timeout: 5000 });
  const db = new DatabaseSync(':memory:');
  try {
    source.exec('PRAGMA query_only=ON; BEGIN');
    integrity(source);
    db.exec('PRAGMA secure_delete=ON; BEGIN');
    for (const table of tables) {
      const sql = source
        .prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?")
        .get(table)?.sql;
      if (!sql && (table === '__miniflare_do_name' || photoTables.includes(table))) continue;
      check(sql, 'ORG_SCHEMA_UNSUPPORTED');
      db.exec(sql);
      insert(db, table, source.prepare('SELECT * FROM ' + table).iterate());
    }
    filter(db, now);
    db.exec('COMMIT; VACUUM');
    integrity(db);
    return run(db);
  } finally {
    db.close();
    source.close();
  }
}
function archive(vault, id, key, now) {
  check(validId.test(id), 'ORG_ID_INVALID');
  const encrypted = readFileSync(join(directory(vault), id, 'index.enc'));
  const info = JSON.parse(open(encrypted, key, context(id)).toString());
  check(
    info.format === 1 && 'snapshot-' + info.created === id && Array.isArray(info.objects),
    'ORG_INDEX_INVALID',
  );
  check(info.created <= now && now - info.created < 30 * 86400000, 'BACKUP_EXPIRED');
  for (const obj of info.objects) check(validName.test(obj.name), 'ORG_NAME_INVALID');
  return { ...info, digest: hash(encrypted) };
}
function readObject(vault, id, key, obj, run) {
  const bytes = open(
    readFileSync(join(directory(vault), id, obj.name + '.enc')),
    key,
    context(id) + '/' + obj.name,
  );
  check(hash(bytes) === obj.digest, 'ORG_DIGEST_INVALID');
  const db = new DatabaseSync(':memory:');
  try {
    db.deserialize(bytes);
    integrity(db);
    return run(db);
  } finally {
    db.close();
  }
}

export function orgSnapshot({ root, vault, key, now = Date.now() }) {
  const id = 'snapshot-' + now;
  const dir = directory(vault);
  check(existsSync(root), 'ORG_SOURCE_MISSING');
  check(validId.test(id) && !existsSync(join(dir, id)), 'ORG_ID_INVALID');
  mkdir(dir);
  const stage = mkdtempSync(join(dir, '.writing-'));
  let organizations = 0;
  try {
    const objects = entries(root).map((name) =>
      copy(root, name, now, (db) => {
        const bytes = db.serialize();
        const digest = hash(bytes);
        const path = join(stage, name + '.enc');
        const aad = context(id) + '/' + name;
        write(path, seal(bytes, key, aad));
        check(hash(open(readFileSync(path), key, aad)) === digest, 'ORG_WRITE_FAILED');
        organizations += count(db, 'institutions');
        return { name, digest };
      }),
    );
    const info = json({ format: 1, created: now, objects });
    const path = join(stage, 'index.enc');
    write(path, seal(info, key, context(id)));
    check(open(readFileSync(path), key, context(id)).equals(info), 'ORG_WRITE_FAILED');
    renameSync(stage, join(dir, id));
    return { id, objects: objects.length, organizations };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
export function verifyOrgSnapshot({ vault, id, key, now = Date.now() }) {
  const { objects } = archive(vault, id, key, now);
  let organizations = 0;
  for (const obj of objects)
    organizations += readObject(vault, id, key, obj, (db) => count(db, 'institutions'));
  return { id, objects: objects.length, organizations };
}
// 停写后只封存仍存在的行摘要及防重放数据。撤回再同意会换 grant_id，不得接回旧答卷。
const fingerprint = (row) => hash(json(row));
const secret = (db) => db.prepare('SELECT secret FROM org_keys WHERE id=1').get().secret;
export function captureOrgLedger({ root, vault, id, key, now = Date.now() }) {
  const info = archive(vault, id, key, now);
  const names = entries(root);
  check(
    existsSync(root) &&
      names.length === info.objects.length &&
      info.objects.every((obj, i) => obj.name === names[i]),
    'ORG_LEDGER_SOURCE_MISSING',
  );
  const objects = info.objects.map((obj) =>
    copy(root, obj.name, now, (db) => {
      check(secret(db) === readObject(vault, id, key, obj, secret), 'ORG_LEDGER_SOURCE_CHANGED');
      const allowed = {
        versions: db
          .prepare(
            'SELECT org_id,subject,group_id,purpose,version,revoked_at,review_at FROM org_grants',
          )
          .all(),
      };
      for (const table of tables) {
        if (table === '__miniflare_do_name') continue;
        if (photoTables.includes(table) && !present(db, table)) continue;
        const rows = db.prepare('SELECT * FROM ' + table).all();
        allowed[table] = counters.includes(table) ? rows : rows.map(fingerprint);
      }
      return { name: obj.name, allowed };
    }),
  );
  return seal(json({ asOf: now, digest: info.digest, objects }), key, context(id) + ':ledger');
}
function replay(db, allowed, now) {
  db.exec('PRAGMA secure_delete=ON; BEGIN');
  for (const table of tables) {
    if (table === '__miniflare_do_name') continue;
    // A snapshot from before group photos cannot safely restore a later
    // revocation ledger without the matching anti-replay schema.
    if (photoTables.includes(table) && !present(db, table)) {
      check(!allowed.org_photo_revoked?.length, 'ORG_PHOTO_SCHEMA_REQUIRED');
      continue;
    }
    check(Array.isArray(allowed[table]), 'ORG_LEDGER_INCOMPLETE');
    if (counters.includes(table)) {
      db.exec('DELETE FROM ' + table);
      insert(db, table, allowed[table]);
      continue;
    }
    const retain = new Set(allowed[table]);
    const remove = db.prepare('DELETE FROM ' + table + ' WHERE rowid=?');
    for (const { rid, ...row } of db.prepare('SELECT rowid AS rid,* FROM ' + table).all())
      if (!retain.has(fingerprint(row))) remove.run(rid);
  }
  const mark = db.prepare(`INSERT OR IGNORE INTO org_grants
    (org_id,subject,group_id,purpose,version,revoked_at,review_at,granted)
    VALUES(?,?,?,?,?,?,?,0)`);
  for (const row of allowed.versions)
    mark.run(
      row.org_id,
      row.subject,
      row.group_id,
      row.purpose,
      row.version,
      row.revoked_at,
      row.review_at,
    );
  filter(db, now);
  db.exec('COMMIT; VACUUM');
  integrity(db);
}
export function restoreOrg({ output, vault, id, key, ledger, now = Date.now() }) {
  check(ledger, 'LEDGER_REQUIRED');
  const info = archive(vault, id, key, now);
  const proof = JSON.parse(open(ledger, key, context(id) + ':ledger').toString());
  check(
    proof.digest === info.digest &&
      proof.asOf >= info.created &&
      proof.asOf <= now &&
      now - proof.asOf < 300000,
    'ORG_LEDGER_STALE',
  );
  check(proof.objects.length === info.objects.length, 'ORG_LEDGER_INCOMPLETE');
  const target = join(output, namespace);
  check(!existsSync(target), 'ORG_OUTPUT_EXISTS');
  mkdir(dirname(target));
  const stage = mkdtempSync(join(dirname(target), '.restoring-org-'));
  let organizations = 0;
  try {
    for (const [i, obj] of info.objects.entries()) {
      const entry = proof.objects[i];
      check(entry.name === obj.name, 'ORG_LEDGER_INCOMPLETE');
      readObject(vault, id, key, obj, (db) => {
        replay(db, entry.allowed, now);
        organizations += count(db, 'institutions');
        write(join(stage, obj.name), db.serialize());
      });
    }
    renameSync(stage, target);
    return { id, objects: info.objects.length, organizations };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
