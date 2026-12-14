import Type from 'typebox';
import { IdentifierSchema, UtcTimestampSchema } from './schemas.js';

const closed = { additionalProperties: false } as const;

export const LearningRecordAttemptSchema = Type.Object(
  {
    exerciseId: IdentifierSchema,
    targetId: IdentifierSchema,
    result: Type.Union([
      Type.Literal('correct'),
      Type.Literal('incorrect'),
      Type.Literal('skipped'),
    ]),
    evidence: Type.Union([
      Type.Literal('independent'),
      Type.Literal('supported'),
      Type.Literal('retry'),
      Type.Literal('skipped'),
    ]),
    createdAt: UtcTimestampSchema,
    support: Type.Array(
      Type.Union([Type.Literal('hint'), Type.Literal('adultHelp'), Type.Literal('replay')]),
    ),
  },
  closed,
);

export const WordEvidenceSchema = Type.Object(
  {
    // 延迟复习保留同一儿童上次独立证据的记录编号，原始表现仍单独显示。
    previousEvidenceId: Type.Optional(IdentifierSchema),
    // 只投影题型和题干，按索引关联本条记录的实际作答，避免复制答案、录音和未审核输入。
    questions: Type.Optional(
      Type.Array(
        Type.Object(
          {
            attemptIndex: Type.Integer({ minimum: 0, maximum: 499 }),
            type: Type.Union([
              Type.Literal('choice'),
              Type.Literal('match'),
              Type.Literal('cloze'),
            ]),
            prompt: Type.String({ minLength: 1, maxLength: 1000 }),
          },
          closed,
        ),
        { maxItems: 500 },
      ),
    ),
    wordKey: Type.String({ minLength: 1, maxLength: 400 }),
    word: Type.String({ minLength: 1, maxLength: 80 }),
    status: Type.Union([
      Type.Literal('unpracticed'),
      Type.Literal('needs_retry'),
      Type.Literal('skipped'),
      Type.Literal('independent'),
      Type.Literal('supported'),
      Type.Literal('retry'),
    ]),
    firstSeenAt: UtcTimestampSchema,
    lastSeenAt: UtcTimestampSchema,
    independentCount: Type.Integer({ minimum: 0 }),
    supportedCount: Type.Integer({ minimum: 0 }),
  },
  closed,
);

export const LearningRecordInputSchema = Type.Object(
  {
    operationId: IdentifierSchema,
    childId: IdentifierSchema,
    courseId: IdentifierSchema,
    contentVersionId: IdentifierSchema,
    status: Type.Union([Type.Literal('completed'), Type.Literal('ended_early')]),
    startedAt: UtcTimestampSchema,
    finishedAt: UtcTimestampSchema,
    attempts: Type.Array(LearningRecordAttemptSchema, { maxItems: 500 }),
    wordEvidence: Type.Array(WordEvidenceSchema, { maxItems: 100 }),
  },
  closed,
);

export const LearningRecordSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    childId: IdentifierSchema,
    courseId: IdentifierSchema,
    contentVersionId: IdentifierSchema,
    schemaVersion: Type.Literal(1),
    status: Type.Union([Type.Literal('completed'), Type.Literal('ended_early')]),
    startedAt: UtcTimestampSchema,
    finishedAt: UtcTimestampSchema,
    attempts: Type.Array(LearningRecordAttemptSchema, { maxItems: 500 }),
    wordEvidence: Type.Array(WordEvidenceSchema, { maxItems: 100 }),
  },
  closed,
);

export const ReviewItemSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    childId: IdentifierSchema,
    sourceRecordId: IdentifierSchema,
    wordKey: Type.String({ minLength: 1, maxLength: 400 }),
    word: Type.String({ minLength: 1, maxLength: 80 }),
    dueAt: UtcTimestampSchema,
    status: Type.Union([Type.Literal('due'), Type.Literal('completed'), Type.Literal('skipped')]),
    completedAt: Type.Union([UtcTimestampSchema, Type.Null()]),
  },
  closed,
);

export const ReviewCompletionInputSchema = Type.Object(
  {
    operationId: IdentifierSchema,
    reviewId: IdentifierSchema,
    status: Type.Union([Type.Literal('completed'), Type.Literal('skipped')]),
  },
  closed,
);

export const FamilySuggestionSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    childId: IdentifierSchema,
    schemaVersion: Type.Literal(1),
    kind: Type.Union([
      Type.Literal('word-practice'),
      Type.Literal('replay'),
      Type.Literal('independent'),
      Type.Literal('general'),
    ]),
    title: Type.String({ minLength: 1, maxLength: 120 }),
    reasonCodes: Type.Array(Type.String({ minLength: 1, maxLength: 60 }), { maxItems: 8 }),
    reason: Type.String({ minLength: 1, maxLength: 300 }),
    adoptedAt: Type.Union([UtcTimestampSchema, Type.Null()]),
    feedback: Type.Union([Type.Literal('helpful'), Type.Literal('not_helpful'), Type.Null()]),
  },
  closed,
);

export const SuggestionActionInputSchema = Type.Object(
  {
    operationId: IdentifierSchema,
    suggestionId: IdentifierSchema,
    action: Type.Union([
      Type.Literal('adopt'),
      Type.Literal('clear'),
      Type.Literal('helpful'),
      Type.Literal('not_helpful'),
    ]),
  },
  closed,
);

