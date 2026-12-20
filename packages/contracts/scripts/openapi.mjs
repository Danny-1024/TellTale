import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { FamilySchemas } from '../src/family-schemas.ts';
import { FamilyRecordSchemas } from '../src/family-records.ts';
import { TELLTALE_VERSION } from '../src/course.ts';
import { createSchema, settingsSchema } from '../../../apps/worker/src/security.ts';
import { generatedSchema } from '../../../apps/worker/src/content.ts';
import { courseRequests, publicCourseRoutes } from '../../../apps/worker/src/course-requests.ts';
import { auth } from '../../../apps/worker/src/account-http.ts';
import { verification } from '../../../apps/worker/src/shared.ts';

// 仅引用面向浏览器的合同。身份断言、答案提交密钥和内部 Durable Object 方法不构成公开接口。
const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = (name) => ({ $ref: '#/components/schemas/' + name });
const text = { type: 'string' },
  integer = { type: 'integer' },
  bool = { type: 'boolean' },
  uuid = { ...text, format: 'uuid' };
const object = (properties, required = Object.keys(properties), additionalProperties = false) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties,
});
const list = (items) => ({ type: 'array', items });
const maybe = (item) => ({ anyOf: [item, { type: 'null' }] });
const choices = (...values) => ({ type: 'string', enum: values });
const schema = (validator) => {
  const value = validator.toJSONSchema({ target: 'draft-2020-12', io: 'input' });
  delete value.$schema;
  return value;
};
const empty = object({});
const option = object({ id: uuid, text });
const sentence = object({
  id: uuid,
  en: text,
  zh: text,
  imageUrl: maybe(text),
  imageAlt: maybe(text),
  audioUrl: maybe(text),
});
const word = object(
  {
    id: uuid,
    word: text,
    meaning: text,
    sentenceId: uuid,
    imageUrl: maybe(text),
    audioUrl: maybe(text),
  },
  ['id', 'word', 'meaning', 'sentenceId', 'imageUrl'],
);
const attempt = object(
  {
    id: uuid,
    exerciseId: uuid,
    targetId: uuid,
    result: choices('correct', 'incorrect', 'skipped'),
    evidence: choices('independent', 'supported', 'retry', 'skipped'),
    createdAt: text,
    support: list(choices('hint', 'adultHelp', 'replay')),
  },
  ['id', 'exerciseId', 'targetId', 'result', 'evidence', 'createdAt'],
);
const exercise = object({
  id: uuid,
  type: choices('choice', 'match', 'cloze'),
  prompt: text,
  sentence: maybe(text),
  options: list(option),
  left: list(option),
  right: list(option),
  targetWordIds: list(uuid),
  replaySentenceId: uuid,
});
const result = object({ session: ref('Session'), csrf: text, runtime: text }, ['session']);
const progress = object({ checked: integer, total: integer });
const job = object(
  {
    id: uuid,
    status: choices('running', 'queued', 'ready', 'failed', 'cancelled'),
    stage: text,
    attempts: integer,
    error: maybe(text),
    kind: choices('images', 'audio'),
    audioProgress: progress,
    imageProgress: progress,
  },
  ['id', 'status', 'stage', 'attempts', 'error'],
  true,
);
const summary = object({
  reason: choices('completed', 'early'),
  sentences: integer,
  words: integer,
  completed: integer,
  skipped: integer,
  attempts: list(attempt),
  suggestion: text,
  finishedAt: maybe(text),
  wordResults: list(
    object(
      {
        wordId: uuid,
        word: text,
        meaning: text,
        status: choices(
          'unpracticed',
          'needs_retry',
          'skipped',
          'independent',
          'supported',
          'retry',
        ),
        attempts: list(attempt),
      },
      undefined,
      true,
    ),
  ),
});
const session = object(
  {
    id: uuid,
    mode: choices('adult', 'child'),
    phase: choices('prepare', 'review', 'learning', 'finished'),
    kind: choices('family', 'class', 'sample'),
    settings: ref('Settings'),
    lesson: maybe(ref('Lesson')),
    job: maybe(ref('Job')),
    summary: maybe(ref('Summary')),
    expiresAt: integer,
  },
  undefined,
  true,
);
const account = object(
  { mode: choices('adult', 'child'), expiresAt: integer, csrf: text, code: text },
  ['mode', 'expiresAt'],
);
const content = object(
  {
    id: uuid,
    revision: integer,
    title: text,
    titleEn: text,
    difficulty: choices('L', 'M', 'H'),
    source: choices('custom', 'sample'),
    sentences: { ...list(sentence), minItems: 3, maxItems: 5 },
    words: { ...list(word), minItems: 5, maxItems: 5 },
    exercises: { ...list(exercise), minItems: 3, maxItems: 3 },
  },
  undefined,
  true,
);
const schemas = {
  FamilyCommand: FamilySchemas.FamilyCommand,
  FamilySnapshot: FamilySchemas.FamilySnapshot,
  ...Object.fromEntries(
    [
      'LearningRecord',
      'ReviewItem',
      'FamilySuggestion',
      'SuggestionActionInput',
      'FamilyShare',
      'ShareCreateInput',
      'DataTask',
      'DataTaskCreateInput',
      'FamilyExport',
    ].map((name) => [name, FamilyRecordSchemas[name]]),
  ),
  SignIn: schema(auth),
  Recipient: schema(verification),
  NewSession: schema(createSchema),
  Settings: schema(settingsSchema),
  Lesson: content,
  Session: session,
  Job: job,
  Summary: summary,
  CourseResult: result,
  Attempt: attempt,
  AdultReview: object(
    {
      lesson: ref('Lesson'),
      answers: { type: 'object' },
      hints: { type: 'object' },
      raw: maybe(schema(generatedSchema)),
      illustrations: text,
    },
    undefined,
    true,
  ),
  Error: object(
    { error: { oneOf: [text, object({ code: text, message: text }, undefined, true)] } },
    undefined,
    true,
  ),
};
const paths = {};
const ids = new Set();
const asJson = (value) => ({ 'application/json': { schema: value } });
// 固定窗口在提示和响应头中同时说明等待时间。实时课堂容量和口令锁定遵从各自的处理说明。
const quotaFailure = (maximum, fixedOnly = false) => ({
  429: {
    description: fixedOnly
      ? '操作频率已达上限。提示中提供北京时间，等待后请手动重试。'
      : '固定窗口达到上限时返回 RATE_LIMITED 和北京时间。其他限制请按具体提示处理，不要自动重发。',
    headers: {
      'Retry-After': {
        description: '达到固定窗口上限后，距离可重试时刻的秒数。',
        required: fixedOnly,
        schema: { type: 'integer', minimum: 1, maximum },
      },
    },
    content: asJson(ref('Error')),
  },
});
const binary = (type) => ({ [type]: { schema: { type: 'string', format: 'binary' } } });
const param = (name, inside, description, shape = text, required = true) => ({
  name,
  in: inside,
  description,
  schema: shape,
  required,
});
const header = (name, description, required = true, shape = text) =>
  param(name, 'header', description, shape, required);
