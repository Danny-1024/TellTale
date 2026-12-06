import { strToU8, zipSync } from 'fflate';
import type { FamilyExport } from '@telltale/contracts/family';

function csvCell(value: unknown): string {
  const raw = value == null ? '' : String(value);
  // 导出给表格软件时，避免用户可控内容被解释成公式。
  const text = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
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
  return `\ufeff${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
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
  return `\ufeff${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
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
  return `${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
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
export function buildFamilyExportZip(metadata: FamilyExport, payload: string): Uint8Array {
  const parsed = JSON.parse(payload) as ExportSnapshot;
  const child = parsed.family?.children?.[0] ?? null;
  const files = [
    'manifest.json',
    'data.json',
    'profile.json',
    'consents.json',
    'lessons.json',
    'content-versions.json',
    'records.csv',
    'attempts.csv',
    'word-evidence.csv',
    'reviews.json',
    'suggestions.json',
    'artworks/index.json',
    'field-descriptions.json',
  ];
  const manifest = JSON.stringify({
    schemaVersion: 1,
    exportId: metadata.id,
    familyId: metadata.familyId,
    childId: metadata.childId,
    payloadSha256: metadata.sha256,
    createdAt: metadata.createdAt,
    downloadExpiresAt: metadata.downloadExpiresAt,
    expiresAt: metadata.expiresAt,
    fileCount: files.length,
    files,
  });
  const fieldDescriptions = JSON.stringify({
    schemaVersion: 1,
    fields: {
      family: '家庭授权与儿童档案快照。',
      records: '按儿童归属导出的课程、作答和词语证据。',
      reviews: '按儿童归属生成的复习项目及处理状态。',
      'records.csv': 'LearningRecord的可读摘要，不替代data.json中的完整字段。',
      'profile.json': '所选儿童档案。',
      'consents.json': '家庭当前授权状态。',
      'lessons.json': '所选儿童的课程记录摘要。',
      'content-versions.json': '所选儿童记录引用的课程和内容版本编号。',
      'attempts.csv': '逐次作答、支持条件和结果。',
      'word-evidence.csv': '逐词学习证据和历史计数。',
      'artworks/index.json': '当前家庭服务未配置长期作品媒体时为空数组。',
    },
  });
  return zipSync(
    {
      'manifest.json': strToU8(manifest),
      'data.json': strToU8(payload),
      'records.csv': strToU8(recordsCsv(payload)),
      'profile.json': json(child),
      'consents.json': json(parsed.family?.consents ?? null),
      'lessons.json': json(lessonSummary(payload)),
      'content-versions.json': json([
        ...new Map(
          (parsed.records ?? []).map((record) => [
            record.contentVersionId,
            {
              courseId: record.courseId,
              contentVersionId: record.contentVersionId,
            },
          ]),
        ).values(),
      ]),
      'attempts.csv': strToU8(attemptsCsv(payload)),
      'word-evidence.csv': strToU8(wordEvidenceCsv(payload)),
      'reviews.json': json(parsed.reviews ?? []),
      'suggestions.json': json(parsed.suggestions ?? []),
      'artworks/index.json': json([]),
      'field-descriptions.json': strToU8(fieldDescriptions),
    },
    { level: 0 },
  );
}
