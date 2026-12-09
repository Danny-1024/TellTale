import {
  photoBand,
  photoCredit,
  photoSide,
  type OrgMember,
  type PhotoEntry,
} from '@telltale/contracts';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { z } from 'zod';
import { HttpError, requireCondition } from './security';

const hash = (v: string) => bytesToHex(sha256(utf8ToBytes(v)));
const field = z.string().trim().min(1).max(64);
const grade = z.int().min(1).max(6);
const side = z.int().min(1).max(photoSide);
const add = z.strictObject({
  consent: z.literal(true),
  grade,
  metadata: z.strictObject({
    owner: field,
    permit: field,
    theme: field,
    gradeBand: field,
    title: field,
    titleZh: field,
    words: field,
    background: field,
    lesson: field,
    question: field,
  }),
  width: side,
  height: side,
  rgb: z
    .string()
    .max(photoSide * photoSide * 4)
    .regex(/^[A-Za-z0-9+/]+$/),
});
type Details = { photoId: string; info: string; credit: string };
const card = ({ photoId, info, credit }: Details) => ({
  photoId,
  metadata: JSON.parse(info) as PhotoEntry,
  credit,
});
function available(ok: unknown): asserts ok {
  requireCondition(
    ok,
    409,
    'PHOTO_UNAVAILABLE',
    '图片已撤回、不可用或不适合本课年级。请改用基础素材。',
  );
}

// The only persisted visual input is a bounded grid of RGB samples. No file container,
// ancillary chunks, alpha plane, child identity, external URL or original file name.
export class OrgPhotos {
  constructor(private sql: SqlStorage) {
    sql.exec(`CREATE TABLE IF NOT EXISTS org_photos (
      id TEXT PRIMARY KEY, org_id TEXT, group_id TEXT, actor TEXT, info TEXT, credit TEXT,
      width INTEGER, height INTEGER, rgb TEXT, fingerprint TEXT, created INTEGER,
      UNIQUE(org_id,group_id,fingerprint))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS org_photo_revoked (
      id TEXT PRIMARY KEY, org_id TEXT, group_id TEXT, fingerprint TEXT, revoked INTEGER,
      UNIQUE(org_id,group_id,fingerprint))`);
    sql.exec('CREATE TABLE IF NOT EXISTS org_photo_links (session TEXT PRIMARY KEY, photo TEXT)');
  }
  private details(m: OrgMember, id: string) {
    const row = this.sql
      .exec<Details>(
        'SELECT id AS photoId,info,credit FROM org_photos WHERE org_id=? AND group_id=? AND id=?',
        m.orgId,
        m.groupId,
        id,
      )
      .toArray()[0];
    available(row);
    return card(row);
  }
  validate(m: OrgMember, id: string, lessonGrade: number) {
    available(this.details(m, id).metadata.gradeBand === photoBand(lessonGrade));
  }
  pixels(m: OrgMember, id: string) {
    const row = this.sql
      .exec<{ width: number; height: number; rgb: string; credit: string }>(
        'SELECT width,height,rgb,credit FROM org_photos WHERE org_id=? AND group_id=? AND id=?',
        m.orgId,
        m.groupId,
        id,
      )
      .toArray()[0];
    available(row);
    return row;
  }
  linked(session: string) {
    return this.sql
      .exec<{ photo: string }>('SELECT photo FROM org_photo_links WHERE session=?', session)
      .toArray()[0]?.photo;
  }
  bind(session: string, photo?: string) {
    if (photo) this.sql.exec('INSERT OR REPLACE INTO org_photo_links VALUES(?,?)', session, photo);
    else this.sql.exec('DELETE FROM org_photo_links WHERE session=?', session);
  }
  execute(action: string, data: unknown, m: OrgMember, op: string, expected: number) {
    requireCondition(m.role === 'volunteer', 403, 'ORG_GROUP', '请使用志愿者账号。');
    requireCondition(
      expected === (action === 'photo-revoke' ? 1 : 0),
      409,
      'ORG_VERSION',
      '请重新读取。',
    );
    const group = [m.orgId, m.groupId];
    if (action === 'photo-list') {
      z.strictObject({}).parse(data);
      return {
        items: this.sql
          .exec<Details>(
            'SELECT id AS photoId,info,credit FROM org_photos WHERE org_id=? AND group_id=? ORDER BY created DESC',
            ...group,
          )
          .toArray()
          .map(card),
      };
    }
    if (action === 'photo-get') {
      const d = z.strictObject({ photoId: z.uuid(), grade }).parse(data);
      this.validate(m, d.photoId, d.grade);
      return { ...this.details(m, d.photoId), ...this.pixels(m, d.photoId) };
    }
    if (action === 'photo-revoke') {
      const { photoId } = z.strictObject({ photoId: z.uuid() }).parse(data);
      this.sql.exec(
        `INSERT OR IGNORE INTO org_photo_revoked
        SELECT id,org_id,group_id,fingerprint,? FROM org_photos WHERE org_id=? AND group_id=? AND id=?`,
        Date.now(),
        ...group,
        photoId,
      );
      available(
        this.sql
          .exec(
            'SELECT 1 FROM org_photo_revoked WHERE org_id=? AND group_id=? AND id=?',
            ...group,
            photoId,
          )
          .toArray().length,
      );
      this.sql.exec('DELETE FROM org_photo_links WHERE photo=?', photoId);
      this.sql.exec('DELETE FROM org_photos WHERE id=?', photoId);
      return { revoked: true };
    }
    requireCondition(action === 'photo-save', 400, 'ORG_INPUT', '请检查操作。');
    const { metadata, grade: level, width, height, rgb } = add.parse(data);
    requireCondition(
      rgb.length === width * height * 4,
      400,
      'PHOTO_PIXELS',
      '图片尺寸与像素不符。',
    );
    let credit: string;
    try {
      credit = photoCredit(metadata, level, true);
    } catch {
      throw new HttpError(400, 'PHOTO_INPUT', '请检查照片权属、适龄段和登记信息。');
    }
    const info = JSON.stringify(metadata);
    const fingerprint = hash(JSON.stringify([...group, width, height, rgb]));
    available(
      !this.sql
        .exec('SELECT 1 FROM org_photo_revoked WHERE id=? OR fingerprint=?', op, fingerprint)
        .toArray().length,
    );
    const prior = this.sql
      .exec<{ id: string; info: string; actor: string; fingerprint: string }>(
        'SELECT id,info,actor,fingerprint FROM org_photos WHERE id=? OR fingerprint=?',
        op,
        fingerprint,
      )
      .toArray();
    if (prior.length) {
      const row = prior[0]!;
      available(
        prior.length === 1 &&
          row.actor === m.memberId &&
          row.info === info &&
          row.fingerprint === fingerprint,
      );
      return this.details(m, row.id);
    }
    const count = (where: string, ...params: string[]) =>
      this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM org_photos ' + where, ...params).one()
        .n;
    requireCondition(
      count('WHERE org_id=? AND group_id=?', ...group) < 12 && count('') < 60,
      409,
      'PHOTO_LIMIT',
      '图库已满，请撤回不再使用的图片。',
    );
    this.sql.exec(
      'INSERT INTO org_photos VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      op,
      ...group,
      m.memberId,
      info,
      credit,
      width,
      height,
      rgb,
      fingerprint,
      Date.now(),
    );
    return this.details(m, op);
  }
}