// 分享固定课程记录编号；所选范围只决定接收端允许读取的字段。
const shareScope = Type.Union([
  Type.Literal('course'),
  Type.Literal('words'),
  Type.Literal('artwork'),
]);
export const FamilyShareSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    childId: IdentifierSchema,
    schemaVersion: Type.Literal(1),
    scope: Type.Optional(shareScope),
    objectIds: Type.Array(IdentifierSchema, { minItems: 1, maxItems: 50 }),
    recipientHint: Type.String({ minLength: 1, maxLength: 40 }),
    expiresAt: UtcTimestampSchema,
    createdAt: UtcTimestampSchema,
    revokedAt: Type.Union([UtcTimestampSchema, Type.Null()]),
  },
  closed,
);

export const ShareCreateInputSchema = Type.Object(
  {
    operationId: IdentifierSchema,
    childId: IdentifierSchema,
    scope: Type.Optional(shareScope),
    objectIds: Type.Array(IdentifierSchema, { minItems: 1, maxItems: 50 }),
    recipientHint: Type.String({ minLength: 1, maxLength: 40 }),
    expiresInDays: Type.Integer({ minimum: 1, maximum: 30 }),
  },
  closed,
);

export const DataTaskSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    schemaVersion: Type.Literal(1),
    kind: Type.Union([
      Type.Literal('childDeletion'),
      Type.Literal('adultDeletion'),
      Type.Literal('familyDeletion'),
      Type.Literal('consentWithdrawal'),
      Type.Literal('export'),
    ]),
    childId: Type.Union([IdentifierSchema, Type.Null()]),
    status: Type.Union([
      Type.Literal('queued'),
      Type.Literal('running'),
      Type.Literal('completed'),
      Type.Literal('failed'),
    ]),
    total: Type.Integer({ minimum: 0 }),
    completed: Type.Integer({ minimum: 0 }),
    errorCode: Type.Union([Type.String({ minLength: 1, maxLength: 80 }), Type.Null()]),
    createdAt: UtcTimestampSchema,
    updatedAt: UtcTimestampSchema,
    expiresAt: UtcTimestampSchema,
  },
  closed,
);

export const DataTaskCreateInputSchema = Type.Object(
  {
    operationId: IdentifierSchema,
    kind: Type.Union([
      Type.Literal('childDeletion'),
      Type.Literal('adultDeletion'),
      Type.Literal('familyDeletion'),
      Type.Literal('export'),
    ]),
    childId: Type.Union([IdentifierSchema, Type.Null()]),
    confirmation: Type.Literal(true),
  },
  closed,
);

export const FamilyExportSchema = Type.Object(
  {
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    childId: Type.Union([IdentifierSchema, Type.Null()]),
    schemaVersion: Type.Literal(1),
    status: Type.Union([Type.Literal('ready'), Type.Literal('expired'), Type.Literal('deleted')]),
    createdAt: UtcTimestampSchema,
    downloadExpiresAt: UtcTimestampSchema,
    expiresAt: UtcTimestampSchema,
    sha256: Type.String({ minLength: 64, maxLength: 64, pattern: '^[0-9a-f]{64}$' }),
  },
  closed,
);

export const FamilyRecordSchemas = {
  LearningRecordAttempt: LearningRecordAttemptSchema,
  WordEvidence: WordEvidenceSchema,
  LearningRecordInput: LearningRecordInputSchema,
  LearningRecord: LearningRecordSchema,
  ReviewItem: ReviewItemSchema,
  ReviewCompletionInput: ReviewCompletionInputSchema,
  FamilySuggestion: FamilySuggestionSchema,
  SuggestionActionInput: SuggestionActionInputSchema,
  FamilyShare: FamilyShareSchema,
  ShareCreateInput: ShareCreateInputSchema,
  DataTask: DataTaskSchema,
  DataTaskCreateInput: DataTaskCreateInputSchema,
  FamilyExport: FamilyExportSchema,
};

export type FamilyRecordContractMap = {
  [Name in keyof typeof FamilyRecordSchemas]: Type.Static<(typeof FamilyRecordSchemas)[Name]>;
};
export type LearningRecordAttempt = Type.Static<typeof LearningRecordAttemptSchema>;
export type WordEvidence = Type.Static<typeof WordEvidenceSchema>;
export type LearningRecordInput = Type.Static<typeof LearningRecordInputSchema>;
export type LearningRecord = Type.Static<typeof LearningRecordSchema>;
export type ReviewItem = Type.Static<typeof ReviewItemSchema>;
export type ReviewCompletionInput = Type.Static<typeof ReviewCompletionInputSchema>;
export type FamilySuggestion = Type.Static<typeof FamilySuggestionSchema>;
export type SuggestionActionInput = Type.Static<typeof SuggestionActionInputSchema>;
export type FamilyShare = Type.Static<typeof FamilyShareSchema>;
export type ShareCreateInput = Type.Static<typeof ShareCreateInputSchema>;
export type DataTask = Type.Static<typeof DataTaskSchema>;
export type DataTaskCreateInput = Type.Static<typeof DataTaskCreateInputSchema>;
export type FamilyExport = Type.Static<typeof FamilyExportSchema>;
