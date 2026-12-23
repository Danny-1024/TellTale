import { z } from 'zod';
import {
  GRADE_BAND_DIFFICULTY,
  hasContactInformation,
  inspectStoryInput,
  TELLTALE_VERSION,
  type CapabilitiesResponse,
  type LessonData,
  type LiveResponse,
} from '@telltale/contracts';
import { createContent, type GeneratedStory } from './content';
import { localSvgDataUrl } from './illustration-local';
import { generateLessonPlan } from './lesson-plan';
import { generateSingleIllustrationDataUrl, type IllustrationEnvironment } from './openai-images';
import { generateStory, ProviderError } from './provider';
import {
  digest,
  equalToken,
  HttpError,
  readJson,
  requireCondition,
  requireQuota,
} from './security';
import { speechConfigured } from './speech';
import { handleAsr, handleTts } from './speech-http';

export { TrafficQuota } from './quota';
export { ImpactStore } from './impact-store';
export { CourseRoom, FamilyStore, OrgStore } from './archived-stores';

const baseHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const gradeBandSchema = z.enum(['1-2', '3-4', '5-6']);

const lessonGenerateSchema = z.strictObject({
  story: z.string().max(600),
  gradeBand: gradeBandSchema,
  sampleId: z.string().max(64).optional(),
});

const lessonPlanSchema = z.strictObject({
  theme: z.string().trim().min(1).max(40),
  gradeBand: gradeBandSchema,
  groupSize: z.number().int().min(1).max(20),
  minutes: z.union([z.literal(20), z.literal(25), z.literal(30)]),
  useAI: z.boolean(),
});

const lessonImageSchema = z.strictObject({
  titleEn: z.string().trim().min(1).max(120),
  storyHint: z.string().trim().min(1).max(300),
});

const pilotRecordSchema = z.strictObject({
  code: z.string().trim().min(1).max(128),
  gradeBand: gradeBandSchema,
  childCount: z.number().int().min(1).max(200),
  storyCount: z.number().int().min(0).max(50),
  preAvg: z.number().min(0).max(5).nullable().optional(),
  postAvg: z.number().min(0).max(5).nullable().optional(),
  note: z.string().trim().max(240).optional(),
});

const pilotMetaSchema = z.strictObject({
  code: z.string().trim().min(1).max(128),
  trainedVolunteers: z.number().int().min(0).max(10000).optional(),
  iteration: z
    .strictObject({
      version: z.string().trim().min(1).max(32),
      feedback: z.string().trim().min(1).max(200),
      changeSummary: z.string().trim().min(1).max(240),
    })
    .optional(),
});

function hasPrivacyRisk(text: string): boolean {
  return (
    hasContactInformation(text) || /[<>]|微信号|身份证|就读于|家庭住址|手机号码|学校名/u.test(text)
  );
}

function assertWriteOrigin(request: Request) {
  const url = new URL(request.url);
  requireCondition(
    request.headers.get('origin') === url.origin &&
      request.headers.get('x-telltale-request') === '1',
    403,
    'ORIGIN_INVALID',
    '请求来源验证失败。',
  );
}

function assertRecordCode(env: IllustrationEnvironment, provided: string) {
  const expected = env.PILOT_RECORD_CODE?.trim();
  requireCondition(
    Boolean(expected),
    403,
    'RECORD_CODE_NOT_CONFIGURED',
    '服务端尚未配置试点活动暗号（PILOT_RECORD_CODE）。',
  );
  requireCondition(
    equalToken(provided.trim(), expected!),
    403,
    'INVALID_RECORD_CODE',
    '活动暗号不正确，请向项目负责人确认后再提交。',
  );
}

function buildLessonData(
  raw: GeneratedStory,
  gradeBand: '1-2' | '3-4' | '5-6',
  difficulty: 'L' | 'M' | 'H',
  sampleId?: string,
): LessonData {
  return {
    title: raw.title,
    titleEn: raw.titleEn,
    gradeBand,
    difficulty,
    source: sampleId ? 'sample' : 'custom',
    ...(sampleId ? { sampleId } : {}),
    sentences: raw.sentences.map((sentence, index) => ({
      en: sentence.en,
      zh: sentence.zh,
      illustration: localSvgDataUrl(sentence.en, index + 1, false),
    })),
    words: raw.words.map((word, index) => ({
      word: word.word,
      meaning: word.meaning,
      sentenceIndex: word.sentenceIndex,
      illustration: localSvgDataUrl(
        `${word.word} ${raw.sentences[word.sentenceIndex]?.en ?? ''}`,
        index + 1,
        true,
      ),
    })),
    choice: raw.choice,
    match: raw.match,
    cloze: raw.cloze,
    coverIllustration: localSvgDataUrl(`${raw.titleEn} ${raw.sentences[0]?.en ?? ''}`, 0, false),
  };
}

