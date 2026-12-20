import { checkLessonText, SAFETY_POLICY, type SafetyReceipt } from './text-safety';
import { localImage } from './illustration-local';
import { guidance, learningEvidence, meaningKey, type FamilyCourse } from './learning';
import { validateClassLock, type ClassroomLock } from './class-code';
import { CourseAudio, AUDIO_DEADLINE } from './course-audio';
import { SpeechProviderError, synthesizeSpeech } from './speech';
import { waitForRetry } from './retry';
import { unwrap } from './account-http';
import { DurableObject } from 'cloudflare:workers';
import { z } from 'zod';
import { COURSE_MEDIA_PATH, hasContactInformation, inspectStoryInput } from '@telltale/contracts';
import type {
  CourseSnapshot,
  CourseAttempt,
  CourseSummary,
  CourseReview,
  IllustrationStatus,
  MistakeReview,
  ReviewContent,
} from '@telltale/contracts';
import {
  createContent,
  generatedSchema,
  SAMPLE_IDS,
  sampleContent,
  type GeneratedStory,
} from './content';
import { generateStory, ProviderError } from './provider';
import {
  CourseImages,
  makeCourseImage,
  pictureTargets,
  type CourseImage,
} from './course-illustrations';
import {
  IMAGE_DEADLINE,
  IMAGE_REQUEST_LIMIT,
  moderate,
  type IllustrationEnvironment,
} from './openai-images';
import { focusExercises } from './focus';
import { wordPracticeResults } from './report';
import {
  equalToken,
  HttpError,
  randomToken,
  requireCondition,
  settingsSchema,
  uuid,
} from './security';

interface RoomState {
  id: string;
  cookieHash: string;
  csrf: string;
  mode: 'adult' | 'child';
  phase: CourseSnapshot['phase'];
  kind: CourseSnapshot['kind'];
  family?: FamilyCourse;
  classLock?: ClassroomLock;
  groupSize?: number;
  learningStarted?: number;
  archived?: boolean;
  approval?: {
    lessonId: string;
    revision: number;
    approvedAt: number;
    adultId: string;
    checks: boolean[];
  };
  audioCount?: number;
  settings: CourseSnapshot['settings'];
  content: ReviewContent | null;
  raw: GeneratedStory | null;
  source: string;
  job:
    | (NonNullable<CourseSnapshot['job']> & {
        deadline: number;
        difficulty: 'L' | 'M' | 'H';
        revision?: number;
      })
    | null;
  illustrationsRequired?: boolean;
  imageMode?: 'local' | 'openai' | undefined;
  illustrationCount?: number;
  textReview?: SafetyReceipt;
  illustrationReview?: { revision: number; safetyModel: string; safetyId: string } | null;
  runtime: string;
  createdAt: number;
  expiresAt: number;
  leaseUntil: number;
  attempts: CourseAttempt[];
  reviewAttempts?: CourseAttempt[];
  events: { kind: string; targetId: string; at?: string }[];
  seen: Record<string, { hash: string; value: unknown }>;
  generationCount: number;
  summary: CourseSummary | null;
}
interface Identity {
  account?: { sessionHash: string; childId: string | null; mode: 'adult' | 'child' };
  adultProof?: string;
  cookieHash: string;
  csrf: string;
  runtime: string;
}
const LEASE = 15 * 60_000;
const TOTAL = 4 * 60 * 60_000;
const bodyWithOperation = z.object({ operationId: uuid });
const answerSchema = z.strictObject({
  operationId: uuid,
  revision: z.number().int(),
  exerciseId: uuid,
  leftId: uuid.nullable(),
  optionId: uuid.nullable(),
  skip: z.boolean(),
  review: z.boolean().default(false),
});

function mistakeReviews(state: RoomState): MistakeReview[] {
  // 配对题按左侧词语分别回顾，普通练习的错误与回顾提交分别保留。
  const mistakes = new Map<string, MistakeReview>();
  for (const attempt of state.attempts) {
    if (attempt.result === 'incorrect' && !mistakes.has(attempt.targetId))
      mistakes.set(attempt.targetId, {
        exerciseId: attempt.exerciseId,
        targetId: attempt.targetId,
        reviews: 0,
        lastResult: null,
      });
  }
  for (const attempt of state.reviewAttempts ?? []) {
    const item = mistakes.get(attempt.targetId);
    if (item && attempt.result !== 'skipped') {
      item.reviews++;
      item.lastResult = attempt.result;
    }
  }
  return [...mistakes.values()];
}

export class CourseRoom extends DurableObject<IllustrationEnvironment> {
  private readonly images: CourseImages;
  private readonly audio: CourseAudio;
  private textRequest: AbortController | null = null;
  private imageRequest: { id: string; controller: AbortController } | null = null;

