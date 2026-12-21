<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  AESOP_ART_CREDIT,
  CLASSIC_STORIES,
  isClassicStoryId,
  type StoryExercise,
} from '@telltale/contracts';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiField,
  UiIcon,
  UiSegmented,
  UiStepper,
  UiTabs,
} from '../ui';
import AdultRecordingPanel from './AdultRecordingPanel.vue';
import { preparationMessage, REVIEW_TABS } from './experience';
import { SAMPLE_CATALOG, sampleById } from './sampleCatalog';
import type { CourseContext } from './types';

const props = defineProps<{
  course: CourseContext;
  title: string;
}>();

const {
  stage,
  session,
  review,
  busy,
  sampleOnly,
  classCode,
  groupSize,
  chosen,
  sampleId,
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
  count,
  move,
  create,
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
  nextLessonSuggestion,
} = props.course;

const editing = ref(false);
const confirmReplacement = ref(false);

const checkLabels = [
  '故事表达了原来的意思',
  '英语、中文和词语释义正确',
  '句子难度适合本课',
  '每道练习的答案准确且唯一',
  '全部内容适合儿童阅读，配图与内容一致',
];

const prepSteps = computed(() => [
  {
    id: 'setup',
    title: '课程设置',
    done: ['input', 'waiting', 'generation-error', 'review'].includes(stage.value),
  },
  { id: 'input', title: '故事录入', done: stage.value === 'review' },
  { id: 'review', title: '成人审核', done: false },
]);

const currentPrepStep = computed(() => {
  if (stage.value === 'setup') return 'setup';
  if (['input', 'waiting', 'generation-error'].includes(stage.value)) return 'input';
  return 'review';
});

const reviewTabItems = REVIEW_TABS.map(([id, label]) => ({ id, label }));

const preparedSample = computed(() => sampleById(sampleId.value)!);
const selectedClassic = computed(() =>
  isClassicStoryId(sampleId.value) ? CLASSIC_STORIES[sampleId.value] : null,
);
const classicStory = computed(() => {
  const id = review.value?.lesson.classicStoryId;
  return id ? CLASSIC_STORIES[id] : null;
});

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

function editStory() {
  document.getElementById('story')?.focus();
}

function matchAnswer(item: StoryExercise, id: string) {
  const answers = review.value?.answers[item.id];
  return typeof answers === 'object'
    ? item.right.find((right) => right.id === answers[id])?.text
    : '';
}

watch([story, stage], () => {
  confirmReplacement.value = false;
});
watch(
  () => review.value?.lesson.revision,
  () => {
    editing.value = false;
  },
);
</script>

