<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { adjacentSentence, REVIEW_TABS, preparationMessage } from './experience';
import { useCourse } from './useCourse';
import MistakeReviewList from './MistakeReviewList.vue';
import AdultProof from '../family/AdultProof.vue';
import AdultRecordingPanel from './AdultRecordingPanel.vue';
import { SAMPLE_CATALOG, sampleById } from './sampleCatalog';
import type { StoryExercise } from '@telltale/contracts';
import {
  AESOP_ART_CREDIT,
  CLASSIC_STORIES,
  isClassicStoryId,
  wordResultLabels,
} from '@telltale/contracts';

const {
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
  inputIssue,
  difficulty,
  checks,
  focusWordIds,
  focusChanged,
  editIssues,
  saveFocus,
  settings,
  sentenceIndex,
  exerciseIndex,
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
  reloadPictures,
  cancelGeneration,
  saveEdits,
  discardEdits,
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
} = useCourse();
const modal = ref<HTMLDialogElement | null>(null);
const editing = ref(false);
const checkLabels = [
  '故事表达了原来的意思',
  '英语、中文和词语释义正确',
  '句子难度适合本课',
  '每道练习的答案准确且唯一',
  '全部内容适合儿童阅读，配图与内容一致',
];
const title = computed(
  () =>
    ({
      home: '让故事陪伴英语学习',
      setup: '先由成人准备',
      choose: '选择本课故事',
      input: '把故事讲给我们',
      waiting:
        session.value?.job?.kind === 'audio'
          ? '正在准备英语朗读'
          : session.value?.job?.kind === 'images'
            ? '正在准备配图'
            : '故事正在准备',
      review: '把关每一句话',
      report: '本课练习报告',
      cover: '今天的故事',
      listen: '听读故事',
      practice: '一起做练习',
      rest: '休息一下',
      summary: '把今天的收获带回家',
      book: '我的故事书',
      recover: '重新打开本课',
      expired: '这一课已结束',
      'generation-error': '故事还没有准备好',
    })[stage.value] ?? 'TellTale English',
);
const replay = computed(() =>
  lesson.value?.sentences.find((s) => s.id === exercise.value?.replaySentenceId),
);
const wordExample = computed(
  () => lesson.value?.sentences.find((s) => s.id === word.value?.sentenceId)?.en,
);
const classicStory = computed(() => {
  const id = (review.value?.lesson ?? lesson.value)?.classicStoryId;
  return id ? CLASSIC_STORIES[id] : null;
});
const preparedSample = computed(() => sampleById(sampleId.value)!);
const selectedClassic = computed(() =>
  isClassicStoryId(sampleId.value) ? CLASSIC_STORIES[sampleId.value] : null,
);
const sourceLabel = computed(() => {
  if (classicStory.value) return '示例故事 · 经典故事 · 伊索寓言';
  if (lesson.value?.source === 'sample') return '示例故事';
  if (lesson.value?.source !== 'custom') return '英语故事课';
  return lesson.value.sentences.some((item) => item.imageUrl)
    ? lesson.value.illustrationSource === 'local'
      ? '我的故事 · AI 生成文字 · 素材配图'
      : '我的故事 · AI 生成文字和配图'
    : '我的故事 · AI 生成文字';
});
// 改用虚构内容前需明确确认替换，避免丢失已编辑的录入或转写稿。
const confirmReplacement = ref(false);
function useFiction() {
  if (story.value.trim() && !confirmReplacement.value) {
    confirmReplacement.value = true;
    return;
  }
  story.value =
    '清晨，小兔带着蓝色的风筝去公园。风筝挂在了树枝上，小鸟帮它把风筝取了下来。它们一起在草地上玩到傍晚。';
  confirmed.value = false;
  confirmReplacement.value = false;
}
watch([story, stage], () => {
  confirmReplacement.value = false;
});
function editStory() {
  document.getElementById('story')?.focus();
}
const illustrationFailure = computed(() => {
  const job = session.value?.job;
  if (job?.kind !== 'images' || job.status !== 'failed') return null;
  if (job.error?.startsWith('SAFETY_')) return preparationMessage(job.error);
  const target = job.failedImage
    ? `第 ${job.failedImage.position} ${job.failedImage.kind === 'sentence' ? '句配图' : '张词卡图'}。`
    : '';
  const message =
    job.error === 'IMAGE_FLAGGED' || job.error === 'ILLUSTRATION_TEXT_FLAGGED'
      ? '安全检查未通过，请编辑相关教学内容后重试。'
      : job.error?.includes('TIMEOUT') || job.error === 'IMAGE_DEADLINE'
        ? '生成超时，请重试。'
        : job.error === 'IMAGE_PROVIDER_NOT_CONFIGURED' || /^OPENAI_(401|403)/.test(job.error ?? '')
          ? '配图服务暂不可用，请稍后再试。'
          : '配图暂未完成，请重试。';
  return target + message;
});
const dialogTitle = computed(
  () =>
    ({
      adult: '进入课程设置',
      help: '我们一步一步来',
      end: '今天先到这里？',
      close: '结束并清理本课',
      next: '准备下一课',
      guide: '如何开始一节故事课',
      privacy: '本课的数据怎样使用',
    })[dialog.value ?? 'guide'],
);
let dialogTrigger: HTMLElement | null = null;
let dialogStage = '';
let wordTrigger: HTMLElement | null = null;
function focusTitle() {
  document.querySelector<HTMLElement>('main [data-title]')?.focus();
}
function onCourseKey(event: KeyboardEvent) {
  trapDialogFocus(event);
  if (dialog.value || document.querySelector('dialog[open]') || stage.value !== 'listen') return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const target = event.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
    return;
  event.preventDefault();
  const next = adjacentSentence(
    sentenceIndex.value,
    lesson.value?.sentences.length ?? 0,
    event.key === 'ArrowLeft' ? -1 : 1,
  );
  if (next !== null) void visitSentence(next);
}
function trapDialogFocus(event: KeyboardEvent) {
  // 内层成人验证框拥有自己的焦点域，不把 Tab 抢回底层对话框。
  if (event.key !== 'Tab' || !modal.value?.open || !modal.value.contains(document.activeElement))
    return;
  const controls = [
    ...modal.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((element) => element.getClientRects().length > 0);
  event.preventDefault();
  const index = controls.findIndex((element) => element === document.activeElement);
  const next = event.shiftKey
    ? index <= 0
      ? controls.length - 1
      : index - 1
    : (index + 1) % controls.length;
  controls[next]?.focus();
}
onMounted(() => document.addEventListener('keydown', onCourseKey));
onUnmounted(() => document.removeEventListener('keydown', onCourseKey));
watch(busy, async (value) => {
  if (
    value ||
    !dialog.value ||
    document.querySelector('dialog[open]:not([aria-labelledby="dialog-title"])')
  )
    return;
  await nextTick();
  if (!modal.value?.contains(document.activeElement))
    modal.value?.querySelector<HTMLElement>('#dialog-title')?.focus();
});
watch(dialog, async (value, previous) => {
  if (value && !previous) {
    dialogTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogStage = stage.value;
  }
  await nextTick();
  if (value) {
    if (!modal.value?.open) modal.value?.showModal();
    modal.value?.querySelector<HTMLElement>('#dialog-title')?.focus();
  } else if (modal.value?.open) {
    modal.value.close();
    if (stage.value === dialogStage && dialogTrigger?.isConnected) dialogTrigger.focus();
    else focusTitle();
  }
});
watch([stage, sentenceIndex, exerciseIndex, editing], async () => {
  await nextTick();
  document.title = `${title.value} · TellTale English`;
  if (!dialog.value) focusTitle();
});
watch(word, async (value) => {
  if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.word-tabs'))
    wordTrigger = document.activeElement;
  await nextTick();
  if (value) document.querySelector<HTMLElement>('.word-detail h2')?.focus();
  else if (wordTrigger?.isConnected) wordTrigger.focus();
});
watch(
  () => review.value?.lesson.revision,
  () => {
    editing.value = false;
  },
);
function selectLeft(id: string) {
  leftId.value = leftId.value === id ? null : id;
  selected.value = null;
  feedback.value = '';
}
function selectOption(id: string) {
  selected.value = selected.value === id ? null : id;
  feedback.value = '';
}
function matchAnswer(item: StoryExercise, id: string) {
  const answers = review.value?.answers[item.id];
  return typeof answers === 'object'
    ? item.right.find((right) => right.id === answers[id])?.text
    : '';
}
</script>

<template>
  <div
    class="course-app"
    :class="{ 'reduce-motion': settings.reduceMotion, 'child-course': isChild }"
  >
    <AdultProof ref="proof" />
    <a class="skip-link" href="#course-main" @click.prevent="focusTitle">跳到当前任务</a>
    <header class="topbar">
      <a
        href="/"
        class="brand"
        @click="session ? ($event.preventDefault(), (dialog = 'close')) : undefined"
        ><span class="brand-mark" aria-hidden="true">t</span> TellTale <span>English</span></a
      >
      <p class="progress-pill" role="status" aria-live="polite" aria-atomic="true">
        {{ isChild ? `${title} · ${progress}` : '一个故事，一次小小的发现' }}
      </p>
      <button v-if="session && isChild" class="button outline compact" @click="dialog = 'adult'">
        成人设置
      </button>
      <nav v-else class="top-links" aria-label="页面">
        <RouterLink to="/guide">使用指南</RouterLink>
        <RouterLink to="/privacy">隐私说明</RouterLink>
        <RouterLink to="/about">关于</RouterLink>
      </nav>
    </header>
    <div v-if="error" id="course-error" class="error-banner" role="alert">
      {{ error }}<button aria-label="关闭错误提示" @click="error = ''">关闭</button>
    </div>
    <main v-if="loading" class="content narrow"><h1>正在打开 TellTale…</h1></main>
    <main
      v-else
      id="course-main"
      class="content"
      :class="{
        narrow: [
          'setup',
          'input',
          'waiting',
          'rest',
          'recover',
          'expired',
          'generation-error',
        ].includes(stage),
      }"
      :aria-busy="busy"
    >
      <!-- 窄屏时底部隐藏长说明，保留随当前任务更新的文字。选故事和练习页已有专门提示。 -->
      <p v-if="isChild && stage !== 'choose' && stage !== 'practice'" class="mobile-instruction">
        {{ instruction }}
      </p>
      <p v-if="helpNotice && !dialog" class="notice" role="status">{{ helpNotice }}</p>
      <section v-if="stage === 'home'" class="paper-card">
        <h1 data-title tabindex="-1">创建英语故事课</h1>
        <p>由成人准备和审核本课内容，再交给孩子学习。</p>
        <button class="button primary" @click="move('setup')">创建课程</button>
      </section>

      <section v-else-if="stage === 'setup'" class="paper-card">
        <p class="eyebrow">{{ selectedClassic ? '成人准备' : '成人准备 · 1 / 2' }}</p>
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p v-if="sampleOnly" class="notice">
          不留档示例课 ·
          只使用已准备好的故事、配图和朗读。结束后会清理本课，请先把作品下载到自己的设备。
        </p>
        <p v-else-if="selectedClassic">《{{ selectedClassic.title }}》 · 选择本课的学习支持。</p>
        <p v-else>选择适合本课的学习支持，然后准备故事。</p>
        <p v-if="session?.kind === 'family'" class="notice">
          家庭课程 · 本课记录仅保存到已选择的儿童档案。<span
            v-if="session.familyPreparation?.reviewWords.length"
            >复习词 {{ session.familyPreparation.reviewWords.join('、') }}</span
          >
        </p>
        <p v-if="nextLessonSuggestion" class="notice">
          已采用的陪伴建议：{{ nextLessonSuggestion }} 本次沿用上课难度
          {{ { L: '轻松', M: '适中', H: '挑战' }[difficulty] }}，可以在故事输入页调整。
        </p>
        <form @submit.prevent="create">
          <fieldset
            v-if="
              session?.kind !== 'family' && session?.phase !== 'prepare' && !(sampleOnly && session)
            "
            class="settings"
          >
            <legend>临时课堂成人验证</legend>
            <label
              >本课六位数字口令
              <input
                v-model="classCode"
                name="class-code"
                type="password"
                autocomplete="off"
                inputmode="numeric"
                required
                pattern="[0-9]{6}"
                maxlength="6"
                aria-describedby="class-code-tip"
              />
            </label>
            <label v-if="!sampleOnly"
              >本课参与人数（选填）<input
                v-model.number="groupSize"
                type="number"
                min="1"
                max="1000"
                step="1"
                inputmode="numeric"
            /></label>
            <p v-if="!sampleOnly" class="small">仅供本课匿名小组摘要使用，请勿输入个人信息。</p>
            <p id="class-code-tip" class="small">
              请成人设置并记好口令。返回成人设置和清理课堂时需要验证，连续输错五次会锁定十分钟。请勿使用生日或其他账户密码。
            </p>
          </fieldset>
          <fieldset class="settings">
            <legend>学习支持</legend>
            <label
              >年级段<select v-model="settings.gradeBand">
                <option value="1-2">一至二年级</option>
                <option value="3-4">三至四年级</option>
                <option value="5-6">五至六年级</option>
              </select></label
            >
            <label class="check"
              ><input v-model="settings.showChinese" type="checkbox" />显示中文解释</label
            ><label class="check"
              ><input v-model="settings.reduceMotion" type="checkbox" />减少页面动效</label
            ><label
              >朗读音量<input
                v-model.number="settings.volume"
                type="range"
                min="0"
                max="1"
                step="0.1"
            /></label>
          </fieldset>
          <details
            v-if="
              sampleOnly ||
              (!selectedClassic &&
                !session?.familyPreparation?.reviewWords.length &&
                chosen !== 'custom')
            "
            class="adult-samples"
          >
            <summary>本课示例 · {{ preparedSample.title }}（可更换）</summary>
            <p v-if="sampleOnly">请选择一本示例，审核后交给孩子。</p>
            <p v-else>孩子只会看到你准备的这一个示例。经典故事也可从首页直接打开。</p>
            <div class="sample-grid" role="group" aria-label="选择本课示例">
              <button
                v-for="item in SAMPLE_CATALOG.filter(
                  (item) => sampleOnly || !isClassicStoryId(item.id),
                )"
                :key="item.id"
                type="button"
                class="sample-card paper-card"
                :class="{ chosen: sampleId === item.id }"
                :aria-pressed="sampleId === item.id"
                @click="selectSample(item.id)"
              >
                <span class="eyebrow">{{ item.theme }} · {{ item.difficultyLabel }}</span>
                <strong>{{ sampleId === item.id ? '✓ 已选择 ' : '' }}{{ item.title }}</strong>
                <span lang="en">{{ item.preview }}</span>
              </button>
            </div>
          </details>
          <p class="notice">
            本课最多保留4小时，连续15分钟无活动后结束。未提交的选择只保留在当前页面；关闭或刷新页面后需要成人重新进入。
          </p>
          <button class="button primary" :disabled="busy">
            {{
              busy ? '正在准备…' : selectedClassic || sampleOnly ? '审核这本故事' : '继续准备故事'
            }}
          </button>
        </form>
      </section>

      <section v-else-if="stage === 'choose'" class="choice-page">
        <p class="eyebrow">和成人一起选故事</p>
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p class="lead">{{ instruction }}</p>
        <p>选故事 → 读故事 → 看词卡 → 做练习 → 看故事书</p>
        <div class="story-choices" role="group" aria-label="本课故事">
          <button
            class="story-choice"
            :class="{ chosen: chosen === 'custom' }"
            :aria-pressed="chosen === 'custom'"
            :disabled="busy"
            @click="chosen = 'custom'"
          >
            <span class="story-symbol" aria-hidden="true">✎</span>
            <strong>我的故事</strong>
            <span>请成人记录我的故事</span>
            <span class="selection-mark">{{
              chosen === 'custom' ? '✓ 已选择' : '选择这个故事'
            }}</span>
          </button>
          <button
            class="story-choice mint"
            :class="{ chosen: chosen === 'sample' }"
            :aria-pressed="chosen === 'sample'"
            :disabled="busy"
            @click="chosen = 'sample'"
          >
            <span class="story-symbol" aria-hidden="true">▤</span>
            <strong>{{ preparedSample.title }}</strong>
            <span>示例故事 · {{ preparedSample.theme }}</span>
            <span class="selection-mark">{{
              chosen === 'sample' ? '✓ 已选择' : '选择这个故事'
            }}</span>
          </button>
        </div>
      </section>

      <section v-else-if="stage === 'input'" class="paper-card">
        <p class="eyebrow">我的故事 · 成人录入</p>
        <div class="prompt-row" aria-label="故事提示">
          <button
            v-for="[name, label] in storyPrompts"
            :key="name"
            type="button"
            class="button outline compact"
            @click="insertPrompt(label)"
          >
            {{ name }}
          </button>
        </div>
        <p class="soft small">提示只帮助组织中文故事，仍需检查全文、难度和发送确认。</p>
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p>今天发生了什么？也可以编一个小故事。建议20–150字。</p>
        <div class="action-row">
          <button type="button" class="button outline compact" :disabled="busy" @click="useFiction">
            {{ confirmReplacement ? '确认替换当前文字' : '改用虚构情节' }}
          </button>
          <button
            v-if="confirmReplacement"
            class="button outline compact"
            type="button"
            @click="confirmReplacement = false"
          >
            保留原文
          </button>
        </div>
        <p v-if="confirmReplacement" role="status">替换后将清除本页原文。确认后仍可修改新故事。</p>
        <AdultRecordingPanel
          :disabled="busy || Boolean(dialog)"
          :voice-enabled="!!(session?.familyPreparation?.voiceInput || session?.classVoice)"
          :classroom="!!session?.requiresAdultCode"
          @transcribed="
            (text) => {
              story = [story.trim(), text].filter(Boolean).join('\n');
              confirmed = false;
            }
          "
        />
        <label for="story">中文故事</label
        ><textarea
          id="story"
          v-model="story"
          rows="6"
          aria-describedby="story-count story-issue"
          :aria-invalid="Boolean(inputIssue)"
          placeholder="例如：今天我和妈妈去了公园，看见一只小狗在追球。我捡起球，轻轻地扔给它。"
        />
        <p id="story-count" class="character-count" :class="{ invalid: count > 300 }">
          {{ count }} / 300 字
        </p>
        <p id="story-issue" role="status">{{ inputIssue?.message }}</p>
        <fieldset>
          <legend>句子难度</legend>
          <div class="difficulty-options">
            <label
              v-for="level in ['L', 'M', 'H'] as const"
              :key="level"
              :class="{ chosen: difficulty === level }"
              ><input
                v-model="difficulty"
                type="radio"
                :value="level"
                name="difficulty"
              /><strong>{{ { L: '短句起步', M: '简单表达', H: '丰富表达' }[level] }}</strong
              ><small>每句最多 {{ { L: 8, M: 12, H: 16 }[level] }} 词</small></label
            >
          </div>
        </fieldset>
        <div class="notice">
          <strong>发送前请检查全文</strong>
          <p class="story-preview" lang="zh-CN">
            {{ story.trim().normalize('NFC') || '请先输入故事。' }}
          </p>
          <button type="button" class="button outline compact" @click="editStory">返回修改</button>
          <p>
            本课难度 {{ difficulty
            }}<template v-if="session?.settings.gradeBand">
              · {{ session.settings.gradeBand }} 年级</template
            ><template v-if="session?.familyPreparation?.englishStart">
              ·
              {{
                { new: '英语初学', words: '认识单词', sentences: '会读短句' }[
                  session.familyPreparation.englishStart
                ]
              }}</template
            >
          </p>
          <p v-if="session?.familyPreparation?.reviewWords.length">
            本课复习词和对应词义也会发送。已选
            {{ session.familyPreparation.reviewWords.join('、') }}。
          </p>
          <p>
            确认后，DeepSeek
            会使用以上文字和教学设置生成故事、词卡与练习，并检查输入和课程文字是否适合儿童。请先删除真实姓名、学校、详细住址和联系方式。
          </p>
          <label class="check"
            ><input v-model="confirmed" type="checkbox" />我已检查全文，并同意发送给 DeepSeek</label
          >
        </div>
        <div class="action-row">
          <button class="button outline" :disabled="busy" @click="move('setup')">
            返回课程设置</button
          ><button
            class="button primary"
            :disabled="busy || !confirmed || Boolean(inputIssue)"
            @click="generate"
          >
            生成我的故事
          </button>
        </div>
      </section>

      <section v-else-if="stage === 'waiting'" class="paper-card center">
        <span class="waiting-orbit" aria-hidden="true">✦</span>
        <p class="eyebrow">我的故事</p>
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p role="status" aria-live="polite" aria-atomic="true">
          {{ session?.job?.stage || '正在准备故事。' }}
        </p>
        <template v-if="session?.job?.imageProgress">
          <progress
            class="image-progress"
            aria-label="配图检查进度"
            :value="session.job.imageProgress.checked"
            :max="session.job.imageProgress.total"
          />
          <p class="soft" aria-live="polite">
            已检查 {{ session.job.imageProgress.checked }} /
            {{ session.job.imageProgress.total }} 张配图
          </p>
        </template>
        <template v-else-if="session?.job?.audioProgress">
          <progress
            class="image-progress"
            aria-label="朗读准备进度"
            :value="session.job.audioProgress.checked"
            :max="session.job.audioProgress.total"
          />
          <p role="status">
            已准备 {{ session.job.audioProgress.checked }} /
            {{ session.job.audioProgress.total }} 段 AI 朗读。最多等待两分钟。
          </p>
        </template>
        <p v-else class="soft">生成完成后，请成人检查每句话和每道练习。</p>
        <button class="button outline" :disabled="busy" @click="cancelGeneration">取消生成</button>
      </section>
      <section v-else-if="stage === 'generation-error'" class="paper-card">
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p>这次生成未完成，你的输入仍保留在当前页面。</p>
        <p role="alert">{{ preparationMessage(session?.job?.error) }}</p>
        <div class="action-row">
          <button
            v-if="!session?.familyPreparation?.reviewWords.length"
            class="button outline"
            @click="move('choose')"
          >
            选择其他故事</button
          ><button class="button primary" @click="move('input')">检查故事并重试</button>
        </div>
      </section>

      <section v-else-if="stage === 'review' && review" class="review-page">
        <div class="review-heading">
          <div>
            <p class="eyebrow">成人审核</p>
            <h1 data-title tabindex="-1">{{ title }}</h1>
            <p>请核对英中句子、配图、词卡和练习答案，确认后再开课。</p>
          </div>
          <button
            v-if="review.raw && !editing"
            class="button outline"
            @click="
              editing = true;
              checks.fill(false);
            "
          >
            编辑内容
          </button>
        </div>
        <template v-if="editing && review.raw">
          <div class="paper-card edit-form">
            <label>中文标题<input v-model="review.raw.title" /></label
            ><label>英文标题<input v-model="review.raw.titleEn" /></label>
            <fieldset v-for="(line, index) in review.raw.sentences" :key="index">
              <legend>第 {{ index + 1 }} 句</legend>
              <label>英文<input v-model="line.en" /></label
              ><label>中文<input v-model="line.zh" /></label>
            </fieldset>
            <fieldset v-for="(item, index) in review.raw.words" :key="index">
              <legend>词卡 {{ index + 1 }}</legend>
              <label>英文词语<input v-model="item.word" /></label
              ><label>语境中文<input v-model="item.meaning" /></label
              ><label
                >故事例句<select v-model.number="item.sentenceIndex">
                  <option v-for="(line, i) in review.raw.sentences" :key="i" :value="i">
                    {{ i + 1 }}. {{ line.en }}
                  </option>
                </select></label
              >
            </fieldset>
            <fieldset>
              <legend>看中文选英文</legend>
              <label
                >目标词语<select v-model.number="review.raw.choice.wordIndex">
                  <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                    {{ item.word }}
                  </option>
                </select></label
              >
              <label>提示<input v-model="review.raw.choice.hint" /></label>
              <label>题目<input v-model="review.raw.choice.prompt" /></label
              ><label v-for="(_, i) in review.raw.choice.options" :key="i"
                >选项 {{ i + 1 }}<input v-model="review.raw.choice.options[i]" /></label
              ><label
                >正确选项<select v-model.number="review.raw.choice.correct">
                  <option v-for="(option, i) in review.raw.choice.options" :key="i" :value="i">
                    {{ option }}
                  </option>
                </select></label
              >
            </fieldset>
            <fieldset>
              <legend>词语配对</legend>
              <label v-for="(_, index) in review.raw.match.wordIndices" :key="index"
                >配对词语 {{ index + 1
                }}<select v-model.number="review.raw.match.wordIndices[index]">
                  <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                    {{ item.word }} · {{ item.meaning }}
                  </option>
                </select></label
              >
              <label>提示<input v-model="review.raw.match.hint" /></label>
            </fieldset>
            <fieldset>
              <legend>词库填空</legend>
              <label
                >原始例句<select v-model.number="review.raw.cloze.sentenceIndex">
                  <option v-for="(line, i) in review.raw.sentences" :key="i" :value="i">
                    {{ line.en }}
                  </option>
                </select></label
              >
              <label
                >目标词语<select v-model.number="review.raw.cloze.wordIndex">
                  <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                    {{ item.word }}
                  </option>
                </select></label
              >
              <label>提示<input v-model="review.raw.cloze.hint" /></label>
              <label>句子（空格使用 ____）<input v-model="review.raw.cloze.sentence" /></label
              ><label v-for="(_, i) in review.raw.cloze.options" :key="i"
                >选项 {{ i + 1 }}<input v-model="review.raw.cloze.options[i]" /></label
              ><label
                >正确选项<select v-model.number="review.raw.cloze.correct">
                  <option v-for="(option, i) in review.raw.cloze.options" :key="i" :value="i">
                    {{ option }}
                  </option>
                </select></label
              >
            </fieldset>
            <p>修改词语或句子时，请同时更新相关例句、练习和正确答案。保存后需要重新审核。</p>
            <ul v-if="editIssues.length" role="alert" class="notice">
              <li v-for="issue in editIssues" :key="issue">{{ issue }}</li>
            </ul>
            <button
              class="button primary"
              :disabled="busy || editIssues.length > 0"
              @click="saveEdits"
            >
              保存并重新检查
            </button>
            <button class="button outline" :disabled="busy" @click="discardEdits">放弃修改</button>
          </div>
        </template>
        <template v-else>
          <ul v-if="editIssues.length" role="alert" class="notice">
            <li v-for="issue in editIssues" :key="issue">{{ issue }}</li>
          </ul>
          <p v-else class="soft small">当前内容已通过结构检查。儿童只会看到审核后的句子和词卡。</p>
          <div class="review-tabs" role="tablist" aria-label="审核内容">
            <button
              v-for="[id, label] in REVIEW_TABS"
              :id="`review-tab-${id}`"
              :key="id"
              type="button"
              role="tab"
              :aria-selected="reviewTab === id"
              :aria-controls="`review-panel-${id}`"
              @click="reviewTab = id"
            >
              {{ label }}
            </button>
          </div>
          <div
            v-show="reviewTab === 'story'"
            id="review-panel-story"
            class="review-story paper-card"
            role="tabpanel"
            aria-labelledby="review-tab-story"
          >
            <h2>{{ review.lesson.title }}</h2>
            <p lang="en">{{ review.lesson.titleEn }}</p>
            <p v-if="classicStory" class="soft small story-credit">
              <a :href="classicStory.sourceUrl" target="_blank" rel="noopener noreferrer"
                >查看原文</a
              >
              <a :href="classicStory.artworkUrl" target="_blank" rel="noopener noreferrer"
                >插图 {{ AESOP_ART_CREDIT }}</a
              >
            </p>
            <article
              v-for="(line, index) in review.lesson.sentences"
              :key="line.id"
              class="review-sentence"
              :class="{ 'with-image': imageSource(line.imageUrl) }"
            >
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              <div>
                <p lang="en">{{ line.en }}</p>
                <p class="soft">{{ line.zh }}</p>
              </div>
              <img
                v-if="imageSource(line.imageUrl)"
                :src="imageSource(line.imageUrl)"
                :alt="line.imageAlt ?? ''"
                :class="{ 'classic-artwork': classicStory }"
              />
            </article>
          </div>
          <div
            v-show="reviewTab === 'words'"
            id="review-panel-words"
            class="paper-card"
            role="tabpanel"
            aria-labelledby="review-tab-words"
          >
            <h2>5个故事词语</h2>
            <p v-if="!review.lesson.words.length">这一课还没有词卡。</p>
            <div class="review-words">
              <article v-for="item in review.lesson.words" :key="item.id">
                <img
                  v-if="imageSource(item.imageUrl)"
                  :src="imageSource(item.imageUrl)"
                  :alt="item.meaning"
                />
                <h3 lang="en">{{ item.word }}</h3>
                <p>{{ item.meaning }}</p>
              </article>
            </div>
          </div>
          <div
            v-show="reviewTab === 'exercises'"
            id="review-panel-exercises"
            class="paper-card"
            role="tabpanel"
            aria-labelledby="review-tab-exercises"
          >
            <h2>3道练习</h2>
            <p v-if="!review.lesson.exercises.length">这一课还没有练习。</p>
            <article v-for="item in review.lesson.exercises" :key="item.id" class="review-exercise">
              <h3>{{ item.prompt }}</h3>
              <p v-if="item.sentence" lang="en">{{ item.sentence }}</p>
              <template v-if="item.type === 'match'">
                <p v-for="left in item.left" :key="left.id">
                  {{ left.text }} → {{ matchAnswer(item, left.id) }}
                </p>
              </template>
              <template v-else>
                <p>选项：{{ item.options.map((option) => option.text).join(' / ') }}</p>
                <p>
                  答案：<strong>{{
                    item.options.find((option) => option.id === review!.answers[item.id])?.text
                  }}</strong>
                </p>
              </template>
            </article>
          </div>
          <fieldset
            v-show="reviewTab === 'focus'"
            id="review-panel-focus"
            class="paper-card focus-picker"
            role="tabpanel"
            aria-labelledby="review-tab-focus"
          >
            <legend>选择本课重点词（2–3个）</legend>
            <p v-if="!review.raw">本课重点词已经编排在练习中。</p>
            <template v-else>
              <p>练习会覆盖所选词语，故事原文保持不变。更新练习后请重新检查答案。</p>
              <label v-for="item in review.lesson.words" :key="item.id" class="check">
                <input
                  v-model="focusWordIds"
                  type="checkbox"
                  :value="item.id"
                  :disabled="busy || (!focusWordIds.includes(item.id) && focusWordIds.length >= 3)"
                />
                <span lang="en">{{ item.word }}</span> · {{ item.meaning }}
              </label>
              <p role="status">
                已选择{{ focusWordIds.length }}个重点词{{
                  focusChanged ? '，需要更新练习并重新审核。' : '。'
                }}
              </p>
              <button
                class="button outline"
                :disabled="
                  busy || !focusChanged || focusWordIds.length < 2 || focusWordIds.length > 3
                "
                @click="saveFocus"
              >
                更新三类练习
              </button>
            </template>
          </fieldset>
          <section v-if="review.illustrations !== 'disabled'" class="approval paper-card">
            <h2>本课配图</h2>
            <template v-if="review.illustrations === 'required'">
              <p v-if="review.illustrationSource === 'local'">
                插图仅从本地素材库组合。若修改了内容，DeepSeek
                会重新检查原故事和新的教学文字。请逐张核对图片是否符合原意。
              </p>
              <p v-else>
                请先删去真实姓名、学校、住址和联系方式。当前英语句子、词卡及教学文字将发给
                OpenAI，用于配图和安全检查。
              </p>
              <p v-if="illustrationFailure" role="alert">
                {{ illustrationFailure }}
              </p>
              <label class="check">
                <input
                  v-model="consentToIllustrate"
                  type="checkbox"
                />我已确认不含可识别的个人信息，{{
                  review.illustrationSource === 'local'
                    ? '同意必要时由 DeepSeek 重新检查文字，并使用本地插图'
                    : '同意发送给 OpenAI 配图和审核'
                }}
              </label>
              <button
                class="button outline"
                :disabled="busy || !consentToIllustrate || focusChanged"
                @click="illustrate"
              >
                {{
                  illustrationFailure
                    ? '重试配图'
                    : review.illustrationSource === 'local'
                      ? '使用素材库配图'
                      : '生成并检查配图'
                }}
              </button>
            </template>
            <p v-else-if="review.illustrations === 'unavailable'">
              配图服务暂不可用，当前内容尚不能交给孩子。
            </p>
            <p v-else-if="illustrationsVisible">
              {{
                review.illustrationSource === 'local'
                  ? '本地素材配图已就绪，请逐一核对故事和词卡。'
                  : 'AI 生成配图已通过安全检查，请在故事和词卡中逐一查看。'
              }}
            </p>
            <button v-else class="button outline" :disabled="busy" @click="reloadPictures">
              重新加载配图
            </button>
          </section>
          <section class="approval paper-card">
            <h2>我已逐项检查</h2>
            <p v-if="review.lesson.source === 'sample'" class="notice">
              这是预先审核的示例故事，已配有 AI 朗读。无需发送故事或等待合成。
            </p>
            <p v-else-if="review.narration === 'required'" class="notice">
              确认后仅将本版本的英文句子和词卡发送给 Cloudflare Workers AI（Aura），生成 AI
              朗读。请先删除姓名、住址等个人信息。
            </p>
            <p
              v-if="session?.job?.kind === 'audio' && session.job.status === 'failed'"
              role="alert"
            >
              朗读未完成，已保留
              {{ session.job.audioProgress?.checked ?? 0 }}
              段。{{
                review.narration === 'required'
                  ? '可以重试其余部分，或者修改故事后重新审核。'
                  : '本次请由成人带读，重新确认后继续。'
              }}
            </p>
            <p v-else-if="review.narration === 'ready'" role="status">
              本版英语句子和五张词卡的 AI 朗读已准备好。
            </p>
            <label v-for="(label, index) in checkLabels" :key="label" class="check"
              ><input v-model="checks[index]" type="checkbox" />{{ label }}</label
            >
            <div class="action-row">
              <button
                class="button outline"
                :disabled="busy"
                @click="move(sampleOnly ? 'setup' : 'input')"
              >
                {{ sampleOnly ? '换一本示例' : '重新准备故事' }}</button
              ><button
                class="button primary"
                :disabled="
                  busy ||
                  focusChanged ||
                  !checks.every(Boolean) ||
                  !illustrationsVisible ||
                  !['ready', 'disabled'].includes(review.illustrations)
                "
                @click="start"
              >
                {{
                  review.narration === 'required' ? '批准内容并准备 AI 朗读' : '确认内容，交给孩子'
                }}
              </button>
            </div>
          </section>
        </template>
      </section>

      <section v-else-if="stage === 'cover' && lesson" class="learning-stage">
        <div class="story-art">
          <img
            v-if="imageSource(lesson.sentences[0]?.imageUrl)"
            :src="imageSource(lesson.sentences[0]?.imageUrl)"
            :alt="lesson.sentences[0]?.imageAlt ?? ''"
            :class="{ 'classic-artwork': classicStory }"
          />
          <div v-else class="text-art" aria-hidden="true">
            <span aria-hidden="true">Aa</span>
            <p>每一句，都是你的故事</p>
          </div>
        </div>
        <div class="story-copy">
          <p class="eyebrow">{{ sourceLabel }}</p>
          <h1 data-title tabindex="-1" lang="en">{{ lesson.titleEn }}</h1>
          <h2>{{ lesson.title }}</h2>
          <p>{{ lesson.sentences.length }} 句 · 5 张词卡 · 3 道练习</p>
          <p class="soft">
            {{
              lesson.source === 'sample'
                ? '想听的时候，按一下播放。'
                : '可以自己读，也可以请成人陪你读。'
            }}
          </p>
        </div>
      </section>

      <section v-else-if="stage === 'listen' && sentence" class="learning-stage">
        <div class="story-art">
          <img
            v-if="imageSource(sentence.imageUrl)"
            :src="imageSource(sentence.imageUrl)"
            :alt="sentence.imageAlt ?? ''"
            :class="{ 'classic-artwork': classicStory }"
          />
          <div v-else class="text-art" aria-hidden="true">
            <span class="sentence-number">{{ String(sentenceIndex + 1).padStart(2, '0') }}</span>
            <p>{{ lesson?.title }}</p>
          </div>
        </div>
        <div class="story-copy">
          <p class="eyebrow">{{ sourceLabel }}</p>
          <div
            class="lesson-progress"
            role="progressbar"
            :aria-valuenow="sentenceIndex + 1"
            aria-valuemin="1"
            :aria-valuemax="lesson?.sentences.length ?? 1"
            :aria-valuetext="progress"
          >
            <span
              :style="{
                width: `${((sentenceIndex + 1) / (lesson?.sentences.length || 1)) * 100}%`,
              }"
            ></span>
          </div>
          <!-- 页头进度已经播报当前位置，这里只显示文字，避免读屏重复。 -->
          <p>{{ progress }}</p>
          <div class="sentence-nav" role="navigation" aria-label="句子列表">
            <button
              v-for="(item, index) in lesson?.sentences"
              :key="item.id"
              type="button"
              :aria-current="index === sentenceIndex ? 'true' : undefined"
              :aria-label="`第 ${index + 1} 句`"
              :disabled="busy"
              @click="visitSentence(index)"
            >
              {{ index + 1 }}
            </button>
          </div>
          <h1 data-title tabindex="-1" class="english-sentence" lang="en">{{ sentence.en }}</h1>
          <p v-if="settings.showChinese" class="translation">{{ sentence.zh }}</p>
          <button
            v-if="sentence.audioUrl"
            class="button play-button"
            :disabled="busy"
            @click="toggleAudio(sentence.audioUrl)"
          >
            {{ playback === 'audio' ? '■ 停止播放' : '▶ 播放这句话' }}
          </button>
          <p v-if="sentence.audioUrl" class="small">本课声音由 AI 生成</p>
          <button
            v-else
            type="button"
            class="button outline"
            @click="playback === 'speech' ? toggleAudio(null) : speakText(sentence.en)"
          >
            {{ playback === 'speech' ? '停止朗读' : '朗读这句话' }}
          </button>
          <p v-if="speechNotice" role="status">{{ speechNotice }}</p>
          <div class="word-tabs" role="group" aria-label="故事词卡">
            <button
              v-for="(item, index) in lesson?.words"
              :key="item.id"
              lang="en"
              :aria-pressed="word?.id === item.id"
              :class="{ chosen: word?.id === item.id }"
              @click="showWord(word?.id === item.id ? null : index)"
            >
              {{ item.word }}
            </button>
          </div>
          <section v-if="word" class="word-detail" :aria-label="`词卡 ${word.word}`">
            <img
              v-if="imageSource(word.imageUrl)"
              :src="imageSource(word.imageUrl)"
              :alt="word.meaning"
            />
            <div>
              <h2 lang="en" tabindex="-1">{{ word.word }}</h2>
              <p>{{ word.meaning }}</p>
              <p lang="en" class="word-example">{{ wordExample }}</p>
              <button
                type="button"
                class="button outline compact"
                :aria-pressed="favoriteWords.some((item) => item.id === word!.id)"
                :disabled="busy"
                @click="setFavorite(word.id, !favoriteWords.some((item) => item.id === word!.id))"
              >
                收藏词卡
              </button>
              <button
                type="button"
                class="button outline compact"
                @click="word.audioUrl ? toggleAudio(word.audioUrl) : speakText(word.word)"
              >
                {{ word.audioUrl && playback === 'audio' ? '停止播放' : '朗读这个词' }}
              </button>
              <p v-if="word.audioUrl" class="small">本课声音由 AI 生成</p>
            </div>
            <button class="word-close" aria-label="关闭词卡" @click="showWord(null)">×</button>
          </section>
          <p v-else class="soft small">点击一个词语，看看它在故事里的意思。</p>
          <details>
            <summary>本课收藏（{{ favoriteWords.length }}）</summary>
            <p v-if="!favoriteWords.length">打开一张词卡，选择“收藏词卡”即可加入这里。</p>
            <ul v-else>
              <li v-for="item in favoriteWords" :key="item.id">
                <button
                  class="button outline compact"
                  @click="showWord(lesson!.words.findIndex((entry) => entry.id === item.id))"
                >
                  {{ item.word }} · {{ item.meaning }}
                </button>
              </li>
            </ul>
          </details>
        </div>
      </section>

      <section v-else-if="stage === 'practice' && exercise" class="practice-stage">
        <p class="eyebrow">{{ sourceLabel }} · 练习 {{ exerciseIndex + 1 }}</p>
        <h1 data-title tabindex="-1">{{ exercise.prompt }}</h1>
        <p v-if="exercise.sentence" class="cloze-sentence" lang="en">{{ exercise.sentence }}</p>
        <p class="soft">
          {{ instruction }}
        </p>
        <div v-if="exercise.type === 'match'" class="match-board">
          <div>
            <button
              v-for="item in exercise.left"
              :key="item.id"
              class="answer-card"
              :class="{ chosen: leftId === item.id, solved: resolved[item.id] }"
              :disabled="busy || Boolean(resolved[item.id])"
              :aria-pressed="leftId === item.id"
              @click="selectLeft(item.id)"
            >
              <span lang="en">{{ item.text }}</span
              ><small>{{
                resolved[item.id]
                  ? resolved[item.id] === 'correct'
                    ? '✓ 已完成'
                    : '已跳过'
                  : leftId === item.id
                    ? '✓ 已选择'
                    : ''
              }}</small>
            </button>
          </div>
          <div>
            <button
              v-for="item in exercise.right"
              :key="item.id"
              class="answer-card mint"
              :class="{ chosen: selected === item.id }"
              :disabled="busy || !leftId"
              :aria-pressed="selected === item.id"
              @click="selectOption(item.id)"
            >
              {{ item.text }}<small v-if="selected === item.id">✓ 已选择</small>
            </button>
          </div>
        </div>
        <div v-else class="answer-options">
          <button
            v-for="option in exercise.options"
            :key="option.id"
            class="answer-card"
            :class="{ chosen: selected === option.id }"
            :aria-pressed="selected === option.id"
            :disabled="busy || exerciseDone"
            @click="selectOption(option.id)"
          >
            <span lang="en">{{ option.text }}</span
            ><small v-if="selected === option.id">✓ 已选择</small>
          </button>
        </div>
        <div role="status" aria-live="polite" aria-atomic="true">
          <p v-if="hint" class="notice">提示：{{ hint }}</p>
        </div>
        <div role="status" aria-live="polite" aria-atomic="true">
          <div v-if="feedback" class="feedback">
            <p>{{ feedback }}</p>
            <button
              v-if="lastAttempt?.result === 'incorrect'"
              class="button outline"
              @click="retry"
            >
              再试一次
            </button>
          </div>
        </div>
        <MistakeReviewList
          :exercises="lesson!.exercises"
          :mistakes="session?.mistakes ?? []"
          interactive
          :busy="busy"
          @answer="reviewMistake"
        />
        <div class="practice-tools">
          <button
            v-if="replay?.audioUrl"
            class="button outline"
            @click="toggleAudio(replay.audioUrl, true)"
          >
            {{ playing ? '停止播放' : '再听一句' }}</button
          ><button class="button outline" :disabled="busy" @click="showHint">看看提示</button
          ><button
            class="button text-button"
            :disabled="busy || exerciseDone || !targetId"
            @click="answer(true)"
          >
            先跳过这一项
          </button>
        </div>
      </section>

      <section v-else-if="stage === 'rest'" class="paper-card center rest-card">
        <span class="rest-symbol" aria-hidden="true">☘</span>
        <p class="eyebrow">跟着自己的节奏</p>
        <h1 data-title tabindex="-1">休息一下，没关系。</h1>
        <p>可以喝口水、伸伸懒腰。<br />准备好了，就回到刚才的地方。</p>
        <p class="soft small">保持这个页面打开，刚才的选择会留在这里。</p>
        <p>回来后可以这样做。{{ resumeInstruction }}</p>
      </section>

      <section v-else-if="stage === 'summary' && session?.summary" class="summary-page">
        <p class="eyebrow">{{ sourceLabel }}</p>
        <h1 data-title tabindex="-1">
          {{
            session.summary.reason === 'early' ? '今天先到这里，也很好。' : '你完成了今天的故事。'
          }}
        </h1>
        <p class="lead">每一次阅读和尝试，都值得留下。</p>
        <details>
          <summary>本课收藏（{{ favoriteWords.length }}）</summary>
          <p v-if="!favoriteWords.length">本课没有收藏词卡。</p>
          <ul v-else>
            <li v-for="item in favoriteWords" :key="item.id">
              {{ item.word }} · {{ item.meaning }}
            </li>
          </ul>
        </details>
        <MistakeReviewList :exercises="lesson!.exercises" :mistakes="session.mistakes ?? []" />
        <div class="summary-grid">
          <article>
            <strong>{{ session.summary.sentences }}</strong
            ><span>句故事已阅读</span>
          </article>
          <article>
            <strong>{{ session.summary.words }}</strong
            ><span>张词卡已查看</span>
          </article>
          <article>
            <strong>{{ session.summary.completed }}</strong
            ><span>项练习已完成</span>
          </article>
          <article>
            <strong>{{ session.summary.skipped }}</strong
            ><span>项练习先放一放</span>
          </article>
        </div>
        <section v-if="session.requiresAdultCode" class="paper-card" aria-label="小组课堂回顾">
          <template v-if="session.groupSummary">
            <h2>本课匿名小组摘要</h2>
            <p>
              {{
                session.groupSummary.participants
                  ? '成人登记 ' + session.groupSummary.participants + ' 人参与'
                  : '未登记参与人数'
              }}
              · {{ session.summary.reason === 'early' ? '提前结束' : '完成本课' }}。已阅读
              {{ session.summary.sentences }} 句，查看 {{ session.summary.words }} 张词卡，完成
              {{ session.summary.completed }} 项练习，跳过 {{ session.summary.skipped }} 项。
            </p>
            <p>
              全组作答正确 {{ session.groupSummary.correct }} 次，未答对
              {{ session.groupSummary.incorrect }} 次。使用提示
              {{ session.groupSummary.hints }} 次，成人陪伴
              {{ session.groupSummary.adultHelp }} 次，重听
              {{ session.groupSummary.replays }} 次，休息 {{ session.groupSummary.rests }} 次。
            </p>
            <p class="small">本课不记录个人表现。关闭后请清理共享设备的下载目录。</p>
          </template>
          <button v-else class="button outline" :disabled="busy" @click="unlockAdult">
            成人查看匿名小组摘要
          </button>
        </section>
        <section class="word-report" aria-label="逐词练习报告">
          <article
            v-for="result in session.summary.wordResults"
            :key="result.wordId"
            class="paper-card"
          >
            <p class="eyebrow">{{ result.isFocus ? '本课重点词' : '故事词语' }}</p>
            <h2>
              <span lang="en">{{ result.word }}</span> · {{ result.meaning }}
            </h2>
            <p class="word-status">{{ wordResultLabels[result.status] }}</p>
            <p>
              {{ result.sentenceViewed ? '已阅读原句' : '未记录原句阅读' }} ·
              {{ result.cardViewed ? '已查看词卡' : '未查看词卡' }}
            </p>
            <details v-if="result.attempts.length">
              <summary>查看{{ result.attempts.length }}次实际提交</summary>
              <ol>
                <li v-for="(attempt, index) in result.attempts" :key="attempt.id">
                  {{ index === 0 ? '首次提交' : `第${index + 1}次提交` }}：{{
                    { correct: '完成', incorrect: '需要再试', skipped: '跳过' }[attempt.result]
                  }}
                  ·
                  {{
                    {
                      independent: '独立尝试',
                      supported: '使用了支持',
                      retry: '再次尝试',
                      skipped: '未作答',
                    }[attempt.evidence]
                  }}
                  <span v-if="attempt.support?.length">
                    ·
                    {{
                      attempt.support
                        .map(
                          (kind) =>
                            ({ hint: '提示', adultHelp: '成人协助', replay: '正常重听' })[kind],
                        )
                        .join('、')
                    }}</span
                  >
                </li>
              </ol>
            </details>
            <p v-else>本课没有提交这个词语的练习。</p>
          </article>
        </section>
        <p class="soft small">
          结果仅描述本课匿名练习。每次提交均保留原始条件，不代表个人长期掌握程度。
        </p>
        <section v-if="!sampleOnly" class="paper-card">
          <h2>下一课可以这样准备</h2>
          <p>{{ session.summary.suggestion }}</p>
          <label class="check">
            <input v-model="adoptNextSuggestion" type="checkbox" :disabled="busy" />
            成人采用这条建议
          </label>
          <p class="soft small">
            下一课继承本课难度、中文显示、音量和动效设置。开始前请先保存作品。
          </p>
          <button
            class="button outline"
            :disabled="busy || !adoptNextSuggestion"
            @click="dialog = 'next'"
          >
            按此设置准备下一课
          </button>
        </section>
        <button class="button outline" :disabled="busy" @click="makeReport">
          生成本课报告 PNG
        </button>
        <div class="summary-bottom">
          <article class="paper-card">
            <p class="eyebrow">给陪伴者的一句话</p>
            <h2>下次也这样慢慢来</h2>
            <p>{{ session.summary.suggestion }}</p>
            <details>
              <summary>查看本课练习记录</summary>
              <p v-for="attempt in session.summary.attempts" :key="attempt.id" class="small">
                练习
                {{
                  (lesson?.exercises.findIndex((item) => item.id === attempt.exerciseId) ?? 0) + 1
                }}
                ·
                {{ { correct: '完成', incorrect: '继续尝试', skipped: '跳过' }[attempt.result] }} ·
                {{
                  {
                    independent: '独立尝试',
                    supported: '使用了支持',
                    retry: '再次尝试',
                    skipped: '本次未作答',
                  }[attempt.evidence]
                }}
              </p>
              <p v-if="!session.summary.attempts.length">本课还没有提交练习。</p>
            </details>
          </article>
          <article class="paper-card book-callout">
            <span aria-hidden="true">▤</span>
            <h2>把故事带回家</h2>
            <p>
              {{
                lesson?.source === 'custom'
                  ? '保存一张包含本课英中句子的故事长图。'
                  : '保存一张包含故事配图与英中句子的绘本。'
              }}
            </p>
            <p>在下方按「生成故事书」即可预览。</p>
          </article>
        </div>
        <div class="action-row">
          <p class="soft small">
            {{
              session?.kind === 'family'
                ? '本课练习记录已保存到家庭档案。返回成人模式需要个人登录码。'
                : '本课记录只在当前课堂保留，请在结束前保存作品。'
            }}
          </p>
          <!-- 结课后的配图读取仍可能未结束，等待操作完成再确认清理，避免对话框被旧操作覆盖。 -->
          <button class="button outline" :disabled="busy" @click="dialog = 'close'">
            结束并清理本课
          </button>
        </div>
      </section>

      <section v-else-if="stage === 'report' && reportUrl" class="book-page">
        <p class="eyebrow">成人保存 · 本课匿名练习</p>
        <h1 data-title tabindex="-1">本课练习报告</h1>
        <img
          :src="reportUrl"
          class="book-preview"
          alt="包含本课重点词及真实逐词结果的练习报告预览"
        />
        <div class="action-row">
          <button class="button outline" :disabled="busy" @click="downloadPreview('report')">
            成人下载练习报告 PNG
          </button>
        </div>
        <p class="soft small">
          报告宽1080像素，仅在当前页面生成；下载文件由成人保管。全部尝试记录可在本课结果页查看。
        </p>
      </section>
      <section v-else-if="stage === 'book' && bookUrl" class="book-page">
        <p class="eyebrow">我的故事书</p>
        <h1 data-title tabindex="-1">{{ lesson?.title }}</h1>
        <img :src="bookUrl" class="book-preview" :alt="`${lesson?.title}的完整故事书预览`" />
        <div class="action-row">
          <button class="button outline" :disabled="busy" @click="downloadPreview('book')">
            成人下载故事书 PNG
          </button>
        </div>
        <p class="soft small">作品宽1080像素。下载的文件由你保管，课堂结束不会删除设备上的文件。</p>
      </section>
      <section v-else-if="stage === 'recover'" class="paper-card">
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p>页面已重新打开，未提交的选择已结束。可以查看已提交的结果并重新准备。</p>
        <button class="button primary" @click="dialog = 'adult'">查看本课结果</button>
      </section>
      <section v-else-if="stage === 'expired'" class="paper-card">
        <h1 data-title tabindex="-1">{{ title }}</h1>
        <p>课程有效期已结束。可以由成人重新准备一节课。</p>
        <button class="button primary" @click="move('setup')">准备新课</button>
      </section>
      <section v-else class="paper-card">
        <h1 data-title tabindex="-1">这一页还没有内容</h1>
        <p>当前步骤还没有可显示的课程内容。请返回课程设置。</p>
        <div class="action-row">
          <button class="button outline" type="button" @click="move('setup')">返回准备</button>
          <RouterLink class="button primary" to="/">回到首页</RouterLink>
        </div>
      </section>
    </main>

    <footer v-if="isChild" class="learning-footer">
      <div class="support-actions">
        <button class="button outline" :disabled="busy" @click="dialog = 'help'">我需要帮助</button>
        <button v-if="stage !== 'rest'" class="button outline" :disabled="busy" @click="rest">
          休息一下
        </button>
        <button v-else class="button outline" :disabled="busy" @click="dialog = endDialog">
          结束本课
        </button>
      </div>
      <p class="footer-hint">{{ instruction }}</p>
      <div class="advance-actions">
        <button
          v-if="stage === 'choose'"
          class="button primary"
          :disabled="busy || !chosen"
          @click="chooseStory"
        >
          {{ busy ? '正在准备…' : error && chosen === 'sample' ? '重试加载示例' : '开始' }}
        </button>
        <button
          v-else-if="stage === 'rest'"
          class="button primary"
          :disabled="busy"
          @click="resume"
        >
          我准备好了，继续
        </button>
        <button
          v-else-if="stage === 'summary'"
          class="button primary"
          :disabled="busy"
          @click="makeBook"
        >
          生成故事书
        </button>
        <button
          v-else-if="stage === 'book' || stage === 'report'"
          class="button primary"
          :disabled="busy"
          @click="move('summary')"
        >
          回到本课结果
        </button>
        <template v-else-if="stage === 'cover'"
          ><button class="button primary" :disabled="busy" @click="visitSentence(0)">
            开始读故事 →
          </button></template
        ><template v-else-if="stage === 'listen'"
          ><button
            class="button outline"
            :disabled="busy || sentenceIndex === 0"
            @click="visitSentence(sentenceIndex - 1)"
          >
            上一句</button
          ><button
            class="button primary"
            :disabled="busy"
            @click="
              sentenceIndex < (lesson?.sentences.length ?? 0) - 1
                ? visitSentence(sentenceIndex + 1)
                : practice()
            "
          >
            {{ sentenceIndex < (lesson?.sentences.length ?? 0) - 1 ? '下一句 →' : '去做练习 →' }}
          </button></template
        ><template v-else
          ><button
            v-if="exerciseDone"
            class="button primary"
            :disabled="busy"
            @click="nextQuestion"
          >
            {{ exerciseIndex < 2 ? '下一题 →' : '完成本课 →' }}</button
          ><button
            v-else
            class="button primary"
            :disabled="busy || !selected || !targetId"
            @click="answer(false)"
          >
            {{ busy ? '正在确认…' : '确认选择' }}
          </button></template
        >
      </div>
    </footer>

    <dialog
      ref="modal"
      class="app-dialog"
      aria-labelledby="dialog-title"
      @cancel.prevent="dialog = null"
      @close="dialog = null"
    >
      <h2 id="dialog-title" tabindex="-1">{{ dialogTitle }}</h2>
      <button class="dialog-close" aria-label="关闭对话框" @click="dialog = null">×</button>
      <template v-if="dialog === 'adult'">
        <p>
          {{
            session?.phase === 'prepare'
              ? '请成人陪同调整本课设置。'
              : '学习中的课程会在进入设置后结束，已提交的练习仍可查看。'
          }}
        </p>
        <form @submit.prevent="unlockAdult">
          <p v-if="error" id="adult-error" role="alert" class="invalid">{{ error }}</p>
          <button class="button primary" :disabled="busy">确认进入</button>
        </form></template
      >
      <template v-else-if="dialog === 'help'">
        <p>{{ instruction }}</p>
        <p v-if="helpNotice" role="status">{{ helpNotice }}</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <p class="small">步骤由 AI 朗读</p>
        <button class="button outline" type="button" @click="readInstruction">
          {{ playback === 'instruction' ? '停止朗读' : '重听步骤' }}
        </button>
        <button
          v-if="stage === 'practice' && !exerciseDone"
          class="button outline"
          :disabled="busy"
          @click="showHint"
        >
          查看本题提示
        </button>
        <button class="button outline" :disabled="busy" @click="adultHelp">请成人陪我看一看</button>
        <button v-if="stage !== 'rest'" class="button outline" :disabled="busy" @click="rest">
          休息一下
        </button>
        <button class="button outline" :disabled="busy" @click="dialog = endDialog">
          结束本课
        </button>
        <button class="button primary" @click="dialog = null">我知道了</button>
      </template>
      <template v-else-if="dialog === 'end'">
        <p>本课已经提交的练习会出现在结果页。还没有选择的题目不会算作答错。</p>
        <button class="button outline" @click="dialog = null">继续学习</button
        ><button class="button primary" :disabled="busy" @click="finish('early')">
          结束并看看收获
        </button></template
      >
      <template v-else-if="dialog === 'next'">
        <p v-if="session?.kind === 'family'">
          请成人确认采用本课建议。已保存的学习记录和审核版本会保留，返回原档案后可以调整下一课设置。
        </p>
        <p v-else>
          请成人确认。当前课堂的故事、配图、收藏和练习记录将清理，已下载的作品由设备保管。
        </p>
        <p>下一课将继承本课难度和显示设置，并显示已采用的陪伴建议。</p>
        <button class="button outline" :disabled="busy" @click="dialog = null">留在本课</button>
        <button class="button primary" :disabled="busy" @click="prepareNextLesson">
          清理本课并准备下一课
        </button>
      </template>
      <template v-else-if="dialog === 'close'">
        <p>
          {{
            session?.kind === 'family'
              ? '将关闭本课，已保存的家庭学习记录仍可由成人验证查看。'
              : '本课故事、练习和记录将关闭访问并从在线课堂清理。请先下载需要保留的作品。共享设备上的下载文件请自行移走或删除。'
          }}
        </p>
        <button class="button outline" @click="dialog = null">留在本课</button
        ><button class="button primary" :disabled="busy" @click="close">
          确认结束本课
        </button></template
      >
      <template v-else-if="dialog === 'guide'">
        <ol>
          <li>成人创建课程并准备故事。</li>
          <li>输入中文故事，确认发送范围后生成。</li>
          <li>成人检查全部文字、词卡和练习，再交给孩子。</li>
          <li>逐句阅读，查看词卡，完成三类练习。随时可以求助、休息或结束。</li>
          <li>保存故事书和逐词练习报告，并结束、清理课堂。</li>
        </ol>
        <p>成人确认后生成配图。刷新页面后，未提交的选择无法恢复。</p>
        <button class="button primary" @click="dialog = null">知道了</button></template
      >
      <template v-else-if="dialog === 'privacy'">
        <p>临时课堂免注册。家庭课程使用昵称，请勿输入姓名、学校、生日或诊断信息。</p>
        <p>
          自编故事仅在成人确认后发送给
          DeepSeek，生成英语句子、词卡和练习，并检查输入和教学文字。可由成人整理自愿讲述的生活经历，也可看图或虚构。发送前删除姓名、学校、地址、联系方式及可识别的细节。模型输出需要成人逐项审核。
        </p>
        <p>
          经成人确认后，Cloudflare Workers AI
          处理用于转写的成人录音和需要朗读的英文内容。本地配图不向外部图片服务发送教学文字。请勿录入儿童声音。
        </p>
        <p>
          临时课堂在 OpenGust 最多保留 4 小时，连续 15
          分钟无活动后失效。成人关闭课堂时清理临时数据。
        </p>
        <p>
          家庭课程仅在授权后保存跨课记录。成人可在家庭档案页撤回授权、导出或删除资料。下载的故事书由设备使用者保管。
        </p>
        <button class="button primary" @click="dialog = null">我已了解</button></template
      >
    </dialog>
  </div>
</template>
