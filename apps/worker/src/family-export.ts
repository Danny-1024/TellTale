import { strToU8, Zip, ZipPassThrough } from 'fflate';
import { stringify } from 'csv-stringify/browser/esm/sync';
import { checksum, type FileInfo } from './family-files';
import type { ApprovedEvidence } from './learning';
import type { FamilyExport } from '@telltale/contracts/family';

// 使用标准 CSV 序列化器处理换行、双引号、分隔符和 BOM。额外拦截空白后跟公式前缀的单元格。
function csv(rows: unknown[][]) {
  return stringify(
    rows.map((row) =>
      row.map((v) => (typeof v === 'string' && /^\s+[=+@-]/u.test(v) ? "'" + v : v)),
    ),
    { bom: true, escape_formulas: true, record_delimiter: 'windows' },
  );
}

function recordsCsv(payload: string): string {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  const records = parsed.records ?? [];
  const rows: unknown[][] = [
    [
      'recordId',
      'childId',
      'courseId',
      'contentVersionId',
      'status',
      'startedAt',
      'finishedAt',
      'attemptCount',
      'wordEvidenceCount',
    ],
    ...records.map((record) => [
      record.id,
      record.childId,
      record.courseId,
      record.contentVersionId,
      record.status,
      record.startedAt,
      record.finishedAt,
      record.attempts.length,
      record.wordEvidence.length,
    ]),
  ];
  return csv(rows);
}

interface ExportRecord {
  id: string;
  childId: string;
  courseId: string;
  contentVersionId: string;
  status: string;
  startedAt: string;
  finishedAt: string;
  attempts: Array<{
    exerciseId: string;
    targetId: string;
    result: string;
    evidence: string;
    createdAt: string;
    support: string[];
  }>;
  wordEvidence: Array<{
    wordKey: string;
    word: string;
    status: string;
    firstSeenAt: string;
    lastSeenAt: string;
    independentCount: number;
    supportedCount: number;
  }>;
}
interface ExportSnapshot {
  family?: {
    consents?: unknown;
    children?: unknown[];
  };
  childId?: string;
  records?: ExportRecord[];
  approved?: ApprovedEvidence[];
  reviews?: unknown[];
  suggestions?: unknown[];
}

function json(value: unknown): Uint8Array {
  return strToU8(JSON.stringify(value, null, 2));
}

function attemptsCsv(payload: string): string {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  const rows: unknown[][] = [
    ['recordId', 'exerciseId', 'targetId', 'result', 'evidence', 'createdAt', 'support'],
  ];
  for (const record of parsed.records ?? [])
    for (const attempt of record.attempts)
      rows.push([
        record.id,
        attempt.exerciseId,
        attempt.targetId,
        attempt.result,
        attempt.evidence,
        attempt.createdAt,
        attempt.support.join('|'),
      ]);
  return csv(rows);
}

function wordEvidenceCsv(payload: string): string {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  const rows: unknown[][] = [
    [
      'recordId',
      'wordKey',
      'word',
      'status',
      'firstSeenAt',
      'lastSeenAt',
      'independentCount',
      'supportedCount',
    ],
  ];
  for (const record of parsed.records ?? [])
    for (const evidence of record.wordEvidence)
      rows.push([
        record.id,
        evidence.wordKey,
        evidence.word,
        evidence.status,
        evidence.firstSeenAt,
        evidence.lastSeenAt,
        evidence.independentCount,
        evidence.supportedCount,
      ]);
  return csv(rows);
}

function lessonSummary(payload: string) {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  return (parsed.records ?? []).map((record) => ({
    recordId: record.id,
    childId: record.childId,
    courseId: record.courseId,
    contentVersionId: record.contentVersionId,
    status: record.status,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
  }));
}

/** 导出包只包含服务端白名单快照和清单，压缩包不接收浏览器提交的任意文件名或路径。 */
export function buildFamilyExportZip(
  metadata: FamilyExport,
  payload: string,
  artworks: FileInfo[],
  read: (file: FileInfo) => Uint8Array,
  push: (chunk: Uint8Array) => void,
) {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  const files: string[] = [];
  const hashes: Record<string, string> = {};
  let completed = false;
  const zip = new Zip((error, chunk, final) => {
    if (error) throw error;
    push(chunk);
    if (final) completed = true;
  });
  const add = (name: string, bytes: Uint8Array) => {
    files.push(name);
    hashes[name] = checksum(bytes);
    const file = new ZipPassThrough(name);
    zip.add(file);
    file.push(bytes, true);
  };
  add('data.json', strToU8(payload));
  add('records.csv', strToU8(recordsCsv(payload)));
  add('profile.json', json(parsed.family?.children?.[0] ?? null));
  add('consents.json', json(parsed.family?.consents ?? null));
  add('lessons.json', json(lessonSummary(payload)));
  const lessons = new Map((parsed.approved ?? []).map((v) => [v.lesson.id, v.lesson]));
  add(
    'content-versions.json',
    json(
      (parsed.records ?? []).map((r) => ({
        courseId: r.courseId,
        contentVersionId: r.contentVersionId,
        lesson: lessons.get(r.contentVersionId) ?? null,
      })),
    ),
  );
  add('attempts.csv', strToU8(attemptsCsv(payload)));
  add('word-evidence.csv', strToU8(wordEvidenceCsv(payload)));
  add('reviews.json', json(parsed.reviews ?? []));
  add('suggestions.json', json(parsed.suggestions ?? []));
  const index = artworks.map(({ id, recordId, version, sha256, size, createdAt }) => ({
    recordId,
    version,
    sha256,
    size,
    createdAt,
    path: 'artworks/' + id + '.png',
  }));
  add('artworks/index.json', json(index));
  for (const [i, file] of artworks.entries()) add(index[i]!.path, read(file));
  add(
    'field-descriptions.json',
    json({
      schemaVersion: 1,
      fields: {
        family: '所选儿童档案与家庭当前授权，不含其他成员档案。',
        records: '该儿童的课程、作答与词语证据。',
        reviews: '复习项目及处理状态。',
        suggestions: '陪伴建议与采用情况。',
        'records.csv': '一行对应一次课堂。',
        'profile.json': '所选儿童档案。',
        'consents.json': '家庭授权状态。',
        'lessons.json': '课程、内容版本和学习时间。',
        'content-versions.json': '已审核课程快照，未留存版本的历史记录标为 null，不提供内部答案。',
        'attempts.csv': '每次作答的支持条件与结果。',
        'word-evidence.csv': '词语证据与历史计数。',
        'artworks/index.json': '本次导出前已在家庭记录中生成的绘本，含路径、大小、版本和 SHA-256。',
      },
    }),
  );
  // 清单记录全部文件名及除清单自身之外各文件的 SHA-256，完整 ZIP 摘要由私有文件层独立校验。
  add(
    'manifest.json',
    json({
      schemaVersion: 1,
      exportId: metadata.id,
      familyId: metadata.familyId,
      childId: metadata.childId,
      payloadSha256: metadata.sha256,
      createdAt: metadata.createdAt,
      downloadExpiresAt: metadata.downloadExpiresAt,
      expiresAt: metadata.expiresAt,
      scope: 'child',
      fileCount: files.length + 1,
      files: [...files, 'manifest.json'],
      sha256: hashes,
    }),
  );
  zip.end();
  if (!completed) throw new Error('ZIP_NOT_FINALIZED');
}