const child = param('childId', 'query', '当前成人获准查看的儿童', uuid);
const view = header('X-Record-View', '重新验证后取得，限同一儿童、同一会话，十分钟有效。');
const proof = header('X-Adult-Code', '当前成人的个人登录码或本课六位口令，按操作类型选择。');
const runtime = header('X-Runtime-Token', '交给儿童时产生的当课运行凭据。');
const allowRuntime = {
  ...runtime,
  required: false,
  description: '儿童模式需要本次运行凭据，成人模式不发送。',
};
const family = [{ Family: [] }],
  course = [{ Course: [] }];
const csrf = header('X-CSRF-Token', '使用当前家庭或课堂会话的 CSRF 值。');
const writeHeaders = [
  header('Origin', '与应用同源，由浏览器设置。'),
  header('X-Telltale-Request', '由本站发起。', true, { const: '1', type: 'string' }),
];

function route(method, endpoint, summary, options = {}) {
  const resource = endpoint.startsWith('health/') ? '/' + endpoint : '/api/v1/' + endpoint;
  const tag = resource.startsWith('/health/') ? 'health' : endpoint.split('/')[0];
  const verb = method.toLowerCase();
  const operationId = verb + '_' + endpoint.replaceAll('/', '_').replaceAll(/[{}-]/g, '');
  assert(!ids.has(operationId));
  ids.add(operationId);
  const write = ['post', 'delete'].includes(verb);
  const parameters = [
    ...(write ? writeHeaders : []),
    ...(write && options.csrf !== false ? [csrf] : []),
    ...(options.params ?? []),
  ];
  const success = { description: options.note ?? '操作成功。' };
  if (verb !== 'head')
    success.content = options.type
      ? binary(options.type)
      : asJson(options.result ?? { type: 'object' });
  const operation = {
    operationId,
    summary,
    tags: [tag],
    security: options.security ?? [],
    parameters,
    responses: {
      [options.status ?? 200]: success,
      ...(options.failureResponses ?? {}),
      default: { $ref: '#/components/responses/Failure' },
    },
  };
  if (options.body)
    operation.requestBody = {
      required: true,
      content: options.body === 'wav' ? binary('audio/wav') : asJson(options.body),
    };
  if (options.description) operation.description = options.description;
  paths[resource] ??= {};
  assert(!paths[resource][verb]);
  paths[resource][verb] = operation;
}

