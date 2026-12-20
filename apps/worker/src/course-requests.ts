import { z } from 'zod';
import { generatedSchema, SAMPLE_IDS } from './content';
import { settingsSchema, uuid } from './security';

// 课堂处理和 OpenAPI 共用同一组写入合同。成人审核的原始题目仅允许作为修改请求或成人审核结果。
export const courseRequests = {
  answer: z.strictObject({
    operationId: uuid,
    revision: z.number().int(),
    exerciseId: uuid,
    leftId: uuid.nullable(),
    optionId: uuid.nullable(),
    skip: z.boolean(),
    review: z.boolean().default(false),
  }),
  sample: z.strictObject({
    operationId: uuid,
    sampleId: z.enum(SAMPLE_IDS).default('park-morning'),
  }),
  generate: z.strictObject({
    operationId: uuid,
    source: z.string(),
    difficulty: z.enum(['L', 'M', 'H']),
    confirmed: z.literal(true),
  }),
  cancel: z.strictObject({ operationId: uuid, jobId: uuid }),
  illustrate: z.strictObject({
    operationId: uuid,
    revision: z.number().int(),
    confirmed: z.literal(true),
  }),
  focus: z.strictObject({
    operationId: uuid,
    revision: z.number().int(),
    wordIds: z.array(uuid).min(2).max(3),
  }),
  edit: z.strictObject({ operationId: uuid, revision: z.number().int(), raw: generatedSchema }),
  audio: z.strictObject({
    operationId: uuid,
    lessonId: uuid,
    revision: z.number().int(),
    checks: z.array(z.literal(true)).length(5),
    confirmed: z.literal(true),
  }),
  approve: z.strictObject({
    operationId: uuid,
    revision: z.number().int(),
    checks: z.array(z.literal(true)).length(5),
    settings: settingsSchema,
  }),
  event: z.strictObject({
    operationId: uuid,
    kind: z.enum([
      'sentence',
      'word',
      'favorite',
      'unfavorite',
      'hint',
      'adultHelp',
      'replay',
      'rest',
    ]),
    targetId: z.string().max(36),
  }),
  finish: z.strictObject({ operationId: uuid, reason: z.enum(['completed', 'early']) }),
  adopt: z.strictObject({}),
  unlock: z.strictObject({}),
  heartbeat: z.strictObject({}),
  close: z.strictObject({}),
} as const;

// 在入口处只接受公开操作，内部资源读取与身份检查不作为公共命令。
export const courseReadActions = ['review', 'report'] as const;
export const publicCourseRoutes = [...courseReadActions, ...Object.keys(courseRequests)].map(
  (name) => 'course/' + name,
);
