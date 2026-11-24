import Type from 'typebox';
import {
  IdentifierSchema,
  UtcTimestampSchema,
  RevisionSchema,
  GradeBandSchema,
  EnglishStartSchema,
} from './schemas.js';
const closed = { additionalProperties: false } as const;

// 家庭服务只接受服务端归属和白名单字段；三项授权没有默认勾选值。
export const ConsentKindSchema = Type.Union([
  Type.Literal('learningRecords'),
  Type.Literal('adultVoice'),
  Type.Literal('artworkSharing'),
]);
export const FamilyPrincipalSchema = Type.Object(
  {
    familyId: IdentifierSchema,
    adultId: IdentifierSchema,
    mode: Type.Union([Type.Literal('adult'), Type.Literal('child')]),
  },
  closed,
);
export const FamilyAdultSchema = Type.Object(
  {
    id: IdentifierSchema,
    schemaVersion: Type.Literal(1),
    createdAt: UtcTimestampSchema,
    updatedAt: UtcTimestampSchema,
  },
  closed,
);
export const ChildProfileInputSchema = Type.Object(
  {
    nickname: Type.String({
      minLength: 1,
      maxLength: 20,
      pattern:
        '^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$',
    }),
    gradeBand: GradeBandSchema,
    englishStart: EnglishStartSchema,
    // 显式保留字面量元组，使Type.Static与运行时白名单一致，不被普通map推断为never。
    avatarId: Type.Union([
      Type.Literal('cat'),
      Type.Literal('dog'),
      Type.Literal('rabbit'),
      Type.Literal('bear'),
      Type.Literal('fox'),
      Type.Literal('owl'),
    ]),
  },
  closed,
);
const consentState = Type.Object(
  {
    granted: Type.Boolean(),
    policyVersion: Type.Union([Type.String({ minLength: 1, maxLength: 80 }), Type.Null()]),
    changedAt: Type.Union([UtcTimestampSchema, Type.Null()]),
  },
  closed,
);
export const ChildProfileSchema = Type.Object(
  {
    ...ChildProfileInputSchema.properties,
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    schemaVersion: Type.Literal(2),
    revision: RevisionSchema,
    createdAt: UtcTimestampSchema,
    updatedAt: UtcTimestampSchema,
  },
  closed,
);
export const FamilySnapshotSchema = Type.Object(
  {
    id: IdentifierSchema,
    schemaVersion: Type.Literal(2),
    revision: RevisionSchema,
    createdAt: UtcTimestampSchema,
    updatedAt: UtcTimestampSchema,
    guardianDeclaredAt: Type.Union([UtcTimestampSchema, Type.Null()]),
    adults: Type.Array(FamilyAdultSchema, { minItems: 1, uniqueItems: true }),
    consents: Type.Object(
      { learningRecords: consentState, adultVoice: consentState, artworkSharing: consentState },
      closed,
    ),
    children: Type.Array(ChildProfileSchema),
  },
  closed,
);
const familyOperation = { operationId: IdentifierSchema, expectedRevision: RevisionSchema };
export const FamilyCommandSchema = Type.Union([
  Type.Object({ action: Type.Literal('createFamily'), operationId: IdentifierSchema }, closed),
  Type.Object(
    {
      ...familyOperation,
      action: Type.Literal('setConsent'),
      kind: ConsentKindSchema,
      granted: Type.Boolean(),
      guardianDeclared: Type.Boolean(),
      policyVersion: Type.String({ minLength: 1, maxLength: 80, pattern: '^\\S+$' }),
    },
    closed,
  ),
  Type.Object(
    { ...familyOperation, action: Type.Literal('createChild'), profile: ChildProfileInputSchema },
    closed,
  ),
  Type.Object(
    {
      ...familyOperation,
      action: Type.Literal('updateChild'),
      childId: IdentifierSchema,
      profile: ChildProfileInputSchema,
    },
    closed,
  ),
  Type.Object(
    { ...familyOperation, action: Type.Literal('deleteChild'), childId: IdentifierSchema },
    closed,
  ),
]);
export const FamilyAccessQuerySchema = Type.Object(
  { childId: IdentifierSchema, kind: ConsentKindSchema },
  closed,
);

export const FamilySchemas = {
  FamilyPrincipal: FamilyPrincipalSchema,
  FamilyAdult: FamilyAdultSchema,
  ChildProfileInput: ChildProfileInputSchema,
  FamilySnapshot: FamilySnapshotSchema,
  FamilyCommand: FamilyCommandSchema,
  FamilyAccessQuery: FamilyAccessQuerySchema,
};
export type FamilyContractMap = {
  [Name in keyof typeof FamilySchemas]: Type.Static<(typeof FamilySchemas)[Name]>;
};
export type ConsentKind = Type.Static<typeof ConsentKindSchema>;
export type FamilyPrincipal = Type.Static<typeof FamilyPrincipalSchema>;
export type FamilyAdult = Type.Static<typeof FamilyAdultSchema>;
export type FamilySnapshot = Type.Static<typeof FamilySnapshotSchema>;
export type FamilyCommand = Type.Static<typeof FamilyCommandSchema>;
export type ChildProfile = Type.Static<typeof ChildProfileSchema>;