// 公开接口只包含浏览器实际可以调用的操作。家庭记录和复习结果随结课写入，没有手工补交入口。
for (const [name, summary] of [
  ['live', '进程存活'],
  ['ready', '配置、存储和备份就绪'],
]) {
  for (const method of ['get', 'head'])
    route(method, 'health/' + name, summary, {
      note:
        name === 'ready'
          ? '就绪。容器响应另含 X-TellTale-Build、X-TellTale-Config、X-TellTale-Prompt、X-TellTale-Schema 和 X-TellTale-Recovery。'
          : '运行中。',
    });
}
route('get', 'capabilities', '查看可用的学习服务', {
  result: object({
    generation: bool,
    illustrations: bool,
    illustrationSource: maybe(choices('local', 'openai')),
    model: text,
    family: bool,
    speech: bool,
    version: text,
  }),
});
route('post', 'family/session', '创建、登录或加入一个家庭', {
  body: ref('SignIn'),
  csrf: false,
  status: 201,
  result: account,
  description: '新登录码只显示一次。每位成人独立登录。',
  // 创建、登录及加入按操作分开限额，时间来自实际窗口，不依赖发起请求的设备时钟。
  failureResponses: quotaFailure(3600, true),
});
route('get', 'family/session', '读取家庭登录状态', { security: family, result: account });
route('delete', 'family/session', '退出家庭登录', {
  security: family,
  result: object({ closed: bool }),
});
route('post', 'family/invitations', '创建一次性成人邀请', {
  security: family,
  params: [proof],
  body: empty,
  result: object({ code: text, expiresIn: integer }),
});
route('delete', 'family/invitations', '撤回未使用邀请', {
  security: family,
  params: [proof],
  result: object({ revoked: bool }),
});
route('post', 'family/record-access', '验证当前成人并选择一个儿童的记录', {
  security: family,
  params: [proof],
  body: object({ childId: uuid }),
  result: object({ view: text, expiresIn: integer }),
});
route('get', 'family', '读取家庭和分项授权', {
  security: family,
  result: object({ family: maybe(ref('FamilySnapshot')), csrf: text }),
});
route('post', 'family/commands', '更新档案或分项授权', {
  security: family,
  params: [{ ...proof, required: false, description: '删除档案或撤回授权时必填。' }],
  body: ref('FamilyCommand'),
  result: object({ family: ref('FamilySnapshot'), childId: maybe(uuid) }),
});
const recordParams = [child, view];
route('get', 'family/records', '按儿童分页查询课程记录', {
  security: family,
  params: [...recordParams, param('before', 'query', '上一页最后一条学习记录的编号', uuid, false)],
  result: list(ref('LearningRecord')),
});
route('get', 'family/reviews', '查询复习词语', {
  security: family,
  params: recordParams,
  result: list(ref('ReviewItem')),
});
route('get', 'family/suggestion', '读取陪伴建议', {
  security: family,
  params: recordParams,
  result: maybe(ref('FamilySuggestion')),
});
route('post', 'family/suggestions', '采用、取消或反馈建议', {
  security: family,
  params: [view],
  body: ref('SuggestionActionInput'),
  result: ref('FamilySuggestion'),
});
route('get', 'family/artwork', '下载指定记录的绘本', {
  security: family,
  params: [...recordParams, param('recordId', 'query', '学习记录', uuid)],
  type: 'image/png',
});
route('get', 'family/shares', '查看指定儿童的分享列表', {
  security: family,
  params: recordParams,
  result: list(ref('FamilyShare')),
});
route('post', 'family/shares', '创建限定对象的只读分享', {
  security: family,
  params: [proof],
  body: ref('ShareCreateInput'),
  result: object({ share: ref('FamilyShare'), token: text, code: text }),
  note: '私下分开转交分享链接和接收码。',
});
route('delete', 'family/shares/{shareId}', '立即撤回分享', {
  security: family,
  params: [proof, param('shareId', 'path', '分享编号', uuid)],
});
route('post', 'family/data-tasks', '导出、删除档案或注销', {
  security: family,
  params: [proof],
  body: ref('DataTaskCreateInput'),
  result: object({ task: ref('DataTask'), export: ref('FamilyExport'), downloadToken: text }, [
    'task',
  ]),
});
route('get', 'family/data-tasks/{taskId}', '查看数据任务状态', {
  security: family,
  params: [param('taskId', 'path', '任务编号', uuid)],
  result: ref('DataTask'),
});
route('get', 'family/exports/{exportId}/download', '下载当前成人导出的资料', {
  security: family,
  params: [
    param('exportId', 'path', '导出编号', uuid),
    header('X-Download-Token', '本次下载凭证，有效期 30 分钟。'),
  ],
  type: 'application/zip',
});
route('post', 'shared/verify', '校验一次性接收码并建立只读访问', {
  csrf: false,
  body: ref('Recipient'),
  failureResponses: quotaFailure(600, true),
  result: object({ verified: bool }),
});
for (const [name, summary] of [
  ['content', '获取已授权的只读分享'],
  ['artwork', '获取分享中的绘本'],
]) {
  route('get', 'shared/' + name, summary, {
    params: [header('X-Share-Link', '分享页从地址片段读取的链接凭证。')],
    description:
      '还需浏览器持有验证成功时签发的当前分享专属 HttpOnly Cookie。未通过验证或已撤销时不可读。',
    type: name === 'artwork' ? 'image/png' : undefined,
  });
}
route('post', 'session', '建立家庭课程、机构课堂或不留档示例课', {
  csrf: false,
  body: ref('NewSession'),
  failureResponses: quotaFailure(3600),
  status: 201,
  security: [{}, ...family],
  params: [{ ...csrf, required: false, description: '家庭开课必须携带家庭 CSRF。' }],
  result,
  description: '家庭课程须登录且有长期记录授权。机构及不留档示例课需先退出家庭并另设六位口令。',
});
route('get', 'session', '读取当前课堂和任务进度', {
  security: course,
  params: [allowRuntime],
  result,
});
route('get', 'course/review', '仅成人可读取待审材料与答案', {
  security: course,
  result: ref('AdultReview'),
});
route('get', 'course/report', '读取已完成或提前结束的练习结果', {
  security: course,
  params: [allowRuntime],
  result: object({ lesson: ref('Lesson'), summary: ref('Summary') }, undefined, true),
});
for (const [key, type, name] of [
  ['audio', 'audio/mpeg', '听读音频'],
  ['media', 'image/png', '当前课堂配图'],
]) {
  route('get', 'course/' + key + '/{resourceId}', name, {
    security: course,
    params: [
      param('resourceId', 'path', '当前版本资源标识', uuid),
      key === 'audio' ? runtime : allowRuntime,
    ],
    type,
  });
}
for (const name of ['family', 'course']) {
  const isClass = name === 'course';
  route('post', name + '/speech/asr', '成人确认后转写' + (isClass ? '机构' : '家庭') + '录音', {
    body: 'wav',
    failureResponses: quotaFailure(3600),
    security: isClass ? course : [{ Family: [], Course: [] }],
    params: [
      header('X-Voice-Confirmed', '本次已确认发送。', true, { type: 'string', const: '1' }),
      header('X-Audio-Duration-Ms', '录音时长，服务端另核对采样。', false, {
        type: 'integer',
        minimum: 0,
        maximum: 60000,
      }),
      isClass ? proof : { ...child, required: false },
    ],
    result: object({ text }),
    description:
      '单声道 PCM WAV，最长 60 秒、最大 3 MB。仅处理本次成人录音，转写结果可修改。儿童跟读不录音。',
  });
}