<template>
  <div class="mx-auto w-full max-w-4xl space-y-5">
    <UiStepper
      v-if="['setup', 'input', 'waiting', 'generation-error', 'review'].includes(stage)"
      :steps="prepSteps"
      :current="currentPrepStep"
      aria-label="备课流程"
    />

    <!-- Home -->
    <UiCard v-if="stage === 'home'" variant="accented" padding="lg" class="space-y-4 text-center">
      <img src="/telli.svg" width="96" height="96" alt="" class="mx-auto" />
      <h1 data-title tabindex="-1" class="font-serif text-3xl font-bold text-ink">
        创建英语故事课
      </h1>
      <p class="mx-auto max-w-md text-sm text-ink-muted">
        由成人准备和审核本课内容，再交给孩子进入纯净的绘本阅读与练习舞台。
      </p>
      <div class="flex flex-wrap justify-center gap-3 pt-2">
        <UiButton variant="primary" size="lg" @click="move('setup')">创建课程</UiButton>
        <UiButton variant="secondary" size="lg" to="/teach">进入机构工作台</UiButton>
      </div>
    </UiCard>

    <!-- Setup -->
    <UiCard v-else-if="stage === 'setup'" variant="accented" padding="lg" class="space-y-5">
      <div class="space-y-1.5">
        <UiBadge tone="warm" dot>{{ selectedClassic ? '成人准备' : '成人准备 · 1 / 2' }}</UiBadge>
        <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ props.title }}
        </h1>
        <p v-if="selectedClassic" class="text-sm text-ink-muted">
          《{{ selectedClassic.title }}》 · 选择本课的学习支持。
        </p>
        <p v-else class="text-sm text-ink-muted">选择适合本课的学习支持，然后准备故事。</p>
      </div>

      <UiAlert v-if="sampleOnly" tone="info">
        不留档示例课 ·
        只使用已准备好的故事、配图和朗读。结束后会清理本课，请先把作品下载到自己的设备。
      </UiAlert>
      <UiAlert v-if="session?.kind === 'family'" tone="success">
        家庭课程 · 本课记录仅保存到已选择的儿童档案。
        <span v-if="session.familyPreparation?.reviewWords.length">
          复习词 {{ session.familyPreparation.reviewWords.join('、') }}
        </span>
      </UiAlert>
      <UiAlert v-if="nextLessonSuggestion" tone="info">
        已采用的陪伴建议：{{ nextLessonSuggestion }} 本次沿用上课难度
        {{ { L: '轻松', M: '适中', H: '挑战' }[difficulty] }}，可以在故事输入页调整。
      </UiAlert>

      <form class="space-y-5" @submit.prevent="create">
        <fieldset
          v-if="
            session?.kind !== 'family' && session?.phase !== 'prepare' && !(sampleOnly && session)
          "
          class="space-y-4 rounded-2xl border border-border bg-paper p-4 sm:p-5"
        >
          <legend class="px-1 text-sm font-bold text-ink">临时课堂成人验证</legend>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <UiField
              label="本课六位数字口令"
              for-id="class-code"
              hint="返回成人设置和清理课堂时需要验证，请勿使用生日或其他密码。"
              required
            >
              <input
                id="class-code"
                v-model="classCode"
                name="class-code"
                type="password"
                autocomplete="off"
                inputmode="numeric"
                required
                pattern="[0-9]{6}"
                maxlength="6"
                placeholder="六位数字"
                class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink tracking-widest"
              />
            </UiField>
            <UiField
              v-if="!sampleOnly"
              label="本课参与人数（选填）"
              for-id="group-size"
              hint="仅供本课匿名小组摘要使用，请勿输入个人信息。"
            >
              <input
                id="group-size"
                v-model.number="groupSize"
                type="number"
                min="1"
                max="1000"
                step="1"
                inputmode="numeric"
                class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
              />
            </UiField>
          </div>
        </fieldset>

        <fieldset class="space-y-4 rounded-2xl border border-border bg-paper p-4 sm:p-5">
          <legend class="px-1 text-sm font-bold text-ink">学习支持</legend>
          <div class="space-y-2">
            <span class="block text-sm font-semibold text-ink">年级段</span>
            <UiSegmented
              :model-value="settings.gradeBand ?? '1-2'"
              :options="[
                { value: '1-2', label: '一至二年级' },
                { value: '3-4', label: '三至四年级' },
                { value: '5-6', label: '五至六年级' },
              ]"
              aria-label="年级段"
              full-width
              @update:model-value="(v) => (settings.gradeBand = v as '1-2' | '3-4' | '5-6')"
            />
          </div>
          <div class="flex flex-wrap gap-5">
            <label
              class="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-ink"
            >
              <input v-model="settings.showChinese" type="checkbox" class="h-4 w-4 accent-forest" />
              <span>显示中文解释</span>
            </label>
            <label
              class="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-ink"
            >
              <input
                v-model="settings.reduceMotion"
                type="checkbox"
                class="h-4 w-4 accent-forest"
              />
              <span>减少页面动效</span>
            </label>
          </div>
          <UiField label="朗读音量" for-id="volume-range">
            <div class="flex items-center gap-3">
              <input
                id="volume-range"
                v-model.number="settings.volume"
                type="range"
                min="0"
                max="1"
                step="0.1"
                class="flex-1 accent-forest"
              />
              <span class="w-10 text-right text-xs font-semibold text-ink-muted tabular-nums">
                {{ Math.round(settings.volume * 100) }}%
              </span>
            </div>
          </UiField>
        </fieldset>

        <details
          v-if="
            sampleOnly ||
            (!selectedClassic &&
              !session?.familyPreparation?.reviewWords.length &&
              chosen !== 'custom')
          "
          class="rounded-2xl border border-border bg-surface p-4"
        >
          <summary class="cursor-pointer text-sm font-bold text-ink">
            本课示例 · {{ preparedSample.title }}（可更换）
          </summary>
          <p class="mt-2 text-xs text-ink-muted">
            {{
              sampleOnly
                ? '请选择一本示例，审核后交给孩子。'
                : '孩子只会看到你准备的这一个示例。经典故事也可从体验绘本馆打开。'
            }}
          </p>
          <div
            class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
            role="group"
            aria-label="选择本课示例"
          >
            <button
              v-for="item in SAMPLE_CATALOG.filter(
                (entry) => sampleOnly || !isClassicStoryId(entry.id),
              )"
              :key="item.id"
              type="button"
              :aria-pressed="sampleId === item.id"
              :class="[
                'flex flex-col gap-1 rounded-xl border-2 p-3.5 text-left transition-colors cursor-pointer',
                sampleId === item.id
                  ? 'border-forest bg-mint/60'
                  : 'border-border bg-paper hover:border-border-strong',
              ]"
              @click="selectSample(item.id)"
            >
              <span class="text-xs font-semibold text-ink-muted">
                {{ item.theme }} · {{ item.difficultyLabel }}
              </span>
              <strong class="text-sm font-bold text-ink">
                {{ sampleId === item.id ? '✓ ' : '' }}{{ item.title }}
              </strong>
              <span lang="en" class="text-xs text-ink-muted">{{ item.preview }}</span>
            </button>
          </div>
        </details>

        <UiAlert tone="info" :live="false">
          本课最多保留 4 小时，连续 15
          分钟无活动后结束。未提交的选择只保留在当前页面；关闭或刷新页面后需要成人重新进入。
        </UiAlert>

        <UiButton type="submit" variant="primary" size="lg" :loading="busy">
          {{ busy ? '正在准备…' : selectedClassic || sampleOnly ? '审核这本故事' : '继续准备故事' }}
        </UiButton>
      </form>
    </UiCard>

    <!-- Input -->
    <UiCard v-else-if="stage === 'input'" variant="accented" padding="lg" class="space-y-5">
      <div class="space-y-1.5">
        <UiBadge tone="warm" dot>我的故事 · 成人录入</UiBadge>
        <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ props.title }}
        </h1>
        <p class="text-sm text-ink-muted">今天发生了什么？也可以编一个小故事。建议 20–150 字。</p>
      </div>

      <div class="flex flex-wrap items-center gap-2" aria-label="故事提示">
        <UiButton
          v-for="[name, label] in storyPrompts"
          :key="name"
          variant="secondary"
          size="sm"
          @click="insertPrompt(label)"
        >
          {{ name }}
        </UiButton>
        <UiButton variant="warm" size="sm" :disabled="busy" @click="useFiction">
          {{ confirmReplacement ? '确认替换当前文字' : '改用虚构情节' }}
        </UiButton>
        <UiButton
          v-if="confirmReplacement"
          variant="ghost"
          size="sm"
          @click="confirmReplacement = false"
        >
          保留原文
        </UiButton>
      </div>
      <UiAlert v-if="confirmReplacement" tone="warning">
        替换后将清除本页原文。确认后仍可修改新故事。
      </UiAlert>

      <AdultRecordingPanel
        :disabled="busy || Boolean(props.course.dialog.value)"
        :voice-enabled="!!(session?.familyPreparation?.voiceInput || session?.classVoice)"
        :classroom="!!session?.requiresAdultCode"
        @transcribed="
          (text) => {
            story = [story.trim(), text].filter(Boolean).join('\n');
            confirmed = false;
          }
        "
      />

      <UiField
        label="中文故事"
        for-id="story"
        :error="inputIssue?.message"
        :hint="`${count} / 300 字`"
      >
        <textarea
          id="story"
          v-model="story"
          rows="5"
          aria-describedby="story-count"
          :aria-invalid="Boolean(inputIssue)"
          placeholder="例如：今天我和妈妈去了公园，看见一只小狗在追球。我捡起球，轻轻地扔给它。"
          class="w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink"
        />
        <span id="story-count" class="sr-only">{{ count }} / 300 字</span>
      </UiField>

      <div class="space-y-2">
        <span class="block text-sm font-semibold text-ink">句子难度</span>
        <UiSegmented
          :model-value="difficulty"
          :options="[
            { value: 'L', label: '短句起步', hint: '每句最多 8 词' },
            { value: 'M', label: '简单表达', hint: '每句最多 12 词' },
            { value: 'H', label: '丰富表达', hint: '每句最多 16 词' },
          ]"
          aria-label="句子难度"
          full-width
          @update:model-value="(v) => (difficulty = v as 'L' | 'M' | 'H')"
        />
      </div>

      <UiCard variant="subtle" padding="sm" class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <strong class="text-sm font-bold text-ink">发送前请检查全文</strong>
          <UiButton variant="ghost" size="sm" @click="editStory">返回修改</UiButton>
        </div>
        <p
          class="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
          lang="zh-CN"
        >
          {{ story.trim().normalize('NFC') || '请先输入故事。' }}
        </p>
        <p class="text-xs leading-relaxed text-ink-muted">
          本课难度 {{ difficulty }}
          <template v-if="session?.settings.gradeBand">
            · {{ session.settings.gradeBand }} 年级
          </template>
          <template v-if="session?.familyPreparation?.reviewWords.length">
            · 复习词 {{ session.familyPreparation.reviewWords.join('、') }}
          </template>
          。确认后 DeepSeek
          将生成并检查故事、词卡与练习。请先删除真实姓名、学校、详细住址和联系方式。
        </p>
        <label
          class="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink"
        >
          <input v-model="confirmed" type="checkbox" class="h-4 w-4 accent-forest" />
          <span>我已检查全文，并同意发送给 DeepSeek</span>
        </label>
      </UiCard>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <UiButton variant="secondary" :disabled="busy" @click="move('setup')">
          返回课程设置
        </UiButton>
        <UiButton
          variant="primary"
          size="lg"
          :loading="busy"
          :disabled="!confirmed || Boolean(inputIssue)"
          @click="generate"
        >
          生成我的故事
        </UiButton>
      </div>
    </UiCard>

    <!-- Waiting -->
    <UiCard
      v-else-if="stage === 'waiting'"
      variant="default"
      padding="lg"
      class="space-y-4 text-center"
    >
      <div
        class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint text-forest"
      >
        <UiIcon name="sparkles" :size="26" />
      </div>
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        {{ props.title }}
      </h1>
      <p role="status" aria-live="polite" class="text-sm text-ink-muted">
        {{ session?.job?.stage || '正在准备故事。' }}
      </p>
      <template v-if="session?.job?.imageProgress">
        <progress
          class="mx-auto h-2.5 w-full max-w-sm accent-forest"
          aria-label="配图检查进度"
          :value="session.job.imageProgress.checked"
          :max="session.job.imageProgress.total"
        />
        <p class="text-xs text-ink-muted">
          已检查 {{ session.job.imageProgress.checked }} /
          {{ session.job.imageProgress.total }} 张配图
        </p>
      </template>
      <template v-else-if="session?.job?.audioProgress">
        <progress
          class="mx-auto h-2.5 w-full max-w-sm accent-forest"
          aria-label="朗读准备进度"
          :value="session.job.audioProgress.checked"
          :max="session.job.audioProgress.total"
        />
        <p class="text-xs text-ink-muted">
          已准备 {{ session.job.audioProgress.checked }} / {{ session.job.audioProgress.total }} 段
          AI 朗读。最多等待两分钟。
        </p>
      </template>
      <div class="pt-2">
        <UiButton variant="secondary" :disabled="busy" @click="cancelGeneration">取消生成</UiButton>
      </div>
    </UiCard>

    <!-- Generation error -->
    <UiCard
      v-else-if="stage === 'generation-error'"
      variant="default"
      padding="lg"
      class="space-y-4"
    >
      <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink">
        {{ props.title }}
      </h1>
      <p class="text-sm text-ink-muted">这次生成未完成，你的输入仍保留在当前页面。</p>
      <UiAlert tone="danger">{{ preparationMessage(session?.job?.error) }}</UiAlert>
      <div class="flex flex-wrap gap-3">
        <UiButton
          v-if="!session?.familyPreparation?.reviewWords.length"
          variant="secondary"
          @click="move('choose')"
        >
          选择其他故事
        </UiButton>
        <UiButton variant="primary" @click="move('input')">检查故事并重试</UiButton>
      </div>
    </UiCard>

    <!-- Review -->
    <section v-else-if="stage === 'review' && review" class="space-y-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <UiBadge tone="warm" dot>成人审核</UiBadge>
          <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
            {{ props.title }}
          </h1>
          <p class="text-sm text-ink-muted">请核对英中句子、配图、词卡和练习答案，确认后再开课。</p>
        </div>
        <UiButton
          v-if="review.raw && !editing"
          variant="secondary"
          @click="
            editing = true;
            checks.fill(false);
          "
        >
          编辑内容
        </UiButton>
      </div>

      <!-- Inline Edit Mode -->
      <UiCard v-if="editing && review.raw" variant="default" padding="lg" class="space-y-5">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UiField label="中文标题">
            <input
              v-model="review.raw.title"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="英文标题">
            <input
              v-model="review.raw.titleEn"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
        </div>

        <fieldset
          v-for="(line, index) in review.raw.sentences"
          :key="'s' + index"
          class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-paper p-4 sm:grid-cols-2"
        >
          <legend class="px-1 text-xs font-bold text-ink-muted">第 {{ index + 1 }} 句</legend>
          <UiField label="英文">
            <input
              v-model="line.en"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="中文">
            <input
              v-model="line.zh"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
        </fieldset>

        <fieldset
          v-for="(item, index) in review.raw.words"
          :key="'w' + index"
          class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-paper p-4 sm:grid-cols-3"
        >
          <legend class="px-1 text-xs font-bold text-ink-muted">词卡 {{ index + 1 }}</legend>
          <UiField label="英文词语">
            <input
              v-model="item.word"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="语境中文">
            <input
              v-model="item.meaning"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="故事例句">
            <select
              v-model.number="item.sentenceIndex"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(line, i) in review.raw.sentences" :key="i" :value="i">
                {{ i + 1 }}. {{ line.en }}
              </option>
            </select>
          </UiField>
        </fieldset>

        <fieldset
          class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-paper p-4 sm:grid-cols-2"
        >
          <legend class="px-1 text-xs font-bold text-ink-muted">看中文选英文</legend>
          <UiField label="目标词语">
            <select
              v-model.number="review.raw.choice.wordIndex"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                {{ item.word }}
              </option>
            </select>
          </UiField>
          <UiField label="提示">
            <input
              v-model="review.raw.choice.hint"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="题目" class="sm:col-span-2">
            <input
              v-model="review.raw.choice.prompt"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField
            v-for="(_, i) in review.raw.choice.options"
            :key="'co' + i"
            :label="`选项 ${i + 1}`"
          >
            <input
              v-model="review.raw.choice.options[i]"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="正确选项">
            <select
              v-model.number="review.raw.choice.correct"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(option, i) in review.raw.choice.options" :key="i" :value="i">
                {{ option }}
              </option>
            </select>
          </UiField>
        </fieldset>

        <fieldset
          class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-paper p-4 sm:grid-cols-2"
        >
          <legend class="px-1 text-xs font-bold text-ink-muted">词语配对</legend>
          <UiField
            v-for="(_, index) in review.raw.match.wordIndices"
            :key="'mw' + index"
            :label="`配对词语 ${index + 1}`"
          >
            <select
              v-model.number="review.raw.match.wordIndices[index]"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                {{ item.word }} · {{ item.meaning }}
              </option>
            </select>
          </UiField>
          <UiField label="提示">
            <input
              v-model="review.raw.match.hint"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
        </fieldset>

        <fieldset
          class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-paper p-4 sm:grid-cols-2"
        >
          <legend class="px-1 text-xs font-bold text-ink-muted">词库填空</legend>
          <UiField label="原始例句">
            <select
              v-model.number="review.raw.cloze.sentenceIndex"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(line, i) in review.raw.sentences" :key="i" :value="i">
                {{ line.en }}
              </option>
            </select>
          </UiField>
          <UiField label="目标词语">
            <select
              v-model.number="review.raw.cloze.wordIndex"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(item, i) in review.raw.words" :key="i" :value="i">
                {{ item.word }}
              </option>
            </select>
          </UiField>
          <UiField label="提示">
            <input
              v-model="review.raw.cloze.hint"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="句子（空格使用 ____）">
            <input
              v-model="review.raw.cloze.sentence"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField
            v-for="(_, i) in review.raw.cloze.options"
            :key="'cl' + i"
            :label="`选项 ${i + 1}`"
          >
            <input
              v-model="review.raw.cloze.options[i]"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="正确选项">
            <select
              v-model.number="review.raw.cloze.correct"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option v-for="(option, i) in review.raw.cloze.options" :key="i" :value="i">
                {{ option }}
              </option>
            </select>
          </UiField>
        </fieldset>

        <UiAlert v-if="editIssues.length" tone="danger">
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="issue in editIssues" :key="issue">{{ issue }}</li>
          </ul>
        </UiAlert>

        <div class="flex flex-wrap gap-3">
          <UiButton variant="primary" :disabled="busy || editIssues.length > 0" @click="saveEdits">
            保存并重新检查
          </UiButton>
          <UiButton variant="secondary" :disabled="busy" @click="discardEdits">放弃修改</UiButton>
        </div>
      </UiCard>

      <!-- Tabbed Review Mode -->
      <template v-else>
        <UiAlert v-if="editIssues.length" tone="danger">
          <ul class="list-disc pl-4 space-y-1">
            <li v-for="issue in editIssues" :key="issue">{{ issue }}</li>
          </ul>
        </UiAlert>

        <UiTabs
          :model-value="reviewTab"
          :items="reviewTabItems"
          aria-label="审核内容"
          @update:model-value="(id) => (reviewTab = id as typeof reviewTab)"
        />

        <UiCard v-show="reviewTab === 'story'" variant="default" padding="lg" class="space-y-4">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 class="font-serif text-xl font-bold text-ink">{{ review.lesson.title }}</h2>
              <p lang="en" class="font-display text-sm font-bold text-forest">
                {{ review.lesson.titleEn }}
              </p>
            </div>
            <p v-if="classicStory" class="flex gap-3 text-xs font-semibold text-forest">
              <a
                :href="classicStory.sourceUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="underline"
              >
                查看原文
              </a>
              <a
                :href="classicStory.artworkUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="underline"
              >
                插图 {{ AESOP_ART_CREDIT }}
              </a>
            </p>
          </div>
          <article
            v-for="(line, index) in review.lesson.sentences"
            :key="line.id"
            class="grid grid-cols-1 items-center gap-4 rounded-2xl border border-border bg-paper p-4 sm:grid-cols-12"
          >
            <div class="sm:col-span-8 flex items-start gap-3">
              <span class="font-serif text-lg font-bold text-terracotta-deep tabular-nums">
                {{ String(index + 1).padStart(2, '0') }}
              </span>
              <div>
                <p lang="en" class="font-display text-lg font-bold text-ink">{{ line.en }}</p>
                <p class="text-sm text-ink-muted">{{ line.zh }}</p>
              </div>
            </div>
            <img
              v-if="imageSource(line.imageUrl)"
              :src="imageSource(line.imageUrl)"
              :alt="line.imageAlt ?? ''"
              class="max-h-28 w-full rounded-xl object-contain sm:col-span-4"
            />
          </article>
        </UiCard>

        <UiCard v-show="reviewTab === 'words'" variant="default" padding="lg" class="space-y-4">
          <h2 class="font-serif text-xl font-bold text-ink">5 个故事词语</h2>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <article
              v-for="item in review.lesson.words"
              :key="item.id"
              class="flex flex-col items-center gap-2 rounded-2xl border border-border bg-paper p-3 text-center"
            >
              <img
                v-if="imageSource(item.imageUrl)"
                :src="imageSource(item.imageUrl)"
                :alt="item.meaning"
                class="h-14 w-14 object-contain"
              />
              <h3 lang="en" class="font-display text-base font-bold text-ink">{{ item.word }}</h3>
              <p class="text-xs text-ink-muted">{{ item.meaning }}</p>
            </article>
          </div>
        </UiCard>

        <UiCard v-show="reviewTab === 'exercises'" variant="default" padding="lg" class="space-y-4">
          <h2 class="font-serif text-xl font-bold text-ink">3 道练习</h2>
          <article
            v-for="item in review.lesson.exercises"
            :key="item.id"
            class="space-y-1.5 rounded-2xl border border-border bg-paper p-4 text-sm"
          >
            <h3 class="font-bold text-ink">{{ item.prompt }}</h3>
            <p v-if="item.sentence" lang="en" class="font-display font-bold text-forest">
              {{ item.sentence }}
            </p>
            <template v-if="item.type === 'match'">
              <p v-for="left in item.left" :key="left.id" class="text-ink-muted">
                {{ left.text }} → {{ matchAnswer(item, left.id) }}
              </p>
            </template>
            <template v-else>
              <p class="text-ink-muted">
                选项：{{ item.options.map((option) => option.text).join(' / ') }}
              </p>
              <p>
                答案：<strong class="text-forest">{{
                  item.options.find((option) => option.id === review!.answers[item.id])?.text
                }}</strong>
              </p>
            </template>
          </article>
        </UiCard>

        <UiCard v-show="reviewTab === 'focus'" variant="default" padding="lg" class="space-y-3">
          <h2 class="font-serif text-xl font-bold text-ink">选择本课重点词（2–3 个）</h2>
          <p v-if="!review.raw" class="text-sm text-ink-muted">本课重点词已经编排在练习中。</p>
          <template v-else>
            <p class="text-sm text-ink-muted">
              练习会覆盖所选词语，故事原文保持不变。更新练习后请重新检查答案。
            </p>
            <div class="flex flex-wrap gap-2.5">
              <label
                v-for="item in review.lesson.words"
                :key="item.id"
                :class="[
                  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold',
                  focusWordIds.includes(item.id)
                    ? 'border-forest bg-mint text-ink'
                    : 'border-border bg-paper text-ink-muted',
                ]"
              >
                <input
                  v-model="focusWordIds"
                  type="checkbox"
                  :value="item.id"
                  :disabled="busy || (!focusWordIds.includes(item.id) && focusWordIds.length >= 3)"
                  class="h-4 w-4 accent-forest"
                />
                <span lang="en">{{ item.word }}</span> · {{ item.meaning }}
              </label>
            </div>
            <UiButton
              variant="secondary"
              :disabled="
                busy || !focusChanged || focusWordIds.length < 2 || focusWordIds.length > 3
              "
              @click="saveFocus"
            >
              更新三类练习
            </UiButton>
          </template>
        </UiCard>

        <!-- Illustrations confirmation -->
        <UiCard
          v-if="review.illustrations !== 'disabled'"
          variant="default"
          padding="md"
          class="space-y-3"
        >
          <h2 class="text-base font-bold text-ink">本课配图</h2>
          <template v-if="review.illustrations === 'required'">
            <p class="text-xs leading-relaxed text-ink-muted">
              {{
                review.illustrationSource === 'local'
                  ? '插图仅从本地素材库组合。若修改了内容，DeepSeek 会重新检查原故事和新的教学文字。'
                  : '请先删去真实姓名、学校、住址和联系方式。当前英语句子、词卡及教学文字将发给 OpenAI，用于配图和安全检查。'
              }}
            </p>
            <UiAlert v-if="illustrationFailure" tone="danger">{{ illustrationFailure }}</UiAlert>
            <label class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
              <input v-model="consentToIllustrate" type="checkbox" class="h-4 w-4 accent-forest" />
              <span>
                我已确认不含可识别的个人信息，{{
                  review.illustrationSource === 'local'
                    ? '同意必要时由 DeepSeek 重新检查文字，并使用本地插图'
                    : '同意发送给 OpenAI 配图和审核'
                }}
              </span>
            </label>
            <UiButton
              variant="secondary"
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
            </UiButton>
          </template>
          <p v-else-if="review.illustrations === 'unavailable'" class="text-sm text-danger">
            配图服务暂不可用，当前内容尚不能交给孩子。
          </p>
          <p v-else-if="illustrationsVisible" class="text-sm text-forest">
            {{
              review.illustrationSource === 'local'
                ? '本地素材配图已就绪，请逐一核对故事和词卡。'
                : 'AI 生成配图已通过安全检查，请在故事和词卡中逐一查看。'
            }}
          </p>
          <UiButton v-else variant="secondary" :disabled="busy" @click="reloadPictures">
            重新加载配图
          </UiButton>
        </UiCard>

        <!-- Final 5-item checklist -->
        <UiCard variant="accented" padding="lg" class="space-y-4">
          <h2 class="text-base font-bold text-ink">我已逐项检查</h2>
          <UiAlert v-if="review.lesson.source === 'sample'" tone="success" :live="false">
            这是预先审核的示例故事，已配有 AI 朗读。无需发送故事或等待合成。
          </UiAlert>
          <UiAlert v-else-if="review.narration === 'required'" tone="info" :live="false">
            确认后仅将本版本的英文句子和词卡发送给 Cloudflare Workers AI（Aura），生成 AI 朗读。
          </UiAlert>
          <UiAlert
            v-if="session?.job?.kind === 'audio' && session.job.status === 'failed'"
            tone="danger"
          >
            朗读未完成，已保留 {{ session.job.audioProgress?.checked ?? 0 }} 段。
          </UiAlert>
          <UiAlert v-else-if="review.narration === 'ready'" tone="success">
            本版英语句子和五张词卡的 AI 朗读已准备好。
          </UiAlert>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label
              v-for="(label, index) in checkLabels"
              :key="label"
              class="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-paper px-3.5 py-2 text-sm font-medium text-ink"
            >
              <input v-model="checks[index]" type="checkbox" class="h-4 w-4 accent-forest" />
              <span>{{ label }}</span>
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <UiButton
              variant="secondary"
              :disabled="busy"
              @click="move(sampleOnly ? 'setup' : 'input')"
            >
              {{ sampleOnly ? '换一本示例' : '重新准备故事' }}
            </UiButton>
            <UiButton
              variant="primary"
              size="lg"
              :loading="busy"
              :disabled="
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
            </UiButton>
          </div>
        </UiCard>
      </template>
    </section>
  </div>
</template>