export default {
  async fetch(request: Request, env: IllustrationEnvironment): Promise<Response> {
    const pathname = new URL(request.url).pathname;

    if (pathname === '/health/live') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return Response.json(
          { error: 'Method not allowed' },
          { status: 405, headers: { ...baseHeaders, Allow: 'GET, HEAD' } },
        );
      }
      const body: LiveResponse = {
        status: 'alive',
        service: 'telltale-api',
        requestId: crypto.randomUUID(),
      };
      const response = Response.json(body, { headers: baseHeaders });
      return request.method === 'HEAD'
        ? new Response(null, { headers: response.headers })
        : response;
    }

    if (pathname === '/health/ready') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return Response.json(
          { error: 'Method not allowed' },
          { status: 405, headers: { ...baseHeaders, Allow: 'GET, HEAD' } },
        );
      }
      let ready = false;
      try {
        ready =
          Boolean(env.DEEPSEEK_API_KEY && env.QUOTAS && env.IMPACT) &&
          (await env.QUOTAS.getByName('readiness').ready()) &&
          (await env.IMPACT.getByName('pilot-v1').ready());
      } catch {
        console.error(JSON.stringify({ stage: 'readiness', errorCode: 'STORAGE_UNAVAILABLE' }));
      }
      const response = Response.json(
        {
          status: ready ? 'ready' : 'unavailable',
          service: 'telltale-api',
          version: TELLTALE_VERSION,
          requestId: crypto.randomUUID(),
        },
        { status: ready ? 200 : 503, headers: baseHeaders },
      );
      return request.method === 'HEAD'
        ? new Response(null, { status: response.status, headers: response.headers })
        : response;
    }

    if (!pathname.startsWith('/api/v1/')) {
      return Response.json({ error: 'Not found' }, { status: 404, headers: baseHeaders });
    }

    try {
      const ipHash = await digest(request.headers.get('cf-connecting-ip') ?? 'local');

      if (pathname === '/api/v1/capabilities' && request.method === 'GET') {
        const body: CapabilitiesResponse = {
          generation: Boolean(env.DEEPSEEK_API_KEY),
          speech: Boolean(speechConfigured(env)),
          aiImage: Boolean(env.OPENAI_API_KEY),
          recordProtected: Boolean(env.PILOT_RECORD_CODE?.trim()),
          version: TELLTALE_VERSION,
        };
        return Response.json(body, { headers: baseHeaders });
      }

      if (pathname === '/api/v1/impact/summary' && request.method === 'GET') {
        const summary = await env.IMPACT.getByName('pilot-v1').summary();
        return Response.json(summary, { headers: baseHeaders });
      }

      if (pathname === '/api/v1/lesson/generate' && request.method === 'POST') {
        assertWriteOrigin(request);
        const input = lessonGenerateSchema.parse(await readJson(request));
        const inspected = inspectStoryInput(input.story);
        requireCondition(
          !inspected.issue,
          400,
          inspected.issue?.code ?? 'INPUT_INVALID',
          inspected.issue?.message ?? '故事内容不符合要求。',
        );
        requireCondition(
          Boolean(env.DEEPSEEK_API_KEY),
          503,
          'GENERATION_DISABLED',
          '故事生成服务暂未配置，你可以先选择内置示范故事开始上课。',
        );
        const retryAt = await env.QUOTAS.getByName(`gen:${ipHash}`).reserveOrRetryAt(
          'lesson-generate',
          20,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '生成故事', '也可以先选择示范故事上课。');

        const difficulty = GRADE_BAND_DIFFICULTY[input.gradeBand];
        const deadline = Date.now() + 30_000;
        let correction = '';
        let generated: { raw: GeneratedStory } | undefined;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            generated = await generateStory(
              env.DEEPSEEK_API_KEY!,
              inspected.source,
              difficulty,
              deadline,
              correction,
              [],
              request.signal,
              { gradeBand: input.gradeBand },
            );
            break;
          } catch (error) {
            if (attempt === 2) throw error;
            correction =
              error instanceof Error ? error.message.slice(0, 180) : 'Output failed validation.';
          }
        }
        // Validate content consistency strictly before returning
        createContent(generated!.raw, difficulty, 'custom');
        const lesson = buildLessonData(generated!.raw, input.gradeBand, difficulty, input.sampleId);
        return Response.json(lesson, { headers: baseHeaders });
      }

      if (pathname === '/api/v1/lesson/plan' && request.method === 'POST') {
        assertWriteOrigin(request);
        const input = lessonPlanSchema.parse(await readJson(request));
        requireCondition(
          !hasPrivacyRisk(input.theme),
          400,
          'PERSONAL_INFORMATION',
          '备课主题请不要包含联系方式或孩子隐私信息。',
        );
        const retryAt = await env.QUOTAS.getByName(`plan:${ipHash}`).reserveOrRetryAt(
          'lesson-plan',
          30,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '生成教案', '可关闭 AI 定制，立即使用内置模板。');
        const plan = await generateLessonPlan(env.DEEPSEEK_API_KEY, input, request.signal);
        return Response.json(plan, { headers: baseHeaders });
      }

      if (pathname === '/api/v1/lesson/image' && request.method === 'POST') {
        assertWriteOrigin(request);
        const input = lessonImageSchema.parse(await readJson(request));
        requireCondition(
          Boolean(env.OPENAI_API_KEY),
          503,
          'AI_IMAGE_DISABLED',
          '当前未启用 AI 绘本生图，已继续使用本地插图或你的照片。',
        );
        requireCondition(
          !hasPrivacyRisk(input.titleEn) && !hasPrivacyRisk(input.storyHint),
          400,
          'PERSONAL_INFORMATION',
          '配图描述请不要包含个人联系方式。',
        );
        const retryAt = await env.QUOTAS.getByName(`img:${ipHash}`).reserveOrRetryAt(
          'lesson-image',
          6,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, 'AI 配图', '可以继续使用本地插图或本机照片。');
        const imageDataUrl = await generateSingleIllustrationDataUrl(
          env.OPENAI_API_KEY!,
          `${input.titleEn}. ${input.storyHint}`,
          request.signal,
        );
        return Response.json({ imageDataUrl }, { headers: baseHeaders });
      }

      if (pathname === '/api/v1/speech/asr' && request.method === 'POST') {
        assertWriteOrigin(request);
        const retryAt = await env.QUOTAS.getByName(`asr:${ipHash}`).reserveOrRetryAt(
          'asr',
          20,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '语音转写', '也可以直接打字输入故事。');
        return await handleAsr(request, env, baseHeaders);
      }

      if (pathname === '/api/v1/speech/tts' && request.method === 'POST') {
        assertWriteOrigin(request);
        const input = await readJson(request);
        const retryAt = await env.QUOTAS.getByName(`tts:${ipHash}`).reserveOrRetryAt(
          'tts',
          60,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '云端朗读', '已自动切换为浏览器朗读。');
        return await handleTts(input, env, baseHeaders, request.signal);
      }

      if (pathname === '/api/v1/impact/records' && request.method === 'POST') {
        assertWriteOrigin(request);
        const retryAt = await env.QUOTAS.getByName(`impact:${ipHash}`).reserveOrRetryAt(
          'impact-write',
          20,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '提交记录');
        const input = pilotRecordSchema.parse(await readJson(request));
        assertRecordCode(env, input.code);
        const note = input.note ?? '';
        requireCondition(
          !hasPrivacyRisk(note),
          400,
          'PERSONAL_INFORMATION',
          '课堂观察请勿填写孩子姓名、学校或联系方式。',
        );
        const summary = await env.IMPACT.getByName('pilot-v1').addRecord({
          gradeBand: input.gradeBand,
          childCount: input.childCount,
          storyCount: input.storyCount,
          preAvg: input.preAvg ?? null,
          postAvg: input.postAvg ?? null,
          note,
        });
        return Response.json(summary, { status: 201, headers: baseHeaders });
      }

      if (pathname === '/api/v1/impact/meta' && request.method === 'POST') {
        assertWriteOrigin(request);
        const retryAt = await env.QUOTAS.getByName(`impact:${ipHash}`).reserveOrRetryAt(
          'impact-write',
          20,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '更新记录');
        const input = pilotMetaSchema.parse(await readJson(request));
        assertRecordCode(env, input.code);
        requireCondition(
          input.trainedVolunteers !== undefined || input.iteration !== undefined,
          400,
          'INPUT_INVALID',
          '请至少填写志愿者人数或一条改版记录。',
        );
        if (input.iteration) {
          requireCondition(
            !hasPrivacyRisk(input.iteration.feedback) &&
              !hasPrivacyRisk(input.iteration.changeSummary),
            400,
            'PERSONAL_INFORMATION',
            '改版记录请勿包含个人联系方式或孩子隐私信息。',
          );
        }
        const summary = await env.IMPACT.getByName('pilot-v1').updateMeta({
          trainedVolunteers: input.trainedVolunteers,
          iteration: input.iteration,
        });
        return Response.json(summary, { headers: baseHeaders });
      }

      return Response.json(
        { error: { code: 'NOT_FOUND', message: '找不到该接口。' } },
        { status: 404, headers: baseHeaders },
      );
    } catch (error) {
      if (error instanceof HttpError) return error.toResponse(baseHeaders);
      if (error instanceof z.ZodError) {
        return Response.json(
          { error: { code: 'INPUT_INVALID', message: '填写内容不符合要求，请检查后重试。' } },
          { status: 400, headers: baseHeaders },
        );
      }
      if (error instanceof ProviderError) {
        return Response.json(
          {
            error: {
              code: error.code,
              message:
                error.code === 'IMAGE_FLAGGED'
                  ? '配图未通过安全检查，请调整描述或继续使用本地插图。'
                  : 'AI 服务暂时不可用，请稍后重试或改用示范故事。',
            },
          },
          { status: 502, headers: baseHeaders },
        );
      }
      console.error(JSON.stringify({ stage: 'worker', errorCode: 'INTERNAL_ERROR' }));
      return Response.json(
        { error: { code: 'INTERNAL_ERROR', message: '服务开小差了，请稍后再试。' } },
        { status: 500, headers: baseHeaders },
      );
    }
  },
} satisfies ExportedHandler<IllustrationEnvironment>;
