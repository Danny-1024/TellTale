import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { requireCondition } from './security';

export const checksum = (bytes: Uint8Array) => bytesToHex(sha256(bytes));
export const textChecksum = (text: string) => checksum(new TextEncoder().encode(text));
type Kind = 'image' | 'artwork' | 'export';
export type FileInfo = {
  id: string;
  kind: Kind;
  childId: string;
  recordId: string;
  size: number;
  sha256: string;
  createdAt: string;
  version: string;
};
const PART = 512 * 1024;

// 一个家庭只使用自己的 SQLite。每个二进制对象分片写入，避开单行限制，元信息与分片共用事务。
export class FamilyFiles {
  constructor(private sql: SqlStorage) {
    sql.exec(`
      CREATE TABLE IF NOT EXISTS private_files(
        id TEXT PRIMARY KEY,kind TEXT NOT NULL,child_id TEXT NOT NULL,record_id TEXT NOT NULL,
        version TEXT NOT NULL,value TEXT NOT NULL,UNIQUE(kind,child_id,record_id,version));
      CREATE TABLE IF NOT EXISTS private_parts(
        file_id TEXT NOT NULL,part INTEGER NOT NULL,data BLOB NOT NULL,PRIMARY KEY(file_id,part));
      CREATE TRIGGER IF NOT EXISTS delete_private_parts AFTER DELETE ON private_files
        BEGIN DELETE FROM private_parts WHERE file_id=OLD.id; END;
      CREATE TRIGGER IF NOT EXISTS delete_private_record AFTER DELETE ON family_approved
        BEGIN DELETE FROM private_files WHERE record_id=OLD.record_id AND child_id=OLD.child_id; END;
      CREATE TRIGGER IF NOT EXISTS delete_archive AFTER DELETE ON family_exports
        BEGIN DELETE FROM private_files WHERE id=OLD.id AND kind='export'; END;
    `);
  }

  info(childId: string, kind: Kind, recordId: string, version: string) {
    const row = this.sql
      .exec<{ value: string }>(
        'SELECT value FROM private_files WHERE child_id=? AND kind=? AND record_id=? AND version=?',
        childId,
        kind,
        recordId,
        version,
      )
      .toArray()[0];
    return row ? (JSON.parse(row.value) as FileInfo) : undefined;
  }
  list(childId: string, kind: Kind) {
    return this.sql
      .exec<{ value: string }>(
        'SELECT value FROM private_files WHERE child_id=? AND kind=? ORDER BY record_id,id',
        childId,
        kind,
      )
      .toArray()
      .map((r) => JSON.parse(r.value) as FileInfo);
  }
  write(
    childId: string,
    kind: Kind,
    recordId: string,
    version: string,
    bytes: Uint8Array,
    id: string = crypto.randomUUID(),
  ) {
    const file: FileInfo = {
      childId,
      kind,
      recordId,
      version,
      id,
      size: bytes.byteLength,
      sha256: checksum(bytes),
      createdAt: new Date().toISOString(),
    };
    requireCondition(file.size > 0, 500, 'EMPTY_FILE', '文件为空，未保存。');
    this.sql.exec(
      'INSERT INTO private_files VALUES(?,?,?,?,?,?)',
      file.id,
      kind,
      childId,
      recordId,
      version,
      JSON.stringify(file),
    );
    for (let offset = 0; offset < bytes.length; offset += PART)
      this.sql.exec(
        'INSERT INTO private_parts VALUES(?,?,?)',
        id,
        offset / PART,
        bytes.slice(offset, offset + PART).buffer,
      );
    return file;
  }
  // ZIP 写入时按固定大小分片并累计摘要。失败由调用方事务整体回滚，客户端见不到半个文件。
  archive(
    childId: string,
    id: string,
    version: string,
    build: (push: (piece: Uint8Array) => void) => void,
  ) {
    const hash = sha256.create();
    const part = new Uint8Array(PART);
    let used = 0,
      number = 0,
      size = 0;
    const flush = () => {
      this.sql.exec(
        'INSERT INTO private_parts VALUES(?,?,?)',
        id,
        number++,
        part.slice(0, used).buffer,
      );
      used = 0;
    };
    build((piece) => {
      hash.update(piece);
      size += piece.length;
      for (let offset = 0; offset < piece.length;) {
        const n = Math.min(PART - used, piece.length - offset);
        part.set(piece.subarray(offset, offset + n), used);
        used += n;
        offset += n;
        if (used === PART) flush();
      }
    });
    if (used) flush();
    requireCondition(size > 0, 500, 'EMPTY_FILE', '文件为空，未保存。');
    const file: FileInfo = {
      childId,
      kind: 'export',
      recordId: id,
      version,
      id,
      size,
      sha256: bytesToHex(hash.digest()),
      createdAt: new Date().toISOString(),
    };
    this.sql.exec(
      'INSERT INTO private_files VALUES(?,?,?,?,?,?)',
      file.id,
      file.kind,
      childId,
      id,
      version,
      JSON.stringify(file),
    );
    this.verify(file);
    return file;
  }
  verify(file: FileInfo) {
    const hash = sha256.create();
    let offset = 0;
    for (const part of this.sql.exec<{ part: number; data: ArrayBuffer }>(
      'SELECT part,data FROM private_parts WHERE file_id=? ORDER BY part',
      file.id,
    )) {
      requireCondition(part.part * PART === offset, 500, 'FILE_CORRUPT', '文件分片校验失败。');
      hash.update(new Uint8Array(part.data));
      offset += part.data.byteLength;
    }
    requireCondition(
      offset === file.size && bytesToHex(hash.digest()) === file.sha256,
      500,
      'FILE_CORRUPT',
      '文件校验失败，已停止下载。',
    );
  }
  stream(file: FileInfo, authorize: () => void) {
    const sql = this.sql;
    let part = 0;
    return new ReadableStream<Uint8Array>({
      pull(controller) {
        authorize();
        const row = sql
          .exec<{ data: ArrayBuffer }>(
            'SELECT data FROM private_parts WHERE file_id=? AND part=?',
            file.id,
            part++,
          )
          .toArray()[0];
        if (!row) throw new Error('ARCHIVE_PART_LOST');
        controller.enqueue(new Uint8Array(row.data));
        if (part * PART >= file.size) controller.close();
      },
    });
  }
  read(file: FileInfo): Uint8Array<ArrayBuffer> {
    const bytes = new Uint8Array(file.size);
    let offset = 0;
    for (const part of this.sql.exec<{ part: number; data: ArrayBuffer }>(
      'SELECT part,data FROM private_parts WHERE file_id=? ORDER BY part',
      file.id,
    )) {
      requireCondition(
        part.part * PART === offset && offset + part.data.byteLength <= bytes.length,
        500,
        'FILE_CORRUPT',
        '文件分片校验失败。',
      );
      bytes.set(new Uint8Array(part.data), offset);
      offset += part.data.byteLength;
    }
    requireCondition(
      offset === file.size && checksum(bytes) === file.sha256,
      500,
      'FILE_CORRUPT',
      '文件校验失败，已停止下载。',
    );
    return bytes;
  }
}