  constructor(ctx: DurableObjectState, env: IllustrationEnvironment) {
    super(ctx, env);
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)',
    );
    this.images = new CourseImages(ctx.storage.sql);
    this.audio = new CourseAudio(ctx.storage.sql);
  }
  private read(): RoomState | null {
    const row = this.ctx.storage.sql
      .exec<{ value: string }>('SELECT value FROM room WHERE id=1')
      .toArray()[0];
    return row ? (JSON.parse(row.value) as RoomState) : null;
  }
  private save(state: RoomState): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO room(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',
      JSON.stringify(state),
    );
  }
  // 外部图片与本地素材是独立模式。已送外部审核的版本不得在被拒后转为本地配图。
  private imageMode() {
    if (this.env.OPENAI_API_KEY) return 'openai' as const;
    if (this.env.TELLTALE_LOCAL_ILLUSTRATIONS === '1') return 'local' as const;
    return undefined;
  }
  private illustrationStatus(state: RoomState): IllustrationStatus {
    if (!state.illustrationsRequired) return 'disabled';
    const lesson = state.content?.lesson;
    if (
      lesson &&
      state.illustrationReview?.revision === lesson.revision &&
      (state.imageMode !== 'local' ||
        (state.textReview?.policy === SAFETY_POLICY &&
          state.textReview.revision === lesson.revision)) &&
      this.images.count(lesson) === lesson.sentences.length + lesson.words.length
    )
      return 'ready';
    return this.imageMode() && (!state.imageMode || state.imageMode === this.imageMode())
      ? 'required'
      : 'unavailable';
  }

  private discardIllustrations(state: RoomState, keepCancelledJob: boolean) {
    // 编辑或换课使旧修订版及正在处理的配图失效，后续返回的图片不能写回。
    this.imageRequest?.controller.abort();
    this.audio.cancel();
    delete state.approval;
    if (state.job?.kind === 'audio') state.job = null;
    state.illustrationReview = null;
    delete state.textReview;
    if (state.job?.kind === 'images' && !keepCancelledJob) state.job = null;
    if (state.content?.lesson.source === 'custom') {
      for (const sentence of state.content.lesson.sentences) {
        sentence.imageUrl = null;
        sentence.imageAlt = null;
      }
      for (const word of state.content.lesson.words) word.imageUrl = null;
    }
  }

  private deleteCourse() {
    this.textRequest?.abort();
    const previous = this.read();
    if (previous?.family && previous.job)
      this.ctx.waitUntil(this.releaseAdult(previous.family, previous.job.id));
    this.imageRequest?.controller.abort();
    this.ctx.storage.transactionSync(() => {
      this.images.clear();
      this.audio.clear();
      this.ctx.storage.sql.exec('DELETE FROM room');
    });
  }
  // 仅供家庭对象经内部 RPC 撤销。账号、儿童或授权已删除时不能再归档本课。
  async revokeFamilyCourse(familyId: string) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const current = this.read();
      if (!current) return;
      requireCondition(
        current.family?.familyId === familyId,
        403,
        'COURSE_REQUIRED',
        '课堂归属不匹配。',
      );
      this.deleteCourse();
      await this.ctx.storage.deleteAlarm();
    });
  }
  private async retire(state: RoomState) {
    if (state.family) {
      const { familyId, sessionHash } = state.family;
      // 已经交给儿童的课堂按最后有效时间结束。临时课堂和未批准的材料不进入家庭记录。
      if (state.phase === 'learning') {
        state.summary = this.summarize(
          state,
          'early',
          new Date(Math.min(state.leaseUntil, state.expiresAt, Date.now())).toISOString(),
        );
        state.phase = 'finished';
        this.save(state);
      }
      if (state.summary && !state.archived) {
        try {
          await this.storeLearning(state);
        } catch (error) {
          // 归属或授权已撤销时必须丢弃旧课。其余故障保留原因，交给持久闹钟重试。
          if (!(
            error instanceof HttpError &&
            [
              'CONSENT_REQUIRED',
              'SESSION_EXPIRED',
              'COURSE_REQUIRED',
              'RESOURCE_NOT_FOUND',
              'FAMILY_DELETED',
            ].includes(error.code)
          ))
            throw error;
        }
      }
      await this.env.FAMILIES.getByName(familyId).releaseCourse(sessionHash, state.id);
    }
    if (state.classLock)
      await this.env.QUOTAS.getByName(state.classLock.quota).releaseClass(state.id);
    this.deleteCourse();
    await this.ctx.storage.deleteAlarm();
  }
  private snapshot(state: RoomState, runtime: string): CourseSnapshot {
    const canRead =
      state.mode === 'adult' || Boolean(runtime && equalToken(runtime, state.runtime));
    return {
      id: state.id,
      mistakes: canRead ? mistakeReviews(state) : [],
      // 收藏使用当前课堂的词卡事件，旧课堂自然得到空列表。
      favoriteWordIds: canRead
        ? state.events.filter((event) => event.kind === 'favorite').map((event) => event.targetId)
        : [],
      mode: state.mode,
      phase: state.phase,
      kind: state.kind,
      ...(state.classLock ? { requiresAdultCode: true } : {}),
      ...(state.kind === 'class' &&
      state.classLock &&
      state.mode === 'adult' &&
      this.env.OPENAI_SPEECH_API_KEY
        ? { classVoice: true }
        : {}),
      // 参与人数由成人选填，不能从作答次数推测，匿名汇总只投影给已验证成人。
      ...(state.kind === 'class' &&
      state.classLock &&
      state.mode === 'adult' &&
      state.phase === 'finished' &&
      state.summary
        ? {
            groupSummary: {
              participants: state.groupSize ?? null,
              correct: state.attempts.filter((a) => a.result === 'correct').length,
              incorrect: state.attempts.filter((a) => a.result === 'incorrect').length,
              hints: state.events.filter((e) => e.kind === 'hint').length,
              adultHelp: state.events.filter((e) => e.kind === 'adultHelp').length,
              rests: state.events.filter((e) => e.kind === 'rest').length,
              replays: state.events.filter((e) => e.kind === 'replay').length,
            },
          }
        : {}),
      ...(state.family && state.mode === 'adult'
        ? {
            familyPreparation: {
              voiceInput: state.family.voiceInput,
              ...(state.family.englishStart ? { englishStart: state.family.englishStart } : {}),
              ...(state.family.adopted ? { difficulty: state.family.adopted.difficulty } : {}),
              reviewWords: state.family.reviewWords.map((w) => w.word),
              ...(state.family.suggestion ? { suggestion: state.family.suggestion } : {}),
            },
          }
        : {}),
      settings: state.settings,
      lesson:
        canRead && ['learning', 'finished'].includes(state.phase) ? state.content!.lesson : null,
      job: state.job
        ? {
            id: state.job.id,
            ...(state.job.kind ? { kind: state.job.kind } : {}),
            ...(state.job.audioProgress ? { audioProgress: state.job.audioProgress } : {}),
            status: state.job.status,
            stage: state.job.stage,
            error: state.job.error,
            attempts: state.job.attempts,
            ...(state.job.imageProgress ? { imageProgress: state.job.imageProgress } : {}),
            ...(state.job.failedImage ? { failedImage: state.job.failedImage } : {}),
          }
        : null,
      // 已存在的1.0课堂也从原始事件补充逐词投影，不推测缺失的结束时间。
      summary:
        canRead && state.summary
          ? this.summarize(state, state.summary.reason, state.summary.finishedAt ?? null)
          : null,
      expiresAt: Math.min(state.leaseUntil, state.expiresAt),
    };
  }
  async initialize(input: {
    id: string;
    cookieHash: string;
    kind: RoomState['kind'];
    family?: FamilyCourse;
    classLock?: ClassroomLock;
    groupSize?: number;
    settings: RoomState['settings'];
  }) {
    requireCondition(!this.read(), 409, 'SESSION_EXISTS', '课程已存在。');
    const now = Date.now();
    const state: RoomState = {
      ...input,
      settings: input.family
        ? {
            ...input.settings,
            ...input.family.adopted?.settings,
            gradeBand: input.family.gradeBand,
          }
        : input.settings,
      csrf: randomToken(),
      mode: 'adult',
      phase: 'prepare',
      content: null,
      raw: null,
      source: '',
      job: null,
      runtime: '',
      createdAt: now,
      expiresAt: now + TOTAL,
      leaseUntil: now + LEASE,
      attempts: [],
      events: [],
      seen: {},
      generationCount: 0,
      summary: null,
    };
    this.save(state);
    await this.ctx.storage.setAlarm(state.leaseUntil);
    return { session: this.snapshot(state, ''), csrf: state.csrf };
  }
  private authorize(identity: Identity, write: boolean): RoomState {
    const state = this.read();
    requireCondition(
      state &&
        state.expiresAt > Date.now() &&
        state.leaseUntil > Date.now() &&
        equalToken(state.cookieHash, identity.cookieHash),
      401,
      'SESSION_EXPIRED',
      '本课已结束或已过期，请成人重新准备课程。',
    );
    if (state.family) {
      // 即使临时课堂 Cookie 尚在，家庭注销、切换档案或撤回授权也应立即关闭原课。
      requireCondition(
        identity.account &&
          equalToken(identity.account.sessionHash, state.family.sessionHash) &&
          identity.account.childId === state.family.childId,
        401,
        'SESSION_EXPIRED',
        '家庭课堂已结束，请重新登录。',
      );
      requireCondition(
        identity.account.mode === state.mode,
        403,
        'MODE_CHANGED',
        '本课模式已切换，请重新打开。',
      );
    }
    if (write)
      requireCondition(
        equalToken(state.csrf, identity.csrf),
        403,
        'CSRF_INVALID',
        '页面验证失效，请重新打开。',
      );
    return state;
  }
  // 成人会话、课堂 Cookie 和准备阶段必须同时有效，防止跨标签切换后误传转写内容。
  allowsRecording(cookieHash: string, sessionHash: string): boolean {
    const state = this.read();
    return Boolean(
      state &&
      state.family &&
      state.mode === 'adult' &&
      state.phase === 'prepare' &&
      !['running', 'queued'].includes(state.job?.status ?? '') &&
      state.leaseUntil > Date.now() &&
      state.expiresAt > Date.now() &&
      equalToken(cookieHash, state.cookieHash) &&
      equalToken(sessionHash, state.family.sessionHash),
    );
  }
  private async storeLearning(state: RoomState) {
    if (!state.family || !state.summary || !state.content || state.archived) return;
    const { familyId, adultId, childId } = state.family;
    const { record, approved } = await learningEvidence(
      state.id,
      childId,
      state.learningStarted ?? state.createdAt,
      state.content.lesson,
      state.summary,
      state.events,
      state.settings,
    );
    // 只归档绘本需要的获准句图。校验课程版本后跨对象传递二进制，不传外链或原始录音。
    const media = approved.lesson.sentences.flatMap(({ imageUrl }) => {
      if (!imageUrl?.startsWith(COURSE_MEDIA_PATH)) return [];
      const value = this.images.read(approved.lesson, imageUrl.slice(COURSE_MEDIA_PATH.length));
      requireCondition(value, 409, 'ARTWORK_MEDIA_MISSING', '当前审核版本缺少图片，请再次保存。');
      return [{ path: imageUrl, bytes: value.bytes, sha256: value.sha256 }];
    });
    unwrap(
      await this.env.FAMILIES.getByName(familyId).recordLearning(
        { familyId, adultId, mode: 'adult' },
        record,
        approved,
        media,
        state.family.sessionHash,
      ),
    );
    state.archived = true;
    this.save(state);
  }
  async handle(
    action: string,
    input: unknown,
    identity: Identity,
    requestHash: string,
  ): Promise<Response> {
    // 只有短事务需要串行切换模式，媒体和供应商等待不得占用整个课堂的请求队列。
    if (
      (identity.account && ['approve', 'unlock', 'finish'].includes(action)) ||
      ['close', 'generate', 'illustrate', 'audio', 'cancel'].includes(action)
    )
      return this.ctx.blockConcurrencyWhile(() =>
        this.respond(action, input, identity, requestHash),
      );
    return this.respond(action, input, identity, requestHash);
  }
  private async respond(
    action: string,
    input: unknown,
    identity: Identity,
    requestHash: string,
  ): Promise<Response> {
    try {
      return await this.perform(action, input, identity, requestHash);
    } catch (error) {
      if (error instanceof HttpError)
        return Response.json(
          { error: { code: error.code, message: error.message } },
          { status: error.status },
        );
      if (error instanceof z.ZodError)
        return Response.json(
          { error: { code: 'INPUT_INVALID', message: '提交字段无效，请检查填写内容。' } },
          { status: 400 },
        );
      throw error;
    }
  }
  private async perform(
    action: string,
    input: unknown,
    identity: Identity,
    requestHash: string,
  ): Promise<Response> {
    const received = Date.now();
    let state = this.authorize(
      identity,
      !['session', 'review', 'report', 'media', 'play'].includes(action),
    );
    const adult = () =>
      requireCondition(state.mode === 'adult', 403, 'ADULT_REQUIRED', '请先进入课程设置。');
    const child = () =>
      requireCondition(
        state.mode === 'child' && identity.runtime && equalToken(identity.runtime, state.runtime),
        403,
        'RUNTIME_REQUIRED',
        '学习页面已重新打开，请重新准备课程。',
      );
    // 未授权长期记录的示例课只读取内置材料。地址栏参数不能提升已创建课堂的能力，也不进入计费服务。
    if (
      state.kind === 'sample' &&
      ['generate', 'edit', 'verify-asr', 'illustrate', 'audio'].includes(action)
    ) {
      throw new HttpError(403, 'SAMPLE_ONLY', '不留档示例课只使用已准备好的故事和朗读。');
    }
    if (action === 'session')
      return Response.json({ session: this.snapshot(state, identity.runtime), csrf: state.csrf });
    if (action === 'adopt') {
      adult();
      z.strictObject({}).parse(input);
      requireCondition(
        state.family && state.phase === 'finished' && state.archived,
        409,
        'COURSE_REQUIRED',
        '请先完成本课并确认保存。',
      );
      const { familyId, sessionHash } = state.family;
      return Response.json(
        unwrap(
          await this.env.FAMILIES.getByName(familyId).adoptCourse(familyId, sessionHash, state.id),
        ),
      );
    }
    if (action === 'verify-asr') {
      adult();
      requireCondition(
        state.classLock &&
          !state.family &&
          state.phase === 'prepare' &&
          !['running', 'queued'].includes(state.job?.status ?? ''),
        403,
        'CLASS_REQUIRED',
        '请在临时课堂准备文字时提交。',
      );
      validateClassLock(state.classLock, identity.adultProof ?? '', () => this.save(state));
      this.save(state);
      return Response.json({ valid: true });
    }
    if (action === 'review') {
      adult();
      requireCondition(
        state.content && state.phase === 'review',
        409,
        'INVALID_TRANSITION',
        '当前没有待审核的课程。',
      );
      const result: CourseReview = {
        ...state.content,
        raw: state.raw,
        illustrations: this.illustrationStatus(state),
        ...(state.illustrationsRequired
          ? { illustrationSource: state.imageMode ?? ('openai' as const) }
          : {}),
        ...(this.env.OPENAI_SPEECH_API_KEY && state.content.lesson.source === 'custom'
          ? {
              narration:
                state.job?.kind === 'audio' && state.job.status === 'ready'
                  ? ('ready' as const)
                  : ('required' as const),
            }
          : {}),
      };
      return Response.json(result);
    }
    if (action === 'play') {
      child();
      const lesson = state.content?.lesson;
      requireCondition(
        lesson &&
          ['learning', 'finished'].includes(state.phase) &&
          state.approval?.lessonId === lesson.id &&
          state.approval.revision === lesson.revision,
        404,
        'MEDIA_NOT_FOUND',
        '找不到当前课程音频。',
      );
      const data = this.audio.read(lesson, uuid.parse(input));
      requireCondition(data, 404, 'MEDIA_NOT_FOUND', '当前版本没有这段音频。');
      return new Response(data, {
        headers: { 'Content-Type': 'audio/mpeg', 'Cross-Origin-Resource-Policy': 'same-origin' },
      });
    }
    if (action === 'media') {
      if (state.mode === 'child') child();
      const lesson = state.content?.lesson;
      requireCondition(
        lesson &&
          state.illustrationReview?.revision === lesson.revision &&
          (state.phase === 'review' || state.phase === 'learning' || state.phase === 'finished'),
        404,
        'MEDIA_NOT_FOUND',
        '找不到当前课程图片。',
      );
      const image = this.images.read(lesson, uuid.parse(input));
      requireCondition(image, 404, 'MEDIA_NOT_FOUND', '找不到当前课程图片。');
      return new Response(image.bytes, {
        headers: { 'Content-Type': image.mime, 'Cross-Origin-Resource-Policy': 'same-origin' },
      });
    }
    if (action === 'report') {
      // 本课报告仅包含已审核内容和本课结果，儿童运行令牌可以读取。
      if (state.mode === 'child') child();
      requireCondition(
        state.phase === 'finished' && state.content && state.summary,
        409,
        'REPORT_NOT_READY',
        '请先结束本课，再生成练习报告。',
      );
      return Response.json({
        lesson: state.content.lesson,
        summary: this.summarize(state, state.summary.reason, state.summary.finishedAt ?? null),
        mistakes: mistakeReviews(state),
      });
    }
    if (action === 'unlock') {
      z.strictObject({}).parse(input);
      if (state.classLock && state.mode === 'child')
        validateClassLock(state.classLock, identity.adultProof ?? '', () => this.save(state));
      if (state.family && state.mode === 'child') {
        const { familyId, sessionHash } = state.family;
        unwrap(
          await this.env.FAMILIES.getByName(familyId).accountAction(
            familyId,
            sessionHash,
            'unlock',
            identity.adultProof ?? '',
            state.id,
          ),
        );
      }
      // 成人提前结束也只保存已经提交的学习事实。
      state.mode = 'adult';
      state.runtime = '';
      if (state.phase === 'learning') state.summary = this.summarize(state, 'early');
      const interrupted = state.phase === 'learning';
      if (interrupted) state.phase = 'finished';
      this.save(state);
      if (interrupted) await this.storeLearning(state);
      return Response.json({ session: this.snapshot(state, '') });
    }
    if (action === 'heartbeat') {
      if (state.mode === 'child') child();
      state.leaseUntil = Math.min(Date.now() + LEASE, state.expiresAt);
      this.save(state);
      if (!state.job || !['queued', 'running'].includes(state.job.status))
        await this.ctx.storage.setAlarm(state.leaseUntil);
      if (state.classLock)
        await this.env.QUOTAS.getByName(state.classLock.quota).claimClass(
          state.id,
          state.leaseUntil,
        );
      return Response.json({ expiresAt: state.leaseUntil });
    }
    if (action === 'close') {
      if (state.family || state.classLock) adult();
      if (state.mode === 'child') child();
      await this.retire(state);
      return Response.json({ closed: true });
    }
    const { operationId } = bodyWithOperation.parse(input);
    const existing = state.seen[operationId];
    if (existing) {
      requireCondition(
        existing.hash === requestHash,
        409,
        'IDEMPOTENCY_CONFLICT',
        '同一次操作的内容发生变化。',
      );
      // 重复提交仍执行当前权限检查。
      if (['sample', 'generate', 'cancel', 'edit', 'focus', 'illustrate', 'audio'].includes(action))
        adult();
      else if (action === 'approve') {
        // 批准响应丢失时可重取当前运行令牌；成人重新进入后旧回执失效。
        const receipt = existing.value as { runtime: string };
        requireCondition(
          state.mode === 'child' && equalToken(receipt.runtime, state.runtime),
          409,
          'APPROVAL_EXPIRED',
          '本次审核已失效，请重新检查当前内容。',
        );
      } else child();
      if (action === 'finish') await this.storeLearning(state);
      return Response.json(existing.value);
    }
    requireCondition(
      Object.keys(state.seen).length < 500,
      429,
      'SESSION_LIMIT',
      '本课操作次数已达到上限，请成人结束课程。',
    );
    let value: unknown;
    let discardImages = false;
    if (state.family && state.phase === 'finished' && ['sample', 'generate'].includes(action))
      throw new HttpError(409, 'COURSE_CLOSED', '请从儿童档案开始新课。');
    if (action === 'sample') {
      adult();
      // 缺省仍打开原来的公园示例，已有调用不需要额外字段。
      const data = z
        .strictObject({
          operationId: uuid,
          sampleId: z.enum(SAMPLE_IDS).default('park-morning'),
        })
        .parse(input);
      requireCondition(
        state.phase !== 'learning' && !['queued', 'running'].includes(state.job?.status ?? ''),
        409,
        'INVALID_TRANSITION',
        '请先结束当前处理。',
      );
      requireCondition(
        !state.family?.reviewWords.length,
        409,
        'REVIEW_STORY_REQUIRED',
        '已选复习词，请使用自编故事。',
      );
      state.content = sampleContent(data.sampleId);
      state.reviewAttempts = [];
      state.raw = null;
      state.source = '';
      state.phase = 'review';
      state.job = null;
      state.attempts = [];
      state.events = [];
      state.summary = null;
      state.illustrationsRequired = false;
      discardImages = true;
      value = { session: this.snapshot(state, '') };
    } else if (action === 'generate') {
      adult();
      const data = z
        .strictObject({
          operationId: uuid,
          source: z.string(),
          difficulty: z.enum(['L', 'M', 'H']),
          confirmed: z.literal(true),
        })
        .parse(input);
      const storyInput = inspectStoryInput(data.source);
      if (storyInput.issue)
        throw new HttpError(400, storyInput.issue.code, storyInput.issue.message);
      requireCondition(
        state.phase !== 'learning' && !['queued', 'running'].includes(state.job?.status ?? ''),
        409,
        'GENERATION_ACTIVE',
        '本课已有正在处理的任务。',
      );
      requireCondition(
        this.env.DEEPSEEK_API_KEY,
        503,
        'PROVIDER_NOT_CONFIGURED',
        '故事生成服务尚未配置。',
      );
      requireCondition(
        Boolean(state.family) || state.generationCount < 10,
        429,
        'GENERATION_LIMIT',
        '本课已达到10次生成上限。',
      );
      // 同一成人可跨课堂使用每日额度，临时机构课堂单独计十次。先拦截已占用或已用完的成人额度。
      if (state.family) {
        const availability = await this.adultBudget(state.family).adultAvailability();
        requireCondition(
          availability !== 'active',
          409,
          'GENERATION_ACTIVE',
          '此成人已有正在处理的任务，请完成或取消后再试。',
        );
        requireCondition(
          availability !== 'limit',
          429,
          'ADULT_GENERATION_LIMIT',
          '今天已生成 20 次自编故事，请明天再试。',
        );
      }
      // 全站额度在请求接收时预留，防止匿名请求无限调用模型。
      // 预留标识包含课堂归属，客户端UUID不能复用其他课堂的额度。
      const reserved = await this.env.QUOTAS.getByName('generation-budget').reserve(
        'generation',
        100,
        24 * 60 * 60_000,
        `${state.id}:${operationId}`,
      );
      requireCondition(reserved, 429, 'GENERATION_LIMIT', '今天的故事生成额度已用完，请稍后再来。');
      state = this.authorize(identity, true);
      adult();
      // 额度预留跨越RPC等待，并发的相同请求可能已写入原回执。
      const repeated = state.seen[operationId];
      if (repeated) {
        requireCondition(
          repeated.hash === requestHash,
          409,
          'IDEMPOTENCY_CONFLICT',
          '同一次操作的内容发生变化。',
        );
        return Response.json(repeated.value);
      }
      requireCondition(
        state.phase !== 'learning' && !['queued', 'running'].includes(state.job?.status ?? ''),
        409,
        'GENERATION_ACTIVE',
        '本课已有正在处理的任务。',
      );
      requireCondition(
        Boolean(state.family) || state.generationCount < 10,
        429,
        'GENERATION_LIMIT',
        '本课已达到10次生成上限。',
      );
      state.generationCount += 1;
      state.reviewAttempts = [];
      state.source = storyInput.source;
      state.raw = null;
      state.content = null;
      state.phase = 'prepare';
      state.attempts = [];
      state.events = [];
      state.summary = null;
      state.imageMode = this.imageMode();
      state.illustrationsRequired = Boolean(state.imageMode);
      discardImages = true;
      state.job = {
        id: crypto.randomUUID(),
        status: 'queued',
        stage: '等待生成故事',
        error: null,
        attempts: 0,
        deadline: received + 45_000,
        difficulty: data.difficulty,
      };
      value = { session: this.snapshot(state, '') };
    } else if (action === 'cancel') {
      adult();
      const data = z.strictObject({ operationId: uuid, jobId: uuid }).parse(input);
      requireCondition(
        state.job?.id === data.jobId && ['queued', 'running'].includes(state.job.status),
        409,
        'INVALID_TRANSITION',
        '该任务已结束。',
      );
      state.job.status = 'cancelled';
      state.job.stage = '已取消';
      if (state.job.kind === 'audio') this.audio.cancel();
      else if (state.job.kind === 'images') discardImages = true;
      else {
        this.textRequest?.abort();
        state.content = null;
        state.raw = null;
      }
      value = { session: this.snapshot(state, '') };
    } else if (action === 'illustrate') {
      adult();
      const data = z
        .strictObject({ operationId: uuid, revision: z.number().int(), confirmed: z.literal(true) })
        .parse(input);
      const lesson = state.content?.lesson;
      requireCondition(
        lesson?.source === 'custom' &&
          state.raw &&
          state.phase === 'review' &&
          state.illustrationsRequired,
        409,
        'INVALID_TRANSITION',
        '请先准备待审核的自编故事。',
      );
      requireCondition(
        lesson.revision === data.revision,
        409,
        'REVISION_CONFLICT',
        '内容已更新，请重新打开审核。',
      );
      requireCondition(
        this.imageMode() && this.imageMode() === (state.imageMode ?? 'openai'),
        503,
        'IMAGE_PROVIDER_NOT_CONFIGURED',
        '本课配图服务尚未配置。',
      );
      requireCondition(
        this.illustrationStatus(state) === 'required' &&
          !['queued', 'running'].includes(state.job?.status ?? ''),
        409,
        'IMAGE_JOB_EXISTS',
        '本课配图已完成或正在处理。',
      );
      requireCondition(
        !hasContactInformation(JSON.stringify(state.raw)),
        400,
        'PERSONAL_INFORMATION',
        '请先删除教学内容中的联系方式。',
      );
      requireCondition(
        (state.illustrationCount ?? 0) < 10,
        429,
        'IMAGE_LIMIT',
        '本课已达到10次配图上限。',
      );
      const reserved =
        state.imageMode === 'local' ||
        (await this.env.QUOTAS.getByName('generation-budget').reserve(
          'illustration',
          30,
          24 * 60 * 60_000,
          `illustration:${state.id}:${operationId}`,
        ));
      requireCondition(reserved, 429, 'IMAGE_LIMIT', '今天的课堂配图额度已用完，请稍后再来。');
      state = this.authorize(identity, true);
      adult();
      const repeated = state.seen[operationId];
      if (repeated) {
        requireCondition(
          repeated.hash === requestHash,
          409,
          'IDEMPOTENCY_CONFLICT',
          '同一次操作的内容发生变化。',
        );
        return Response.json(repeated.value);
      }
      requireCondition(
        state.content?.lesson.id === lesson.id &&
          state.content.lesson.revision === data.revision &&
          state.phase === 'review',
        409,
        'REVISION_CONFLICT',
        '内容已更新，请重新打开审核。',
      );
      requireCondition(
        this.illustrationStatus(state) === 'required' &&
          !['queued', 'running'].includes(state.job?.status ?? ''),
        409,
        'IMAGE_JOB_EXISTS',
        '本课配图已完成或正在处理。',
      );
      requireCondition(
        (state.illustrationCount ?? 0) < 10,
        429,
        'IMAGE_LIMIT',
        '本课已达到10次配图上限。',
      );
      state.illustrationCount = (state.illustrationCount ?? 0) + 1;
      state.job = {
        id: crypto.randomUUID(),
        kind: 'images',
        revision: data.revision,
        status: 'queued',
        stage: '等待生成配图',
        imageProgress: { checked: 0, total: lesson.sentences.length + lesson.words.length },
        error: null,
        attempts: 0,
        deadline: Date.now() + IMAGE_DEADLINE,
        difficulty: lesson.difficulty,
      };
      value = { session: this.snapshot(state, '') };
    } else if (action === 'focus') {
      adult();
      const data = z
        .strictObject({
          operationId: uuid,
          revision: z.number().int(),
          wordIds: z.array(uuid).min(2).max(3),
        })
        .parse(input);
      requireCondition(
        new Set(data.wordIds).size === data.wordIds.length,
        400,
        'FOCUS_INVALID',
        '请选择2–3个不同的词语。',
      );
      requireCondition(
        state.content && state.raw && state.phase === 'review',
        409,
        'INVALID_TRANSITION',
        '请在自编故事审核页面调整重点词。',
      );
      requireCondition(
        state.content.lesson.revision === data.revision,
        409,
        'REVISION_CONFLICT',
        '内容已更新，请重新打开审核。',
      );
      const result = focusExercises(state.content, state.raw, data.wordIds);
      state.content = result.content;
      state.raw = result.raw;
      discardImages = true;
      value = { session: this.snapshot(state, '') };
    } else if (action === 'edit') {
      adult();
      const data = z
        .strictObject({ operationId: uuid, revision: z.number().int(), raw: generatedSchema })
        .parse(input);
      requireCondition(
        state.content?.lesson.source === 'custom' && state.phase === 'review',
        409,
        'INVALID_TRANSITION',
        '仅可编辑待审核的自编故事。',
      );
      requireCondition(
        state.content.lesson.revision === data.revision,
        409,
        'REVISION_CONFLICT',
        '内容已更新，请重新打开审核。',
      );
      let edited: ReviewContent;
      try {
        edited = createContent(data.raw, state.content.lesson.difficulty, 'custom');
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('CONTENT_INVALID'))
          throw new HttpError(
            422,
            'CONTENT_INVALID',
            error.message.slice('CONTENT_INVALID: '.length),
          );
        throw error;
      }
      edited.lesson.id = state.content.lesson.id;
      edited.lesson.revision = state.content.lesson.revision + 1;
      state.content = edited;
      state.raw = data.raw;
      discardImages = true;
      value = { session: this.snapshot(state, '') };
    } else if (action === 'audio') {
      adult();
      const data = z
        .strictObject({
          operationId: uuid,
          lessonId: uuid,
          revision: z.number().int(),
          checks: z.array(z.literal(true)).length(5),
          confirmed: z.literal(true),
        })
        .parse(input);
      const canPrepare = () => {
        const lesson = state.content?.lesson;
        requireCondition(
          lesson &&
            state.phase === 'review' &&
            lesson.id === data.lessonId &&
            lesson.revision === data.revision,
          409,
          'REVISION_CONFLICT',
          '内容已更新，请重新审核。',
        );
        // 示例已随应用提供全部句词朗读，不申请在线合成，也不消耗家庭或机构的朗读次数。
        requireCondition(
          lesson.source === 'custom',
          409,
          'SAMPLE_AUDIO_INCLUDED',
          '示例已配备朗读，请直接确认内容。',
        );
        requireCondition(
          this.env.OPENAI_SPEECH_API_KEY,
          503,
          'SPEECH_PROVIDER_NOT_CONFIGURED',
          '朗读服务尚未配置。',
        );
        requireCondition(
          !state.illustrationsRequired || this.illustrationStatus(state) === 'ready',
          409,
          'ILLUSTRATIONS_NOT_READY',
          '请先完成本课配图审核。',
        );
        requireCondition(
          !['queued', 'running'].includes(state.job?.status ?? '') &&
            !(state.job?.kind === 'audio' && state.job.status === 'ready'),
          409,
          'AUDIO_JOB_EXISTS',
          '音频已准备或正在准备。',
        );
        requireCondition(
          (state.audioCount ?? 0) < 10,
          429,
          'AUDIO_LIMIT',
          '本课已达到音频准备次数上限。',
        );
        requireCondition(
          !hasContactInformation(JSON.stringify(lesson.sentences.map((s) => s.en))) &&
            !hasContactInformation(JSON.stringify(lesson.words.map((w) => w.word))),
          422,
          'PERSONAL_INFORMATION',
          '请先删除英语中的联系方式。',
        );
        return lesson;
      };
      canPrepare();
      const reserved = await this.env.QUOTAS.getByName('generation-budget').reserve(
        'narration',
        100,
        24 * 60 * 60_000,
        state.id + ':' + operationId,
      );
      requireCondition(reserved, 429, 'AUDIO_LIMIT', '今天的朗读额度已用完。');
      state = this.authorize(identity, true);
      adult();
      const repeated = state.seen[operationId];
      if (repeated) {
        requireCondition(
          repeated.hash === requestHash,
          409,
          'IDEMPOTENCY_CONFLICT',
          '同一次操作的内容发生变化。',
        );
        return Response.json(repeated.value);
      }
      const lesson = canPrepare();
      state.approval ??= {
        lessonId: lesson.id,
        revision: data.revision,
        adultId: state.family?.adultId ?? state.id,
        approvedAt: Date.now(),
        checks: data.checks,
      };
      state.audioCount = (state.audioCount ?? 0) + 1;
      state.job = {
        id: crypto.randomUUID(),
        kind: 'audio',
        revision: lesson.revision,
        deadline: Date.now() + AUDIO_DEADLINE,
        stage: '等待生成已审核句子和词卡的 AI 朗读',
        status: 'queued',
        error: null,
        attempts: 0,
        difficulty: lesson.difficulty,
        audioProgress: this.audio.progress(lesson),
      };
      value = { session: this.snapshot(state, '') };
    } else if (action === 'approve') {
      adult();
      const data = z
        .strictObject({
          operationId: uuid,
          revision: z.number().int(),
          checks: z.array(z.literal(true)).length(5),
          settings: settingsSchema,
        })
        .parse(input);
      requireCondition(
        state.content && state.phase === 'review',
        409,
        'INVALID_TRANSITION',
        '请先完成内容审核。',
      );
      requireCondition(
        state.content.lesson.revision === data.revision,
        409,
        'REVISION_CONFLICT',
        '内容已更新，请重新检查。',
      );
      requireCondition(
        !state.illustrationsRequired || this.illustrationStatus(state) === 'ready',
        409,
        'ILLUSTRATIONS_NOT_READY',
        '请先生成本课配图并通过文字和图片安全检查。',
      );
      if (
        (state.content.lesson.source === 'custom' && this.env.OPENAI_SPEECH_API_KEY) ||
        state.job?.kind === 'audio'
      ) {
        requireCondition(
          state.job?.kind === 'audio' &&
            state.job.status === 'ready' &&
            state.approval?.lessonId === state.content.lesson.id &&
            state.approval.revision === data.revision &&
            this.audio.bind(state.content.lesson),
          409,
          'AUDIO_NOT_READY',
          '请先准备本版本全部句子和词卡朗读。',
        );
      }
      state.approval ??= {
        lessonId: state.content.lesson.id,
        revision: data.revision,
        adultId: state.family?.adultId ?? state.id,
        approvedAt: Date.now(),
        checks: data.checks,
      };
      if (state.family) {
        const { familyId, sessionHash, reviewWords } = state.family;
        const lesson = state.content.lesson;
        const focus = new Set(lesson.exercises.flatMap((e) => e.targetWordIds));
        requireCondition(
          reviewWords.every((w) =>
            lesson.words.some(
              (item) =>
                focus.has(item.id) &&
                meaningKey(w.word, w.meaning) === meaningKey(item.word, item.meaning),
            ),
          ),
          422,
          'CONTENT_CONSTRAINT_UNSATISFIED',
          '重点练习词需要覆盖所选复习词及原词义。',
        );
        unwrap(
          await this.env.FAMILIES.getByName(familyId).accountAction(
            familyId,
            sessionHash,
            'lock',
            '',
            state.id,
          ),
        );
      }
      state.learningStarted = Date.now();
      state.phase = 'learning';
      state.mode = 'child';
      state.runtime = randomToken();
      state.settings = data.settings;
      value = { session: this.snapshot(state, state.runtime), runtime: state.runtime };
    } else if (action === 'event') {
      child();
      requireCondition(state.phase === 'learning', 409, 'RUN_FINISHED', '本课已结束。');
      const data = z
        .strictObject({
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
        })
        .parse(input);
      const lesson = state.content!.lesson;
      const allowed =
        data.kind === 'rest' ||
        (data.kind === 'sentence'
          ? lesson.sentences.some((s) => s.id === data.targetId)
          : ['word', 'favorite', 'unfavorite'].includes(data.kind)
            ? lesson.words.some((w) => w.id === data.targetId)
            : lesson.exercises.some((e) => e.id === data.targetId));
      requireCondition(allowed, 400, 'TARGET_INVALID', '学习项目已失效。');
      if (data.kind === 'unfavorite')
        state.events = state.events.filter(
          (event) => !(event.kind === 'favorite' && event.targetId === data.targetId),
        );
      else if (!state.events.some((e) => e.kind === data.kind && e.targetId === data.targetId))
        state.events.push({
          kind: data.kind,
          targetId: data.targetId,
          at: new Date().toISOString(),
        });
      value =
        data.kind === 'hint' ? { hint: state.content!.hints[data.targetId] } : { recorded: true };
    } else if (action === 'answer') {
      child();
      requireCondition(state.phase === 'learning', 409, 'RUN_FINISHED', '本课已结束。');
      const data = answerSchema.parse(input);
      const lesson = state.content!.lesson;
      requireCondition(
        lesson.revision === data.revision,
        409,
        'REVISION_CONFLICT',
        '题目版本已更新。',
      );
      const exercise = lesson.exercises.find((e) => e.id === data.exerciseId);
      requireCondition(exercise, 404, 'NOT_FOUND', '找不到这道题。');
      const targetId = exercise.type === 'match' ? data.leftId : exercise.id;
      requireCondition(
        targetId &&
          (exercise.type !== 'match' || exercise.left.some((item) => item.id === targetId)),
        400,
        'TARGET_INVALID',
        '请选择要配对的英文。',
      );
      if (!data.skip)
        requireCondition(
          data.optionId &&
            (exercise.type === 'match' ? exercise.right : exercise.options).some(
              (o) => o.id === data.optionId,
            ),
          400,
          'OPTION_INVALID',
          '请先选择一个选项。',
        );
      const answer = state.content!.answers[exercise.id]!;
      const correctId = typeof answer === 'string' ? answer : answer[targetId];
      const prior = state.attempts.filter((a) => a.targetId === targetId);
      if (data.review) {
        requireCondition(
          !data.skip && prior.some((attempt) => attempt.result === 'incorrect'),
          409,
          'REVIEW_UNAVAILABLE',
          '只能重新练习本课实际答错的项目。',
        );
        requireCondition(
          !state.reviewAttempts?.some(
            (attempt) => attempt.targetId === targetId && attempt.result === 'correct',
          ),
          409,
          'REVIEW_COMPLETE',
          '这一项已经回顾完成。',
        );
      }
      const support = state.events
        .filter(
          (event) =>
            event.targetId === exercise.id && ['hint', 'adultHelp', 'replay'].includes(event.kind),
        )
        .map((event) => event.kind as 'hint' | 'adultHelp' | 'replay');
      // 重听正常示范单独记录；提示和成人协助才改变支持条件。
      const supported = support.some((kind) => kind === 'hint' || kind === 'adultHelp');
      const attempt: CourseAttempt = {
        id: crypto.randomUUID(),
        exerciseId: exercise.id,
        targetId,
        result: data.skip ? 'skipped' : data.optionId === correctId ? 'correct' : 'incorrect',
        evidence: data.skip
          ? 'skipped'
          : prior.length
            ? 'retry'
            : supported
              ? 'supported'
              : 'independent',
        createdAt: new Date().toISOString(),
        support,
      };
      if (data.review) (state.reviewAttempts ??= []).push(attempt);
      else state.attempts.push(attempt);
      value = {
        attempt,
        mistakes: mistakeReviews(state),
        message:
          attempt.result === 'correct'
            ? '配合得很好，继续下一步吧。'
            : attempt.result === 'skipped'
              ? '这一项先放一放。'
              : '再看看故事里的意思，也可以使用提示。',
      };
    } else if (action === 'finish') {
      child();
      const data = z
        .strictObject({ operationId: uuid, reason: z.enum(['completed', 'early']) })
        .parse(input);
      requireCondition(state.phase === 'learning', 409, 'RUN_FINISHED', '本课已经结束。');
      if (data.reason === 'completed') {
        const all = state.content!.lesson.exercises.every((exercise) =>
          (exercise.type === 'match' ? exercise.left.map((l) => l.id) : [exercise.id]).every((id) =>
            state.attempts.some((a) => a.targetId === id && a.result !== 'incorrect'),
          ),
        );
        requireCondition(all, 409, 'INCOMPLETE', '请完成或跳过剩余练习，也可以提前结束。');
      }
      state.phase = 'finished';
      state.summary = this.summarize(state, data.reason);
      value = { session: this.snapshot(state, identity.runtime) };
    } else throw new HttpError(404, 'NOT_FOUND', '找不到该操作。');
    // 账号在两台设备或不同儿童课堂中仍共享一个活动任务和北京时间自然日额度。
    // 受理阶段仅做本地对象的短事务；外部调用由持久闹钟处理。
    if (
      state.family &&
      state.job?.status === 'queued' &&
      ['generate', 'illustrate', 'audio'].includes(action)
    ) {
      const gate = this.adultBudget(state.family);
      const ticket = state.job.id;
      const accepted = await gate.claimAdultJob(ticket, state.job.deadline, action === 'generate');
      requireCondition(
        accepted !== 'active',
        409,
        'GENERATION_ACTIVE',
        '此成人已有正在处理的任务，请完成或取消后再试。',
      );
      requireCondition(
        accepted !== 'limit',
        429,
        'ADULT_GENERATION_LIMIT',
        '今天已生成 20 次自编故事，请明天再试。',
      );
    }
    if (discardImages) {
      this.discardIllustrations(state, action === 'cancel');
      if (action === 'edit' || action === 'focus') value = { session: this.snapshot(state, '') };
    }
    state.seen[operationId] = { hash: requestHash, value };
    this.ctx.storage.transactionSync(() => {
      if (discardImages) {
        this.images.clear();
        this.audio.clear();
      }
      this.save(state);
    });
    await this.ctx.storage.setAlarm(
      state.job?.status === 'queued' ? Date.now() + 1 : Math.min(state.leaseUntil, state.expiresAt),
    );
    if (action === 'cancel' && state.family && state.job)
      await this.releaseAdult(state.family, state.job.id);
    if (action === 'finish') await this.storeLearning(state);
    return Response.json(value);
  }
  private summarize(
    state: RoomState,
    reason: CourseSummary['reason'],
    finishedAt: string | null = new Date().toISOString(),
  ): CourseSummary {
    const latest = new Map(state.attempts.map((a) => [a.targetId, a]));
    const wordResults = wordPracticeResults(state.content!.lesson, state.attempts, state.events);
    const tip = guidance(
      wordResults,
      state.events,
      state.attempts.some((a) => a.result === 'correct' && a.evidence === 'independent'),
    );
    return {
      reason,
      sentences: state.events.filter((e) => e.kind === 'sentence').length,
      words: state.events.filter((e) => e.kind === 'word').length,
      completed: [...latest.values()].filter((a) => a.result === 'correct').length,
      skipped: [...latest.values()].filter((a) => a.result === 'skipped').length,
      attempts: state.attempts,
      finishedAt,
      wordResults,
      suggestion: tip.title + '。' + tip.reason,
    };
  }

  private adultBudget(family: FamilyCourse) {
    return this.env.QUOTAS.getByName('adult-jobs:' + family.familyId + ':' + family.adultId);
  }
  private async releaseAdult(family: FamilyCourse, ticket: string) {
    await this.adultBudget(family).releaseSlot(ticket);
  }
  // 全平台按工种限并发。票据只在实际调用期间占用，异常和进程退出分别由 finally 和租期回收。
  private async withSlot<T>(
    kind: 'text' | 'image' | 'audio',
    deadline: number,
    signal: AbortSignal,
    run: () => Promise<T>,
    queueDeadline = deadline,
  ) {
    const quota = this.env.QUOTAS.getByName(kind + '-concurrency');
    const ticket = crypto.randomUUID();
    const stopped = () => {
      if (kind === 'audio')
        return new SpeechProviderError('AUDIO_TIMEOUT', false, '音频准备已停止。');
      if (kind === 'image')
        return new ProviderError(signal.aborted ? 'IMAGE_CANCELLED' : 'IMAGE_DEADLINE', false);
      return new ProviderError(
        Date.now() >= deadline ? 'GENERATION_DEADLINE' : 'GENERATION_QUEUE_TIMEOUT',
        false,
      );
    };
    while (!signal.aborted && Date.now() < queueDeadline) {
      const lease =
        kind === 'image' ? IMAGE_REQUEST_LIMIT * 2 + 5000 : kind === 'audio' ? 21000 : 16000;
      if (
        await quota.acquireSlot(
          ticket,
          Math.min(deadline, Date.now() + lease),
          kind === 'text' ? 5 : 2,
        )
      ) {
        try {
          if (signal.aborted || Date.now() >= queueDeadline) throw stopped();
          return await run();
        } finally {
          await quota.releaseSlot(ticket);
        }
      }
      if (!(await waitForRetry(150, queueDeadline, signal))) break;
    }
    throw stopped();
  }

  private async runIllustrations(state: RoomState) {
    const job = state.job!;
    const current = () => {
      const room = this.read();
      return room?.phase === 'review' &&
        room.job?.id === job.id &&
        room.job.status === 'running' &&
        room.content?.lesson.revision === job.revision
        ? room
        : null;
    };
    if (job.status === 'running') {
      // 告警被重放时，供应商可能已完成计费。由成人决定是否启动下一组。
      job.status = 'failed';
      job.error = 'IMAGE_RESULT_UNKNOWN';
      job.stage = '配图中断，请重试';
      this.save(state);
      return;
    }
    const lesson = state.content!.lesson;
    const apiKey = this.env.OPENAI_API_KEY;
    job.status = 'running';
    job.attempts = 1;
    job.stage = '正在检查故事、词卡和练习文字';
    this.save(state);
    const controller = new AbortController();
    this.imageRequest = { id: job.id, controller };
    const { signal } = controller;
    const startedAt = Date.now();
    let requests = 0;
    let failedImage: typeof job.failedImage;
    try {
      if (this.imageMode() !== (state.imageMode ?? 'openai'))
        throw new ProviderError('IMAGE_PROVIDER_NOT_CONFIGURED', false);
      // 调整词卡或编辑教学内容后旧检查失效，成人重新确认后才能检查新文字。原始经历不进入外部图片服务。
      let receipt = state.textReview;
      if (
        !apiKey &&
        (!receipt || receipt.revision !== lesson.revision || receipt.policy !== SAFETY_POLICY)
      ) {
        receipt = await this.withSlot(
          'text',
          job.deadline,
          signal,
          () =>
            checkLessonText(
              this.env.DEEPSEEK_API_KEY,
              state.source,
              state.raw!,
              lesson.revision,
              job.deadline,
              signal,
            ),
          Math.min(job.deadline, Date.now() + 10000),
        );
      }
      const textSafety = apiKey
        ? await moderate(apiKey, JSON.stringify(state.raw), job.deadline, signal)
        : { flagged: false, model: receipt!.model, id: receipt!.id };
      if (textSafety.flagged) throw new ProviderError('ILLUSTRATION_TEXT_FLAGGED', false);
      const status = current();
      if (!status) return;
      status.job!.stage = '正在生成并检查本课配图';
      this.save(status);

      const targets = pictureTargets(lesson);
      const images: CourseImage[] = [];
      const worker = async () => {
        for (let target = targets.shift(); target && !signal.aborted; target = targets.shift()) {
          try {
            images.push(
              !apiKey
                ? await this.withSlot('image', job.deadline, signal, () => localImage(target!))
                : await makeCourseImage(apiKey, target, job.deadline, signal, (run) =>
                    this.withSlot('image', job.deadline, signal, () => {
                      requests++;
                      return run();
                    }),
                  ),
            );
            const latest = current();
            if (!latest || signal.aborted) return;
            // 重新读取课堂，保留并发心跳更新。只有通过审核的图片计入进度。
            latest.job!.imageProgress = {
              checked: images.length,
              total: lesson.sentences.length + lesson.words.length,
            };
            this.save(latest);
          } catch (error) {
            if (!signal.aborted) failedImage = { kind: target.kind, position: target.position };
            controller.abort(error);
            throw error;
          }
        }
      };
      await Promise.allSettled([worker(), worker()]);
      if (signal.aborted) throw signal.reason;
      const latest = current();
      if (!latest) return;
      if (Date.now() >= Math.min(latest.leaseUntil, latest.expiresAt)) {
        await this.retire(latest);
        return;
      }
      if (Date.now() >= job.deadline) throw new ProviderError('IMAGE_DEADLINE', false);
      if (images.length !== lesson.sentences.length + lesson.words.length)
        throw new Error('Illustration targets were incomplete.');
      if (!apiKey && receipt) latest.textReview = receipt;
      latest.illustrationReview = {
        revision: lesson.revision,
        safetyModel: textSafety.model,
        safetyId: textSafety.id,
      };
      latest.job!.status = 'ready';
      latest.job!.stage = apiKey ? '配图已通过检查，请成人审核' : '已用本地素材配图，请成人审核';
      this.ctx.storage.transactionSync(() => {
        this.images.store(latest.content!.lesson, job.id, images);
        this.save(latest);
      });
      console.info(
        JSON.stringify({
          stage: 'illustration',
          status: 'ready',
          imageCount: images.length,
          requests,
          durationMs: Date.now() - startedAt,
        }),
      );
    } catch (error) {
      const latest = current();
      if (!latest) return;
      if (!(error instanceof ProviderError)) throw error;
      latest.job!.status = 'failed';
      latest.job!.error = error.code;
      if (failedImage) latest.job!.failedImage = failedImage;
      latest.job!.stage = '配图未完成';
      console.error(
        JSON.stringify({
          stage: 'illustration',
          status: 'failed',
          errorCode: error.code,
          requests,
          durationMs: Date.now() - startedAt,
        }),
      );
      this.save(latest);
    } finally {
      if (this.imageRequest?.id === job.id) this.imageRequest = null;
    }
  }

  private async runAudio(state: RoomState) {
    const lesson = state.content!.lesson;
    const job = state.job!;
    const current = () => {
      const latest = this.read();
      return latest?.job?.id === job.id &&
        latest.job.status === 'running' &&
        latest.phase === 'review' &&
        latest.mode === 'adult' &&
        latest.content?.lesson.id === lesson.id &&
        latest.content.lesson.revision === lesson.revision &&
        latest.approval?.lessonId === lesson.id &&
        latest.approval.revision === lesson.revision
        ? latest
        : null;
    };
    if (job.status === 'running') {
      job.status = 'failed';
      job.error = 'AUDIO_RESULT_UNKNOWN';
      job.stage = '音频准备中断，请重试剩余部分。';
      this.save(state);
      return;
    }
    job.status = 'running';
    job.stage = '正在合成英语句子和词卡';
    this.save(state);
    const valid = async () => {
      const room = current();
      if (!room || Math.min(room.leaseUntil, room.expiresAt) <= Date.now()) return false;
      if (!room.family) return true;
      const { familyId, sessionHash, childId } = room.family;
      const live = await this.env.FAMILIES.getByName(familyId).accountSession(
        familyId,
        sessionHash,
      );
      return (
        live.ok &&
        live.value.principal.mode === 'adult' &&
        live.value.courseId === room.id &&
        live.value.childId === childId &&
        Boolean(current())
      );
    };
    const progress = (attempt: number) => {
      const latest = current();
      if (!latest || Date.now() >= job.deadline) return false;
      latest.job!.attempts = Math.max(attempt, latest.job!.attempts);
      latest.job!.audioProgress = this.audio.progress(lesson);
      this.save(latest);
      return true;
    };
    try {
      await this.audio.prepare(
        lesson,
        this.env,
        job.deadline,
        valid,
        progress,
        (env, text, options) =>
          this.withSlot('audio', job.deadline, options!.signal!, async () => {
            if (!(await valid()))
              throw new SpeechProviderError('AUDIO_CANCELLED', false, '课堂已变更。');
            return synthesizeSpeech(env, text, options);
          }),
      );
      const latest = current();
      if (!latest) return;
      const count = this.audio.progress(lesson);
      if (count.checked !== count.total || Date.now() >= job.deadline)
        throw new SpeechProviderError('AUDIO_TIMEOUT', false, '朗读准备超时。');
      latest.job!.status = 'ready';
      latest.job!.stage = '英语朗读已就绪';
      latest.job!.audioProgress = count;
      this.save(latest);
    } catch (cause) {
      const latest = current();
      if (!latest) return;
      if (
        !(cause instanceof SpeechProviderError) &&
        !(cause instanceof Error && ['TimeoutError', 'AbortError'].includes(cause.name))
      )
        throw cause;
      latest.job!.status = 'failed';
      latest.job!.stage = '本课朗读暂未完成，请重试剩余部分。';
      latest.job!.error = cause instanceof SpeechProviderError ? cause.code : 'AUDIO_TIMEOUT';
      latest.job!.audioProgress = this.audio.progress(lesson);
      this.save(latest);
    }
  }
  async alarm(): Promise<void> {
    let state = this.read();
    if (!state) return;
    if (Date.now() >= Math.min(state.leaseUntil, state.expiresAt)) {
      await this.retire(state);
      return;
    }
    const owner = state.family,
      ticket = state.job?.id;
    try {
      if (state.job?.kind === 'audio' && ['queued', 'running'].includes(state.job.status)) {
        await this.runAudio(state);
      } else if (state.job?.kind === 'images' && ['queued', 'running'].includes(state.job.status)) {
        await this.runIllustrations(state);
      } else if (state.job?.status === 'running') {
        state.job.status = 'failed';
        state.job.error = 'PROVIDER_RESULT_UNKNOWN';
        state.job.stage = '生成中断，请重新发起';
        this.save(state);
      }
      if (state.job?.status === 'queued' && !state.job.kind) {
        const id = state.job.id;
        state.job.status = 'running';
        state.job.stage = '正在等待文字生成';
        this.save(state);
        const controller = new AbortController();
        this.textRequest = controller;
        const { signal } = controller;
        let correction = '';
        // 初次调用加三次重试，共用固定的 45 秒期限，等待期间不占用供应商并发名额。
        for (let attempt = 1; attempt <= 4; attempt += 1) {
          state = this.read();
          if (!state || state.job?.id !== id || state.job.status !== 'running') break;
          try {
            const deadline = state.job.deadline;
            const result = await this.withSlot(
              'text',
              deadline,
              signal,
              async () => {
                const request = this.read();
                if (
                  signal.aborted ||
                  !request ||
                  request.job?.id !== id ||
                  request.job.status !== 'running'
                )
                  throw new ProviderError('GENERATION_CANCELLED', false);
                if (
                  Date.now() >=
                  Math.min(request.job.deadline, request.leaseUntil, request.expiresAt)
                )
                  throw new ProviderError('GENERATION_DEADLINE', false);
                request.job.attempts = attempt;
                request.job.stage = '正在生成英语故事与练习（第 ' + attempt + ' 次尝试）';
                this.save(request);
                return generateStory(
                  this.env.DEEPSEEK_API_KEY,
                  request.source,
                  request.job.difficulty,
                  request.job.deadline,
                  correction,
                  request.family?.reviewWords,
                  signal,
                  {
                    gradeBand: request.settings.gradeBand,
                    englishStart: request.family?.englishStart,
                  },
                );
              },
              attempt === 1 ? deadline - 35_000 : deadline,
            );
            const latest = this.read();
            if (!latest || latest.job?.id !== id || latest.job.status !== 'running') break;
            if (Date.now() >= Math.min(latest.leaseUntil, latest.expiresAt)) {
              await this.retire(latest);
              return;
            }
            // 网络完成与解析结束都必须处于原任务期限内，迟到内容不能进入审核。
            if (Date.now() >= latest.job.deadline) {
              latest.job.status = 'failed';
              latest.job.error = 'GENERATION_DEADLINE';
              latest.job.stage = '生成未完成';
              this.save(latest);
              break;
            }
            const requested = latest.family?.reviewWords ?? [];
            if (requested.length) {
              const words = result.content.lesson.words;
              const targets = requested.map((w) =>
                words.find(
                  (item) => meaningKey(item.word, item.meaning) === meaningKey(w.word, w.meaning),
                ),
              );
              if (targets.some((t) => !t))
                throw new ProviderError('CONTENT_CONSTRAINT_UNSATISFIED', true);
              const ids = targets.map((t) => t!.id);
              if (ids.length === 1) ids.push(words.find((w) => !ids.includes(w.id))!.id);
              const focused = focusExercises(result.content, result.raw, ids);
              result.content = focused.content;
              result.raw = focused.raw;
            }
            // 本地图片白名单只能限定图形。另用现有文字服务检查输入和最终教学文字，与本次修订版绑定。
            let receipt: SafetyReceipt | undefined;
            if (latest.imageMode === 'local') {
              latest.job.stage = '正在检查故事和课程文字';
              this.save(latest);
              receipt = await this.withSlot(
                'text',
                deadline,
                signal,
                () =>
                  checkLessonText(
                    this.env.DEEPSEEK_API_KEY,
                    latest.source,
                    result.raw,
                    result.content.lesson.revision,
                    deadline,
                    signal,
                  ),
                Math.min(Date.now() + 10000, deadline),
              );
            }
            // 检查期间的心跳、取消、授权撤回和课堂结束均以最新状态为准。
            const checked = this.read();
            if (
              !checked ||
              checked.job?.id !== id ||
              checked.job.status !== 'running' ||
              signal.aborted
            )
              break;
            if (Date.now() >= Math.min(checked.leaseUntil, checked.expiresAt)) {
              await this.retire(checked);
              return;
            }
            if (Date.now() >= deadline) throw new ProviderError('GENERATION_DEADLINE', false);
            if (receipt) checked.textReview = receipt;
            checked.content = result.content;
            checked.raw = result.raw;
            checked.phase = 'review';
            checked.job.status = 'ready';
            checked.job.stage = '内容已生成，请成人审核';
            this.save(checked);
            break;
          } catch (error) {
            const latest = this.read();
            if (!latest || latest.job?.id !== id || latest.job.status !== 'running') break;
            const expected =
              error instanceof ProviderError ||
              error instanceof z.ZodError ||
              error instanceof SyntaxError ||
              (error instanceof Error &&
                (error.message.startsWith('CONTENT_INVALID') ||
                  ['TimeoutError', 'AbortError'].includes(error.name))) ||
              (error instanceof TypeError && /fetch|network/i.test(error.message));
            if (!expected) throw error;
            const code =
              error instanceof ProviderError
                ? error.code
                : error instanceof z.ZodError || error instanceof SyntaxError
                  ? 'CONTENT_INVALID'
                  : error instanceof Error && error.message.startsWith('CONTENT_INVALID')
                    ? error.message
                    : error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)
                      ? 'GENERATION_DEADLINE'
                      : 'PROVIDER_CONNECTION_FAILED';
            const retryable =
              error instanceof ProviderError
                ? error.retryable
                : code.startsWith('CONTENT_INVALID') ||
                  code === 'PROVIDER_CONNECTION_FAILED' ||
                  code === 'GENERATION_DEADLINE';
            correction = code;
            console.error(JSON.stringify({ stage: 'generation', errorCode: code, attempt }));
            const wait = Math.max(
              1000 * 2 ** (attempt - 1),
              error instanceof ProviderError ? error.retryAfter : 0,
            );
            if (retryable && attempt < 4 && Date.now() + wait < latest.job.deadline) {
              latest.job.stage = '正在等待重试（已尝试 ' + attempt + ' 次）';
              this.save(latest);
              if (await waitForRetry(wait, latest.job.deadline, signal)) continue;
              const current = this.read();
              if (!current || current.job?.id !== id || current.job.status !== 'running') break;
              current.job.status = 'failed';
              current.job.error = 'GENERATION_DEADLINE';
              current.job.stage = '生成超时，请重新尝试';
              this.save(current);
              break;
            }
            latest.job.status = 'failed';
            latest.job.error = code;
            latest.job.stage = '生成未完成';
            this.save(latest);
            break;
          }
        }
      }
    } finally {
      this.textRequest = null;
      if (owner && ticket) await this.releaseAdult(owner, ticket);
    }
    const latest = this.read();
    if (latest)
      // 取消期间可能已经接收下一次生成，旧请求结束后仍需及时唤醒新任务。
      await this.ctx.storage.setAlarm(
        latest.job?.status === 'queued'
          ? Date.now() + 1
          : Math.min(latest.leaseUntil, latest.expiresAt),
      );
  }
}

