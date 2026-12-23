import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { TELLTALE_VERSION } from '../src/course.ts';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const text = { type: 'string' };
const integer = { type: 'integer' };
const number = { type: 'number' };
const bool = { type: 'boolean' };
const nullable = (schema) => ({ anyOf: [schema, { type: 'null' }] });
const object = (properties, required = Object.keys(properties), additionalProperties = false) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties,
});
const array = (items) => ({ type: 'array', items });
const asJson = (schema) => ({ 'application/json': { schema } });
const gradeBand = { type: 'string', enum: ['1-2', '3-4', '5-6'] };
const difficulty = { type: 'string', enum: ['L', 'M', 'H'] };

const schemas = {
  Error: object({
    error: object({ code: text, message: text, retryable: bool }, ['code', 'message']),
  }),
  Capabilities: object({
    generation: bool,
    speech: bool,
    aiImage: bool,
    recordProtected: bool,
    version: text,
  }),
  LessonSentence: object({ en: text, zh: text, illustration: text, audioUrl: text }, ['en', 'zh']),
  LessonWord: object(
    { word: text, meaning: text, sentenceIndex: integer, illustration: text, audioUrl: text },
    ['word', 'meaning', 'sentenceIndex'],
  ),
  LessonData: object(
    {
      title: text,
      titleEn: text,
      gradeBand,
      difficulty,
      source: { type: 'string', enum: ['sample', 'custom'] },
      sampleId: text,
      sentences: array({ $ref: '#/components/schemas/LessonSentence' }),
      words: array({ $ref: '#/components/schemas/LessonWord' }),
      choice: object({
        prompt: text,
        options: array(text),
        correct: integer,
        wordIndex: integer,
        hint: text,
      }),
      match: object({ wordIndices: array(integer), hint: text }),
      cloze: object({
        sentenceIndex: integer,
        wordIndex: integer,
        sentence: text,
        options: array(text),
        correct: integer,
        hint: text,
      }),
      coverIllustration: text,
    },
    [
      'title',
      'titleEn',
      'gradeBand',
      'difficulty',
      'source',
      'sentences',
      'words',
      'choice',
      'match',
      'cloze',
      'coverIllustration',
    ],
  ),
  LessonPlanStep: object({
    title: text,
    minutes: integer,
    action: text,
    prompt: text,
    backup: text,
  }),
  LessonPlanResponse: object({
    theme: text,
    gradeBand,
    groupSize: integer,
    minutes: { type: 'integer', enum: [20, 25, 30] },
    source: { type: 'string', enum: ['ai', 'template'] },
    steps: array({ $ref: '#/components/schemas/LessonPlanStep' }),
  }),
  PilotRecord: object({
    id: text,
    createdAt: text,
    gradeBand,
    childCount: integer,
    storyCount: integer,
    preAvg: nullable(number),
    postAvg: nullable(number),
    note: text,
  }),
  PilotIteration: object({
    id: text,
    createdAt: text,
    version: text,
    feedback: text,
    changeSummary: text,
  }),
  PilotImpactSummary: object({
    totals: object({ children: integer, classes: integer, stories: integer }),
    wordGain: object({
      preAvg: nullable(number),
      postAvg: nullable(number),
      delta: nullable(number),
      measuredClasses: integer,
    }),
    trainedVolunteers: integer,
    iterations: object({
      count: integer,
      items: array({ $ref: '#/components/schemas/PilotIteration' }),
    }),
    records: array({ $ref: '#/components/schemas/PilotRecord' }),
  }),
};

