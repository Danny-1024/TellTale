import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type AdultProof from '../family/AdultProof.vue';
import { useRoute, useRouter } from 'vue-router';
import type { CourseSnapshot, CourseReview, CourseAttempt, StoryLesson } from '@telltale/contracts';
import {
  COURSE_MEDIA_PATH,
  inspectStoryInput,
  isClassicStoryId,
  reviewIssues,
} from '@telltale/contracts';
import * as api from './api';
import { rememberChild } from '../entry/session-events';
import {
  appendStoryPrompt,
  courseEntry,
  learningInstruction,
  nextLessonPreparation,
  recordsLearningRest,
  STORY_PROMPTS,
} from './experience';
import { instructionFor } from './instructions';
import {
  LessonAudio,
  renderBook,
  renderPracticeReport,
  speechRate,
  type PlaybackKind,
} from './media';
import { type SampleId } from './sampleCatalog';

export function useCourse() {
  const proof = ref<InstanceType<typeof AdultProof>>();
  // 本课口令只在成人设置阶段输入，提交或离开页面立即清除。
  const classCode = ref(''),
    groupSize = ref<number | ''>('');
  async function openClass(settings: CourseSnapshot['settings']) {
    const pin = classCode.value;
    classCode.value = '';
    if (sampleOnly.value) return api.createSampleSession(settings, pin);
    return api.createSession(settings, pin, groupSize.value === '' ? undefined : groupSize.value);
  }
  const stage = ref('home');
  const session = ref<CourseSnapshot | null>(null);
  const review = ref<CourseReview | null>(null);
  const consentToIllustrate = ref(false);
  const pictureUrls = ref<Record<string, string>>({});
  let pictureSequence = 0;
  function clearPictures() {
    pictureSequence++;
    Object.values(pictureUrls.value).forEach((url) => URL.revokeObjectURL(url));
    pictureUrls.value = {};
  }
  function imageSource(url: string | null | undefined) {
    if (!url) return undefined;
    return url.startsWith(COURSE_MEDIA_PATH) ? pictureUrls.value[url] : url;
  }
  const privateImagePaths = (item: StoryLesson) =>
    [...item.sentences, ...item.words].flatMap(({ imageUrl }) =>
      imageUrl?.startsWith(COURSE_MEDIA_PATH) ? [imageUrl] : [],
    );
  const illustrationsVisible = computed(
    () =>
      review.value?.illustrations !== 'ready' ||
      privateImagePaths(review.value.lesson).every((url) => pictureUrls.value[url]),
  );
  async function loadPictures(item: StoryLesson) {
    clearPictures();
    const sequence = pictureSequence;
    const paths = privateImagePaths(item);
    const blobs = await Promise.all(paths.map(api.getCourseImage));
    if (sequence === pictureSequence)
      pictureUrls.value = Object.fromEntries(
        paths.map((path, index) => [path, URL.createObjectURL(blobs[index]!)]),
      );
  }
  const busy = ref(false),
    error = ref(''),
    loading = ref(true),
    playing = ref(false);
  const playback = ref<PlaybackKind | null>(null);
  const route = useRoute();
  const router = useRouter();
  // 创建后只信任服务端返回的课堂类型，刷新或改动地址栏都不能开启额外能力。
  const sampleOnly = computed(() =>
    session.value ? session.value.kind === 'sample' : route.query.mode === 'trial',
  );
  const adoptNextSuggestion = ref(false);
  const nextLessonSuggestion = ref('');
  const chosen = ref<'sample' | 'custom' | null>(null);
  const helpNotice = ref('');
  const sampleId = ref<SampleId>('park-morning');
  const speechNotice = ref('');
  const reviewTab = ref<'story' | 'words' | 'exercises' | 'focus'>('story');
  const storyPrompts = STORY_PROMPTS;
  const story = ref(''),
    confirmed = ref(false),
    difficulty = ref<'L' | 'M' | 'H'>('L');
  const checks = ref([false, false, false, false, false]);
  const focusWordIds = ref<string[]>([]);
  const savedFocus = computed(() => [
    ...new Set(review.value?.lesson.exercises.flatMap((item) => item.targetWordIds) ?? []),
  ]);
  const focusChanged = computed(
    () => [...focusWordIds.value].sort().join(',') !== [...savedFocus.value].sort().join(','),
  );
  const editIssues = computed(() =>
    review.value?.raw ? reviewIssues(review.value.raw, review.value.lesson.difficulty) : [],
  );
  const settings = ref<CourseSnapshot['settings']>({
    gradeBand: '1-2',
    showChinese: true,
    volume: 0.8,
    reduceMotion: true,
  });
  const sentenceIndex = ref(0),
    exerciseIndex = ref(0),
    wordIndex = ref<number | null>(null);
  const selected = ref<string | null>(null),
    leftId = ref<string | null>(null);
  const resolved = ref<Record<string, 'correct' | 'skipped'>>({});
  const feedback = ref(''),
    hint = ref(''),
    lastAttempt = ref<CourseAttempt | null>(null);
  const dialog = ref<'help' | 'adult' | 'end' | 'privacy' | 'guide' | 'close' | 'next' | null>(
    null,
  );
  const returnStage = ref('listen'),
    bookUrl = ref(''),
    reportUrl = ref('');
  function clearExports() {
    if (bookUrl.value) URL.revokeObjectURL(bookUrl.value);
    if (reportUrl.value) URL.revokeObjectURL(reportUrl.value);
    bookUrl.value = '';
    reportUrl.value = '';
  }
  const audio = new LessonAudio((value, kind) => {
    playing.value = value;
    playback.value = kind;
  });
  let interval: ReturnType<typeof setInterval> | undefined;
  let polling = false;
  const lesson = computed(() => session.value?.lesson ?? null);
  const favoriteWords = computed(
    () =>
      lesson.value?.words.filter((item) => session.value?.favoriteWordIds?.includes(item.id)) ?? [],
  );
  async function setFavorite(wordId: string, saved: boolean) {
    await act(async () => {
      await api.recordEvent(saved ? 'favorite' : 'unfavorite', wordId);
      // 读取服务端最新收藏，重复请求也使用本课当前的列表。
      session.value = (await api.loadSession()).session;
    });
  }
  const sentence = computed(() => lesson.value?.sentences[sentenceIndex.value] ?? null);
  const word = computed(() =>
    wordIndex.value === null ? null : (lesson.value?.words[wordIndex.value] ?? null),
  );
  const exercise = computed(() => lesson.value?.exercises[exerciseIndex.value] ?? null);
  const targetId = computed(() =>
    exercise.value?.type === 'match' ? leftId.value : exercise.value?.id,
  );
  const targets = computed(() =>
    exercise.value?.type === 'match'
      ? exercise.value.left.map((item) => item.id)
      : [exercise.value?.id ?? ''],
  );
  const exerciseDone = computed(() => targets.value.every((id) => resolved.value[id]));
  const storyInput = computed(() => inspectStoryInput(story.value));
  const count = computed(() => storyInput.value.count);
  const inputIssue = computed(() => storyInput.value.issue);
  const progress = computed(() =>
    stage.value === 'listen'
      ? `第 ${sentenceIndex.value + 1} 句 / 共 ${lesson.value?.sentences.length ?? 0} 句`
      : stage.value === 'practice'
        ? `练习 ${exerciseIndex.value + 1} / 3`
        : stage.value === 'rest'
          ? '休息时间'
          : stage.value === 'summary' || stage.value === 'book'
            ? '本课完成'
            : '跟着自己的节奏',
  );
  const isChild = computed(() =>
    ['choose', 'cover', 'listen', 'practice', 'rest', 'summary', 'book', 'report'].includes(
      stage.value,
    ),
  );
  const currentInstruction = computed(() =>
    instructionFor(stage.value, exercise.value?.type, exerciseDone.value),
  );
  const instruction = computed(() => currentInstruction.value.text);
  const resumeInstruction = computed(() =>
    learningInstruction(returnStage.value, exercise.value?.type, exerciseDone.value),
  );
  const endDialog = computed(() =>
    session.value?.phase === 'learning' ? ('end' as const) : ('close' as const),
  );
  async function act(operation: () => Promise<void>) {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      await operation();
    } catch (cause) {
      error.value =
        cause instanceof api.ApiError
          ? cause.message
          : cause instanceof Error
            ? cause.message
            : '操作失败，请重试。';
      if (!(cause instanceof api.ApiError)) console.error(cause);
      if (cause instanceof api.ApiError && cause.status === 401) {
        clearExports();
        clearPictures();
        audio.stop();
        session.value = null;
        stage.value = 'expired';
      }
    } finally {
      busy.value = false;
    }
  }
  function move(next: string) {
    audio.stop();
    helpNotice.value = '';
    speechNotice.value = '';
    // 恢复休息前的选择；从成人准备或失败页重新进入选课时不预选。
    if (next === 'choose' && stage.value !== 'rest') chosen.value = null;
    stage.value = next;
  }
  async function openReview() {
    review.value = await api.getReview();
    consentToIllustrate.value = false;
    focusWordIds.value = [...savedFocus.value];
    // 同一审核版本完成音频后保留已确认的检查项，修改故事后由服务端重置。
    checks.value = Array(5).fill(review.value.narration === 'ready');
    reviewTab.value = 'story';
    move('review');
    await loadPictures(review.value.lesson);
  }
  function applyEntryQuery() {
    const entry = courseEntry(route.query);
    chosen.value = route.query.mode === 'custom' ? entry.chosen : null;
    if (entry.sampleId) sampleId.value = entry.sampleId;
  }
  function selectSample(id: SampleId) {
    chosen.value = 'sample';
    sampleId.value = id;
  }
  function insertPrompt(label: string) {
    story.value = appendStoryPrompt(story.value, label);
  }
  async function apply(result: api.CourseResult, fromRefresh = false) {
    // 旧版本完成回执升级时，重新读取服务端逐词投影，保留真实原始记录。
    if (result.session.summary && !result.session.summary.wordResults)
      result = await api.loadSession();
    // 同一课的准备、审核与生成轮询不应覆盖成人刚修改的课程设置。
    if (fromRefresh || session.value?.id !== result.session.id || result.session.mode === 'child')
      settings.value = { gradeBand: '1-2', ...result.session.settings };
    session.value = result.session;
    if (
      result.session.kind === 'family' &&
      result.session.mode === 'adult' &&
      result.session.phase === 'prepare' &&
      !result.session.job &&
      fromRefresh
    ) {
      difficulty.value = result.session.familyPreparation?.difficulty ?? 'L';
      nextLessonSuggestion.value = result.session.familyPreparation?.suggestion ?? '';
      chosen.value = result.session.familyPreparation?.reviewWords.length ? 'custom' : null;
      move('setup');
      return;
    }
    if (
      result.session.kind === 'sample' &&
      result.session.phase === 'prepare' &&
      result.session.mode === 'adult'
    ) {
      chosen.value = 'sample';
      move('setup');
      return;
    }
    if (fromRefresh && result.session.mode === 'child') {
      move('recover');
      return;
    }
    if (result.session.job && ['running', 'queued'].includes(result.session.job.status)) {
      clearPictures();
      move('waiting');
    } else if (result.session.phase === 'review') await openReview();
    else if (result.session.phase === 'finished') {
      move('summary');
      if (result.session.lesson) await loadPictures(result.session.lesson);
    } else if (result.session.job?.status === 'failed') {
      move('generation-error');
    } else
      move(
        chosen.value === 'custom' || result.session.familyPreparation?.reviewWords.length
          ? 'input'
          : 'choose',
      );
  }
  async function create() {
    await act(async () => {
      if (sampleOnly.value) {
        const selectedSettings = { ...settings.value };
        if (!session.value) await apply(await openClass(selectedSettings));
        await apply(await api.command('sample', { sampleId: sampleId.value }));
        settings.value = selectedSettings;
        return;
      }
      const book = session.value?.kind === 'family' ? null : courseEntry(route.query).sampleId;
      if (isClassicStoryId(book)) {
        // 首页已选择书目，保存本次显示设置后直接进入该书的成人审核。
        const selectedSettings = { ...settings.value };
        if (session.value?.phase !== 'prepare') await apply(await openClass(selectedSettings));
        await apply(await api.command('sample', { sampleId: book }));
        settings.value = selectedSettings;
        return;
      }
      // 本课已经建立时复用当前课堂，显示设置随成人批准保存。
      if (session.value?.phase === 'prepare') {
        move(chosen.value === 'custom' ? 'input' : 'choose');
        return;
      }
      await apply(await openClass(settings.value));
    });
  }
  async function chooseStory() {
    if (!chosen.value) return;
    await act(async () => {
      if (chosen.value === 'sample')
        await apply(await api.command('sample', { sampleId: sampleId.value }));
      else {
        confirmed.value = false;
        move('input');
      }
    });
  }
  async function generate() {
    await act(async () => {
      if (inputIssue.value)
        throw new api.ApiError(400, inputIssue.value.code, inputIssue.value.message);
      if (!confirmed.value)
        throw new api.ApiError(400, 'CONFIRMATION_REQUIRED', '请检查全文并确认发送。');
      await apply(
        await api.command('generate', {
          source: storyInput.value.source,
          difficulty: difficulty.value,
          confirmed: confirmed.value,
        }),
      );
    });
  }
  async function cancelGeneration() {
    await act(async () => {
      const result = await api.command('cancel', { jobId: session.value?.job?.id });
      if (result.session.job?.kind) await apply(result);
      else {
        session.value = result.session;
        move('input');
      }
    });
  }
  async function illustrate() {
    await act(async () => {
      await apply(
        await api.command('illustrate', {
          revision: review.value!.lesson.revision,
          confirmed: consentToIllustrate.value,
        }),
      );
    });
  }
  async function saveEdits() {
    await act(async () => {
      if (editIssues.value.length) throw new Error(editIssues.value.join('；'));
      await apply(
        await api.command('edit', {
          revision: review.value!.lesson.revision,
          raw: review.value!.raw,
        }),
      );
    });
  }
  async function saveFocus() {
    await act(async () => {
      await apply(
        await api.command('focus', {
          revision: review.value!.lesson.revision,
          wordIds: focusWordIds.value,
        }),
      );
    });
  }
  async function start() {
    await act(async () => {
      if (review.value?.narration === 'required') {
        await apply(
          await api.command('audio', {
            lessonId: review.value.lesson.id,
            revision: review.value.lesson.revision,
            checks: checks.value,
            confirmed: true,
          }),
        );
        return;
      }
      const result = await api.command('approve', {
        revision: review.value!.lesson.revision,
        checks: checks.value,
        settings: settings.value,
      });
      session.value = result.session;
      clearExports();
      review.value = null;
      story.value = '';
      checks.value.fill(false);
      sentenceIndex.value = 0;
      exerciseIndex.value = 0;
      wordIndex.value = null;
      resolved.value = {};
      hint.value = '';
      selected.value = null;
      leftId.value = null;
      lastAttempt.value = null;
      move('cover');
    });
  }
  async function visitSentence(index: number) {
    await act(async () => {
      audio.stop();
      wordIndex.value = null;
      const current = lesson.value!.sentences[index]!;
      await api.recordEvent('sentence', current.id);
      sentenceIndex.value = index;
      move('listen');
    });
  }
  async function showWord(index: number | null) {
    await act(async () => {
      audio.stop();
      if (index !== null) await api.recordEvent('word', lesson.value!.words[index]!.id);
      wordIndex.value = index;
    });
  }
  async function readInstruction() {
    if (playback.value === 'instruction') return audio.stop();
    helpNotice.value = '';
    if (settings.value.volume === 0) {
      helpNotice.value = '本课已静音，请阅读上方的步骤。';
      return;
    }
    // 指令与课程共用一个播放器，进入休息、关闭帮助或切到后台都会中断播放。
    await audio.playInstruction(currentInstruction.value, settings.value.volume, () => {
      helpNotice.value = '步骤音频暂时无法播放，请阅读上方的文字，或请成人陪你看。';
    });
  }
  async function speakText(text: string | null | undefined) {
    if (!text) return;
    speechNotice.value = '';
    try {
      await audio.speak(
        text,
        speechRate(lesson.value?.difficulty ?? difficulty.value),
        'en-US',
        settings.value.volume,
      );
    } catch (cause) {
      speechNotice.value =
        cause instanceof Error ? cause.message : '朗读没有完成，仍可以阅读文字。';
    }
  }
  async function toggleAudio(url: string | null, isReplay = false) {
    // 示例音频和本地朗读共用停止入口，正在朗读时仍可改播示例音频。
    if (playback.value === 'audio') {
      audio.stop();
      return;
    }
    if (playing.value) audio.stop();
    await act(async () => {
      if (!url) return;
      if (isReplay && exercise.value) await api.recordEvent('replay', exercise.value.id);
      await audio.play(
        url,
        settings.value.volume,
        api.getCourseAudio,
        speechRate(lesson.value?.difficulty ?? difficulty.value),
      );
    });
  }
  function resetQuestion() {
    selected.value = null;
    leftId.value = null;
    feedback.value = '';
    hint.value = '';
    lastAttempt.value = null;
  }
  function practice() {
    audio.stop();
    resetQuestion();
    move('practice');
  }
  async function answer(skip = false) {
    await act(async () => {
      if (!exercise.value || !targetId.value) throw new Error('请先选择一个英文词。');
      const result = await api.submitAnswer({
        revision: lesson.value!.revision,
        exerciseId: exercise.value.id,
        leftId: exercise.value.type === 'match' ? leftId.value : null,
        optionId: skip ? null : selected.value,
        skip,
      });
      lastAttempt.value = result.attempt;
      session.value!.mistakes = result.mistakes;
      feedback.value = result.message;
      if (result.attempt.result !== 'incorrect')
        resolved.value[result.attempt.targetId] = result.attempt.result;
      if (exercise.value.type === 'match' && result.attempt.result !== 'incorrect') {
        leftId.value = null;
        selected.value = null;
      }
    });
  }
  function retry() {
    if (targetId.value) delete resolved.value[targetId.value];
    selected.value = null;
    feedback.value = '';
    lastAttempt.value = null;
  }
  async function reviewMistake(exerciseId: string, leftId: string | null, optionId: string) {
    await act(async () => {
      const result = await api.submitAnswer({
        revision: lesson.value!.revision,
        exerciseId,
        leftId,
        optionId,
        skip: false,
        review: true,
      });
      // 回顾状态只随服务端已接收的作答更新，不推进普通练习。
      session.value!.mistakes = result.mistakes;
    });
  }
  async function showHint() {
    await act(async () => {
      if (!exercise.value) return;
      const result = await api.recordEvent('hint', exercise.value.id);
      hint.value = result.hint ?? '';
      dialog.value = null;
    });
  }
  async function adultHelp() {
    await act(async () => {
      if (stage.value === 'practice' && exercise.value)
        await api.recordEvent('adultHelp', exercise.value.id);
      // 提示不覆盖原先的作答反馈，切换任务时才清除。
      helpNotice.value = '可以请身边的成人陪你看一看。';
      dialog.value = null;
    });
  }
  async function rest() {
    if (stage.value === 'rest' || !isChild.value) return;
    audio.stop();
    await act(async () => {
      if (recordsLearningRest(stage.value, session.value?.phase)) await api.recordEvent('rest', '');
      dialog.value = null;
      returnStage.value = stage.value;
      move('rest');
    });
  }
  function resume() {
    move(returnStage.value);
  }
  async function finish(reason: 'completed' | 'early') {
    audio.stop();
    await act(async () => {
      await apply(await api.command('finish', { reason }));
      dialog.value = null;
      move('summary');
    });
  }
  async function nextQuestion() {
    if (exerciseIndex.value < 2) {
      exerciseIndex.value += 1;
      resetQuestion();
    } else await finish('completed');
  }
  async function returnToAdult() {
    const classroom = Boolean(session.value?.requiresAdultCode);
    const needsCode =
      (session.value?.kind === 'family' || classroom) && session.value?.mode === 'child';
    const code = needsCode
      ? await proof.value?.ask(
          '返回成人模式。学习中返回会结束本课，并保留已提交的练习。',
          classroom,
        )
      : '';
    if (needsCode && !code) throw new api.ApiError(400, 'CANCELLED', '已取消，仍在儿童模式。');
    return api.unlock(code ?? '');
  }
  async function unlockAdult() {
    await act(async () => {
      // 选故事仍由成人陪同；已交给儿童的课堂始终由服务端校验口令后才能返回。
      if (session.value?.mode === 'adult' && session.value.phase === 'prepare') {
        chosen.value = 'sample';
        dialog.value = null;
        move('setup');
        return;
      }
      const result = await returnToAdult();
      dialog.value = null;
      await apply(result);
    });
  }
  // 预览不提供保存入口。下载时先取回经服务端验证的成人态，再交给浏览器保存。
  async function downloadPreview(kind: 'book' | 'report') {
    await act(async () => {
      const current = session.value;
      const url = kind === 'book' ? bookUrl.value : reportUrl.value;
      if (!current || !url) return;
      const result = current.mode === 'child' ? await returnToAdult() : await api.loadSession();
      if (
        result.session.mode !== 'adult' ||
        result.session.id !== current.id ||
        result.session.phase !== 'finished'
      )
        throw new Error('请重新进入本课后下载。');
      session.value = result.session;
      const a = document.createElement('a');
      a.href = url;
      a.download = kind === 'book' ? 'TellTale-story.png' : 'TellTale-practice-report.png';
      a.click();
    });
  }
  async function makeBook() {
    await act(async () => {
      if (bookUrl.value) URL.revokeObjectURL(bookUrl.value);
      const blob = await renderBook(lesson.value!, imageSource);
      bookUrl.value = URL.createObjectURL(blob);
      move('book');
    });
  }
  async function makeReport() {
    await act(async () => {
      const report = await api.getReport();
      const blob = await renderPracticeReport(report);
      if (reportUrl.value) URL.revokeObjectURL(reportUrl.value);
      reportUrl.value = URL.createObjectURL(blob);
      move('report');
    });
  }
  async function close() {
    await act(async () => {
      // 页面重新打开后运行令牌已失效，先恢复当前课堂再执行已确认的清理。
      const household = session.value?.kind === 'family';
      if (
        stage.value === 'recover' ||
        ((household || session.value?.requiresAdultCode) && session.value?.mode === 'child')
      )
        await returnToAdult();
      await api.closeSession();
      session.value = null;
      review.value = null;
      story.value = '';
      dialog.value = null;
      nextLessonSuggestion.value = '';
      adoptNextSuggestion.value = false;
      clearExports();
      clearPictures();
      move('home');
      if (household) await router.replace('/family');
    });
  }
  async function prepareNextLesson() {
    await act(async () => {
      if (!adoptNextSuggestion.value) return;
      if (session.value?.kind === 'family') {
        if (session.value.mode === 'child') session.value = (await returnToAdult()).session;
        const adopted = await api.adoptCourse();
        await api.closeSession();
        rememberChild(adopted.childId);
        await router.replace('/family');
        return;
      }
      if (session.value?.requiresAdultCode && session.value.mode === 'child') await returnToAdult();
      const current = await api.loadSession();
      const preparation = nextLessonPreparation(current.session);
      // 清理成功后才切换入口，失败保留本课结果与已选建议，允许继续重试。
      await api.closeSession();
      session.value = null;
      review.value = null;
      story.value = '';
      confirmed.value = false;
      consentToIllustrate.value = false;
      checks.value = [false, false, false, false, false];
      focusWordIds.value = [];
      resolved.value = {};
      selected.value = null;
      leftId.value = null;
      hint.value = '';
      feedback.value = '';
      lastAttempt.value = null;
      sentenceIndex.value = 0;
      exerciseIndex.value = 0;
      wordIndex.value = null;
      clearExports();
      clearPictures();
      settings.value = preparation.settings;
      difficulty.value = preparation.difficulty;
      nextLessonSuggestion.value = preparation.suggestion;
      adoptNextSuggestion.value = false;
      chosen.value = 'custom';
      sampleId.value = 'park-morning';
      dialog.value = null;
      move('setup');
      await router.replace({ path: '/course', query: { mode: 'custom' } });
    });
  }
  async function background() {
    if (document.hidden) {
      audio.stop();
      classCode.value = '';
    } else if (session.value && stage.value !== 'recover') {
      try {
        await api.heartbeat();
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '连接失败，请重试。';
        if (cause instanceof api.ApiError && cause.status === 401) {
          clearExports();
          clearPictures();
          session.value = null;
          move('expired');
        }
      }
    }
  }
  const stopAudio = () => audio.stop();
  onMounted(async () => {
    applyEntryQuery();
    try {
      await apply(await api.loadSession(), true);
    } catch (cause) {
      if (!(cause instanceof api.ApiError && cause.status === 401))
        error.value = cause instanceof Error ? cause.message : '无法读取课程。';
    } finally {
      loading.value = false;
      if (
        !session.value &&
        (sampleOnly.value || route.query.sample || route.query.mode === 'custom')
      )
        move('setup');
    }
    document.addEventListener('visibilitychange', background);
    window.addEventListener('pagehide', stopAudio);
    interval = setInterval(async () => {
      if (document.hidden || polling || busy.value || !session.value || stage.value === 'recover')
        return;
      polling = true;
      try {
        if (stage.value === 'waiting') {
          const result = await api.loadSession();
          session.value = result.session;
          if (
            result.session.phase === 'review' &&
            !['running', 'queued'].includes(result.session.job?.status ?? '')
          )
            await openReview();
          else if (
            result.session.job?.status === 'failed' ||
            result.session.job?.status === 'cancelled'
          )
            move('generation-error');
        }
        if (Date.now() % 30_000 < 2500) await api.heartbeat();
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '连接失败，请重试。';
      } finally {
        polling = false;
      }
    }, 2000);
  });
  onUnmounted(() => {
    if (interval) clearInterval(interval);
    document.removeEventListener('visibilitychange', background);
    window.removeEventListener('pagehide', stopAudio);
    audio.stop();
    clearExports();
    clearPictures();
  });
  watch(
    [story, difficulty],
    () => {
      confirmed.value = false;
    },
    { flush: 'sync' },
  );
  watch(dialog, (value) => {
    audio.stop();
    if (value) helpNotice.value = '';
  });
  return {
    instruction,
    resumeInstruction,
    endDialog,
    readInstruction,
    helpNotice,
    proof,
    classCode,
    sampleOnly,
    groupSize,
    downloadPreview,
    stage,
    session,
    review,
    busy,
    error,
    loading,
    playing,
    playback,
    chosen,
    sampleId,
    speechNotice,
    reviewTab,
    storyPrompts,
    selectSample,
    insertPrompt,
    story,
    confirmed,
    difficulty,
    checks,
    focusWordIds,
    focusChanged,
    editIssues,
    saveFocus,
    settings,
    sentenceIndex,
    exerciseIndex,
    wordIndex,
    selected,
    leftId,
    resolved,
    feedback,
    hint,
    lastAttempt,
    dialog,
    bookUrl,
    reportUrl,
    adoptNextSuggestion,
    nextLessonSuggestion,
    prepareNextLesson,
    makeReport,
    lesson,
    sentence,
    word,
    exercise,
    targetId,
    exerciseDone,
    count,
    inputIssue,
    progress,
    isChild,
    move,
    create,
    chooseStory,
    generate,
    illustrate,
    consentToIllustrate,
    illustrationsVisible,
    imageSource,
    reloadPictures: () => act(() => loadPictures(review.value!.lesson)),
    cancelGeneration,
    saveEdits,
    discardEdits: () => act(openReview),
    start,
    visitSentence,
    showWord,
    favoriteWords,
    setFavorite,
    toggleAudio,
    speakText,
    practice,
    answer,
    retry,
    reviewMistake,
    showHint,
    adultHelp,
    rest,
    resume,
    finish,
    nextQuestion,
    unlockAdult,
    makeBook,
    close,
  };
}