const labels = {
  sample: '载入已选示例',
  generate: '提交已确认的自编故事',
  edit: '修改课程并更新审核版本',
  focus: '选择重点练习词',
  illustrate: '确认配图',
  audio: '批准后准备本版朗读',
  approve: '交给儿童并签发运行令牌',
  cancel: '取消待处理任务',
  event: '记录学习或求助事件',
  answer: '确认作答、跳过或重做',
  finish: '完成或提前结束本课',
  unlock: '验证并切回成人',
  heartbeat: '续期活动课堂',
  adopt: '保存本课建议',
  close: '清理本课',
};
const responses = {
  event: { oneOf: [object({ hint: text }), object({ recorded: bool })] },
  answer: object({ attempt: ref('Attempt'), message: text, mistakes: list({ type: 'object' }) }),
  heartbeat: object({ expiresAt: integer }),
  adopt: object({ childId: uuid }, undefined, true),
  close: object({ closed: bool }),
};
for (const [name, validator] of Object.entries(courseRequests)) {
  assert(labels[name]);
  const params = ['event', 'answer', 'finish'].includes(name)
    ? [runtime]
    : name === 'unlock'
      ? [{ ...proof, required: false, description: '从儿童模式返回时必须验证。' }]
      : name === 'heartbeat'
        ? [allowRuntime]
        : [];
  route('post', 'course/' + name, labels[name], {
    security: course,
    params,
    body: schema(validator),
    result: responses[name] ?? ref('CourseResult'),
  });
}
for (const endpoint of publicCourseRoutes) assert(paths['/api/v1/' + endpoint]);
const document = {
  openapi: '3.1.0',
  info: {
    title: 'TellTale English',
    version: TELLTALE_VERSION,
    description:
      '浏览器同源接口。使用服务签发的会话，禁止在 URL、日志或示例中放入私人内容和凭据。家庭课程同时校验家庭身份，仅在当前审核版本内提供儿童朗读。',
  },
  servers: [{ url: '/' }],
  paths,
  components: {
    securitySchemes: {
      Family: { type: 'apiKey', in: 'cookie', name: '__Host-telltale_family' },
      Course: { type: 'apiKey', in: 'cookie', name: '__Host-telltale_session' },
    },
    schemas,
    responses: {
      Failure: {
        description:
          '请求未完成。根据 HTTP 状态及错误代码处理无权访问、版本冲突、额度、输入或服务错误。',
        content: asJson(ref('Error')),
      },
    },
  },
};
const json = JSON.stringify(document, null, 2) + '\n';
const hash = createHash('sha256').update(json).digest('hex') + '\n';
const fingerprint = path.join(directory, 'src/generated/openapi.sha256');
if (process.argv.includes('--check'))
  assert.equal(readFileSync(fingerprint, 'utf8'), hash, 'OpenAPI 已发生变化，请核对后重新生成。');
else writeFileSync(fingerprint, hash);
mkdirSync(path.join(directory, 'dist'), { recursive: true });
writeFileSync(path.join(directory, 'dist/openapi.json'), json);
console.log(
  JSON.stringify({
    openapi: document.openapi,
    paths: Object.keys(paths).length,
    operations: ids.size,
    sha256: hash.trim(),
  }),
);