const paths = {
  '/api/v1/capabilities': {
    get: {
      operationId: 'getCapabilities',
      summary: '读取当前可用能力开关',
      responses: {
        200: { description: 'OK', content: asJson({ $ref: '#/components/schemas/Capabilities' }) },
      },
    },
  },
  '/api/v1/lesson/generate': {
    post: {
      operationId: 'generateLesson',
      summary: '根据儿童中文故事生成分级英文故事、词卡与小游戏',
      requestBody: {
        required: true,
        content: asJson(object({ story: text, gradeBand, sampleId: text }, ['story', 'gradeBand'])),
      },
      responses: {
        200: { description: 'OK', content: asJson({ $ref: '#/components/schemas/LessonData' }) },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/lesson/plan': {
    post: {
      operationId: 'generateLessonPlan',
      summary: '一键生成 20/25/30 分钟教学大纲',
      requestBody: {
        required: true,
        content: asJson(
          object({
            theme: text,
            gradeBand,
            groupSize: integer,
            minutes: { type: 'integer', enum: [20, 25, 30] },
            useAI: bool,
          }),
        ),
      },
      responses: {
        200: {
          description: 'OK',
          content: asJson({ $ref: '#/components/schemas/LessonPlanResponse' }),
        },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/lesson/image': {
    post: {
      operationId: 'generateLessonImage',
      summary: '可选：生成一张 AI 绘本配图',
      requestBody: {
        required: true,
        content: asJson(object({ titleEn: text, storyHint: text })),
      },
      responses: {
        200: { description: 'OK', content: asJson(object({ imageDataUrl: text })) },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/speech/asr': {
    post: {
      operationId: 'transcribeSpeech',
      summary: '上传 WAV 录音并转为中文文字',
      requestBody: {
        required: true,
        content: { 'audio/wav': { schema: { type: 'string', format: 'binary' } } },
      },
      responses: {
        200: { description: 'OK', content: asJson(object({ text })) },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/speech/tts': {
    post: {
      operationId: 'synthesizeSpeech',
      summary: '将英文句子或单词合成为 MP3 朗读音频',
      requestBody: {
        required: true,
        content: asJson(object({ text, slow: bool }, ['text'])),
      },
      responses: {
        200: {
          description: 'OK',
          content: { 'audio/mpeg': { schema: { type: 'string', format: 'binary' } } },
        },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/impact/summary': {
    get: {
      operationId: 'getImpactSummary',
      summary: '公开读取 4 项公益申请统计指标与匿名课次记录',
      responses: {
        200: {
          description: 'OK',
          content: asJson({ $ref: '#/components/schemas/PilotImpactSummary' }),
        },
      },
    },
  },
  '/api/v1/impact/records': {
    post: {
      operationId: 'addImpactRecord',
      summary: '凭活动暗号提交 1 分钟课后记录',
      requestBody: {
        required: true,
        content: asJson(
          object(
            {
              code: text,
              gradeBand,
              childCount: integer,
              storyCount: integer,
              preAvg: nullable(number),
              postAvg: nullable(number),
              note: text,
            },
            ['code', 'gradeBand', 'childCount', 'storyCount'],
          ),
        ),
      },
      responses: {
        201: {
          description: 'Created',
          content: asJson({ $ref: '#/components/schemas/PilotImpactSummary' }),
        },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
  '/api/v1/impact/meta': {
    post: {
      operationId: 'updateImpactMeta',
      summary: '凭活动暗号更新已培训志愿者人数或新增反馈改版日志',
      requestBody: {
        required: true,
        content: asJson(
          object(
            {
              code: text,
              trainedVolunteers: integer,
              iteration: object({ version: text, feedback: text, changeSummary: text }),
            },
            ['code'],
          ),
        ),
      },
      responses: {
        200: {
          description: 'OK',
          content: asJson({ $ref: '#/components/schemas/PilotImpactSummary' }),
        },
        default: { $ref: '#/components/responses/Failure' },
      },
    },
  },
};

const document = {
  openapi: '3.1.0',
  info: {
    title: 'TellTale English',
    version: TELLTALE_VERSION,
    description:
      '零登录公益英语故事课堂接口。上课、备课与示范无需登录或口令；仅课后正式试点登记需活动暗号。',
  },
  servers: [{ url: '/' }],
  paths,
  components: {
    schemas,
    responses: {
      Failure: {
        description: '请求未完成，请参考错误代码和提示文案处理。',
        content: asJson({ $ref: '#/components/schemas/Error' }),
      },
    },
  },
};

const json = JSON.stringify(document, null, 2) + '\n';
const hash = createHash('sha256').update(json).digest('hex') + '\n';
const fingerprint = path.join(directory, 'src/generated/openapi.sha256');
if (process.argv.includes('--check')) {
  assert.equal(readFileSync(fingerprint, 'utf8'), hash, 'OpenAPI 已发生变化，请核对后重新生成。');
} else {
  writeFileSync(fingerprint, hash);
}
mkdirSync(path.join(directory, 'dist'), { recursive: true });
writeFileSync(path.join(directory, 'dist/openapi.json'), json);
console.log(
  JSON.stringify({
    openapi: document.openapi,
    paths: Object.keys(paths).length,
    sha256: hash.trim(),
  }),
);