export class TrafficQuota extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS quota (key TEXT PRIMARY KEY, used INTEGER NOT NULL, expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
    );
  }
  ready(): boolean {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      sql.exec("INSERT OR REPLACE INTO quota VALUES('probe',1,?)", Date.now() + 60_000);
      const result =
        sql.exec<{ used: number }>("SELECT used FROM quota WHERE key='probe'").one().used === 1;
      sql.exec("DELETE FROM quota WHERE key='probe'");
      return result;
    });
  }
  // 每个随机分享链接只有独立的路由对象；其中不保存家庭资料或凭证原文。
  async bindShare(destination: string, expires: number) {
    await this.ctx.storage.put('share', { destination, expires });
    await this.ctx.storage.setAlarm(expires);
  }
  async shareDestination() {
    const item = await this.ctx.storage.get<{ destination: string; expires: number }>('share');
    return item && item.expires > Date.now() ? item.destination : null;
  }
  // 每个来源的课堂配额独立于图像并发槽。关闭立即释放，离线时根据租约淘汰。
  claimClass(id: string, expires: number) {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      sql.exec(
        'CREATE TABLE IF NOT EXISTS live_classes (id TEXT PRIMARY KEY,expires INTEGER NOT NULL)',
      );
      sql.exec('DELETE FROM live_classes WHERE expires<=?', Date.now());
      if (
        sql
          .exec<{ total: number }>('SELECT COUNT(*) AS total FROM live_classes WHERE id<>?', id)
          .one().total >= 2
      )
        return false;
      sql.exec('INSERT OR REPLACE INTO live_classes VALUES(?,?)', id, expires);
      return true;
    });
  }
  releaseClass(id: string) {
    this.ctx.storage.sql.exec('DELETE FROM live_classes WHERE id=?', id);
  }
  adultAvailability(): 'active' | 'limit' | 'ready' {
    const now = Date.now();
    const sql = this.ctx.storage.sql;
    sql.exec(
      'CREATE TABLE IF NOT EXISTS image_slots (id TEXT PRIMARY KEY,expires INTEGER NOT NULL)',
    );
    if (sql.exec('SELECT 1 FROM image_slots WHERE expires>? LIMIT 1', now).toArray().length)
      return 'active';
    const date = Math.floor((now + 8 * 3600000) / 86_400_000);
    if (
      sql
        .exec('SELECT 1 FROM quota WHERE key=? AND expires>? AND used>=20', 'stories:' + date, now)
        .toArray().length
    )
      return 'limit';
    return 'ready';
  }
  async claimAdultJob(
    id: string,
    expires: number,
    story: boolean,
  ): Promise<'ready' | 'active' | 'limit'> {
    if (!this.acquireSlot(id, expires, 1)) return 'active';
    if (!story) return 'ready';
    const day = 86_400_000;
    // 按上海零点刷新，自编课累计次数与不同成人、不同日期分开。
    const now = Date.now();
    const date = Math.floor((now + 8 * 3600000) / day);
    const remaining = (date + 1) * day - 8 * 3600000 - now;
    try {
      if (await this.reserve('stories:' + date, 20, remaining, 'story:' + id)) return 'ready';
      this.releaseSlot(id);
      return 'limit';
    } catch (cause) {
      this.releaseSlot(id);
      throw cause;
    }
  }
  acquireSlot(id: string, expires: number, limit: 1 | 2 | 5 = 2): boolean {
    const now = Date.now();
    if (expires <= now) return false;
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      sql.exec(
        'CREATE TABLE IF NOT EXISTS image_slots (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
      );
      sql.exec('DELETE FROM image_slots WHERE expires<=?', now);
      if (
        sql.exec<{ total: number }>('SELECT COUNT(*) AS total FROM image_slots').one().total >=
        limit
      )
        return false;
      sql.exec('INSERT INTO image_slots VALUES (?,?)', id, expires);
      return true;
    });
  }
  releaseSlot(id: string): void {
    this.ctx.storage.sql.exec('DELETE FROM image_slots WHERE id=?', id);
  }
  async reserve(key: string, limit: number, period: number, operationId: string): Promise<boolean> {
    const now = Date.now();
    const sql = this.ctx.storage.sql;
    const allowed = this.ctx.storage.transactionSync(() => {
      sql.exec('DELETE FROM reservations WHERE expires<=?', now);
      sql.exec('DELETE FROM quota WHERE expires<=?', now);
      if (sql.exec('SELECT id FROM reservations WHERE id=?', operationId).toArray().length)
        return true;
      const row = sql
        .exec<{ used: number; expires: number }>('SELECT used,expires FROM quota WHERE key=?', key)
        .toArray()[0];
      if (row && row.used >= limit) return false;
      const expires = row?.expires ?? now + period;
      sql.exec(
        'INSERT INTO quota(key,used,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET used=used+1',
        key,
        expires,
      );
      sql.exec('INSERT INTO reservations(id,expires) VALUES(?,?)', operationId, expires);
      return true;
    });
    await this.ctx.storage.setAlarm(now + period);
    return allowed;
  }
  async alarm() {
    await this.ctx.storage.delete('share');
    this.ctx.storage.sql.exec('DELETE FROM quota; DELETE FROM reservations');
  }
}
