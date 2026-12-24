<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  challenge,
  formatClock,
  labels,
  phases,
  timing,
  type Phase,
  type ClassReport,
} from './session';
import { readingPrompt } from './storyPath';
import StoryWorkshop from './StoryWorkshop.vue';
import StoryTheatre from './StoryTheatre.vue';
import type { LessonData, StoryBook, LessonPlanResponse } from '@telltale/contracts';
import { fetchTtsAudioUrl } from '../course/api';
import { renderBook } from '../course/book-export';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { createNarrator } from './narration';
import { splitSentence } from './rounds';
import ClassroomRestCard from './ClassroomRestCard.vue';
import OrgGameArena from './OrgGameArena.vue';
import StageTopBar from './StageTopBar.vue';
import StorySpread from './StorySpread.vue';

const props = withDefaults(
  defineProps<{
    plan: LessonPlanResponse;
    lesson: LessonData;
    coverImage: string;
    coverCredit?: string;
    speechEnabled?: boolean;
  }>(),
  {
    coverCredit: 'TellTale 本地插图',
    speechEnabled: false,
  },
);

const emit = defineEmits<{
  backToEdit: [];
  newStory: [];
  goImpact: [value: ClassReport];
}>();

const help = ref(false);
const theatre = ref<InstanceType<typeof StoryTheatre> | null>(null);
const mode = ref<Phase>('warm');
const draft = ref(props.lesson);
const performed = ref<LessonData | null>(null);
const book = computed(() =>
  mode.value === 'wrap' || mode.value === 'read' ? (performed.value ?? draft.value) : draft.value,
);
const activeIndex = computed(() => phases.indexOf(mode.value));
const current = computed(() => props.plan.steps[activeIndex.value]!);
const clock = ref(phases.map(() => 0));
const elapsed = computed(() => clock.value.map((ms) => Math.floor(ms / 1000)));
const teacher = ref(false);
const extra = ref(false);
const pausedAway = ref(document.hidden);
const completed = ref<Phase[]>([]);
const played = ref<string[]>([]);
const game = ref<InstanceType<typeof OrgGameArena> | null>(null);
const promptVisible = ref(true);
const pick = ref('');
const takeaway = ref(0);
const published = ref(false);
const timingInfo = computed(() =>
  timing(
    props.plan.steps.map((s) => s.minutes),
    activeIndex.value,
    elapsed.value,
    props.plan.minutes,
  ),
);
const shortcuts: Record<Phase, string> = {
  warm: '一起指图，选一位伙伴说理由。',
  create: '投一次票就出发。',
  read: '选开头、转折和结尾三幕，用动作串起来。',
  games: '完成当前轮，其他玩法留到下次。',
  theatre: '全组只演一次，一人一句。',
  wrap: '每人做一个动作或说一个词。',
};
const moving = computed(() => !help.value && !pausedAway.value && !published.value);
const attendance = ref(new Set<number>());
const cue = computed(() => (page.value < 0 ? '' : readingPrompt(book.value, page.value)));
let last = performance.now();
let ticker: number | undefined;
function tick() {
  const now = performance.now();
  if (moving.value) clock.value[activeIndex.value]! += now - last;
  last = now;
}
function mark() {
  if (!completed.value.includes(mode.value)) completed.value.push(mode.value);
}
function change(to: Phase, done = false) {
  tick();
  stop();
  if (done) mark();
  word.value = '';
  extra.value = false;
  help.value = false;
  mode.value = to;
  promptVisible.value = true;
  window.scrollTo(0, 0);
}
function chooseStory(value: LessonData) {
  draft.value = value;
  performed.value = null;
  takeaway.value = 0;
  page.value = -1;
  broken.value.clear();
  change('read', true);
}
function celebrate(value: LessonData) {
  performed.value = value;
  takeaway.value = Math.max(0, value.sentences.length - 1);
  change('wrap', true);
}
function finish() {
  tick();
  mark();
  published.value = true;
}
function report() {
  emit('goImpact', {
    gradeBand: props.plan.gradeBand,
    groupSize: props.plan.groupSize,
    minutes: props.plan.minutes,
    theme: props.plan.theme,
    seconds: Math.floor(clock.value.reduce((a, b) => a + b, 0) / 1000),
    parts: [...completed.value],
    games: [...played.value],
  });
}
function more() {
  if (mode.value === 'games') game.value?.extraRound();
  if (mode.value === 'theatre') theatre.value?.extraRound();
  if (mode.value === 'read') chinese.value = false;
  extra.value = true;
  teacher.value = false;
}
watch(
  moving,
  (running, wasRunning) => {
    const now = performance.now();
    if (wasRunning) clock.value[activeIndex.value]! += now - last;
    last = now;
    if (!running) stop();
  },
  { flush: 'sync' },
);

const page = ref(-1);

const chinese = ref(true);
const word = ref('');
const playing = ref(false);
const slow = ref(false);
const continuous = ref(false);
const silent = ref(false);
const fullscreen = ref(false);
const expandError = ref(false);
const broken = ref(new Set<string>());
const alias = ref('');
const exportBusy = ref(false);
const exportError = ref('');
const exportDone = ref('');

const narration = createNarrator();
const ttsCache = new Map<string, string>();

const storyBook = computed<StoryBook>(() => {
  const focusIndices = Array.from(
    new Set([
      book.value.choice.wordIndex,
      ...book.value.match.wordIndices,
      book.value.cloze.wordIndex,
    ]),
  ).slice(0, 3);
  return {
    title: book.value.titleEn,
    titleZh: book.value.title,
    lines: book.value.sentences.map(({ en, zh }) => ({ en, zh })),
    words: book.value.words.map((w) => ({
      en: w.word,
      zh: w.meaning,
      line: w.sentenceIndex,
      example: book.value.sentences[w.sentenceIndex]?.en ?? book.value.sentences[0]?.en ?? '',
    })),
    focus: focusIndices
      .map((i) => book.value.words[i]?.word)
      .filter((item): item is string => Boolean(item)),
  };
});

const line = computed(() => (page.value >= 0 ? book.value.sentences[page.value] : undefined));
const card = computed(() => storyBook.value.words.find((w) => w.en === word.value));
const parts = computed(() =>
  line.value ? splitSentence(line.value.en, storyBook.value.words) : [],
);
const isLast = computed(() => page.value === book.value.sentences.length - 1);

const illustration = computed(() => {
  const candidates =
    page.value < 0
      ? [props.coverImage, book.value.coverIllustration]
      : [line.value?.illustration, props.coverImage, book.value.coverIllustration];
  return candidates.find((src) => src && !broken.value.has(src)) ?? '/valley.svg';
});

const progressText = computed(() => {
  if (published.value) return '我的小绘本';
  if (mode.value !== 'read') return current.value.title;
  if (page.value < 0) return `封面 · 共 ${book.value.sentences.length} 句`;
  return `第 ${page.value + 1} / ${book.value.sentences.length} 句`;
});

function stop() {
  narration.stop();
  playing.value = false;
}

async function resolveAudioUrl(sentence: { en: string; audioUrl?: string | undefined }) {
  if (sentence.audioUrl) return sentence.audioUrl;
  if (!props.speechEnabled) return undefined;
  const key = `${slow.value ? 'slow' : 'normal'}:${sentence.en}`;
  if (ttsCache.has(key)) return ttsCache.get(key);
  const url = await fetchTtsAudioUrl(sentence.en, slow.value);
  if (url) ttsCache.set(key, url);
  return url ?? undefined;
}

async function read() {
  if (!line.value) return;
  silent.value = false;
  playing.value = true;
  const current = line.value;
  const audioUrl = await resolveAudioUrl(current);
  if (!playing.value || line.value !== current) return;
  narration.play(current.en, audioUrl, slow.value, (ok) => {
    playing.value = false;
    silent.value = !ok;
    if (ok && continuous.value && !isLast.value && !cue.value) {
      turn(page.value + 1);
      void read();
    }
  });
}

function turn(target: number) {
  stop();
  word.value = '';
  silent.value = false;
  promptVisible.value = true;
  page.value = Math.min(book.value.sentences.length - 1, Math.max(-1, target));
}

function enterGames() {
  change('games', true);
}
async function downloadBook(format: 'png' | 'pdf') {
  exportBusy.value = true;
  exportError.value = '';
  exportDone.value = '';
  try {
    const pages = book.value.sentences.map((s) => s.illustration ?? '');
    const blob = await renderBook(
      {
        book: storyBook.value,
        artwork: props.coverImage || book.value.coverIllustration || '/valley.svg',
        pages,
        credit: props.coverCredit,
        takeaway: book.value.sentences[takeaway.value]?.en,
      },
      alias.value.trim(),
      format,
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeTitle = book.value.titleEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40);
    anchor.download = `telltale-${safeTitle || 'storybook'}.${format}`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    exportDone.value = format === 'png' ? '已保存小绘本图片。' : '已导出 A4 打印版 PDF。';
  } catch (cause) {
    exportError.value = cause instanceof Error ? cause.message : '生成小绘本失败，请稍后重试。';
  } finally {
    exportBusy.value = false;
  }
}

function updateFullscreen() {
  fullscreen.value = document.fullscreenElement === document.documentElement;
  if (fullscreen.value) expandError.value = false;
}

async function toggleFullscreen() {
  expandError.value = false;
  try {
    if (fullscreen.value) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    expandError.value = true;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (help.value) help.value = false;
    else if (card.value) word.value = '';
    return;
  }
  if (mode.value !== 'read' || help.value || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turn(page.value + (event.key === 'ArrowLeft' ? -1 : 1));
  }
}

function onVisibility() {
  tick();
  pausedAway.value = document.hidden;
}

onMounted(() => {
  window.scrollTo(0, 0);
  ticker = window.setInterval(tick, 1000);
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', stop);
});

onBeforeUnmount(() => {
  window.clearInterval(ticker);
  stop();
  for (const url of ttsCache.values()) {
    URL.revokeObjectURL(url);
  }
  ttsCache.clear();
  if (fullscreen.value && document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  }
  document.removeEventListener('keydown', handleKeydown);
  document.removeEventListener('fullscreenchange', updateFullscreen);
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('pagehide', stop);
});
</script>

<template>
  <div class="tt-root tt-child-stage flex min-h-dvh flex-col bg-paper text-ink">
    <div class="sticky top-0 z-20">
      <StageTopBar
        :progress-text="progressText"
        back-label="返回修改"
        :show-help="!published"
        show-fullscreen
        :fullscreen="fullscreen"
        :fullscreen-error="expandError"
        @back="emit('backToEdit')"
        @brand-click="emit('backToEdit')"
        @open-help="
          help = !help;
          stop();
        "
        @toggle-fullscreen="toggleFullscreen"
      />

      <div v-if="!published" class="w-full border-b border-border bg-surface">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
          <nav aria-label="课堂环节" class="flex min-w-0 flex-1 gap-1 overflow-x-auto">
            <button
              v-for="(phase, i) in phases"
              :key="phase"
              type="button"
              :aria-current="phase === mode ? 'step' : undefined"
              class="min-h-10 shrink-0 cursor-pointer rounded-xl px-3 text-sm font-semibold"
              :class="
                phase === mode
                  ? 'bg-forest text-white'
                  : completed.includes(phase)
                    ? 'bg-mint text-forest'
                    : 'text-ink-muted hover:bg-mint/60'
              "
              @click="change(phase)"
            >
              {{ completed.includes(phase) ? '✓' : i + 1 }} {{ labels[phase] }}
            </button>
          </nav>
          <UiButton variant="secondary" size="sm" :pressed="teacher" @click="teacher = !teacher"
            >教师助手</UiButton
          >
        </div>
      </div>
    </div>
    <div v-if="teacher && !published" class="w-full border-b border-border bg-surface">
      <div class="mx-auto max-w-6xl px-4 pb-4 text-sm">
        <div class="grid gap-4 rounded-2xl bg-mint/45 p-4 md:grid-cols-2">
          <div class="space-y-2">
            <b
              >{{ plan.theme }} · {{ plan.gradeBand }} 年级 · {{ plan.groupSize }} 人 ·
              {{ plan.minutes }} 分钟</b
            >
            <p>
              {{ current.title }} · 建议 {{ current.minutes }} 分钟 ·
              {{ timingInfo.phaseLeft >= 0 ? '剩余' : '已超' }}
              {{ formatClock(Math.abs(timingInfo.phaseLeft)) }} · 累计
              {{ formatClock(timingInfo.used) }}
            </p>
            <p>{{ current.action }}</p>
            <p class="font-semibold text-forest">可以这样问 · {{ current.prompt }}</p>
            <p>备选 · {{ current.backup }}</p>
          </div>
          <div class="space-y-3">
            <p class="font-semibold">{{ timingInfo.cue }}</p>
            <p>赶时间时 · {{ shortcuts[mode] }}</p>
            <div class="flex flex-wrap gap-2">
              <UiButton size="sm" @click="help = !help">{{ help ? '继续上课' : '暂停' }}</UiButton>
              <UiButton v-if="!help" size="sm" @click="more">加练一轮</UiButton>
              <UiButton v-if="activeIndex < 5" size="sm" @click="change(phases[activeIndex + 1]!)"
                >跳过本环节</UiButton
              >
              <UiButton v-if="activeIndex < 5" size="sm" @click="change('wrap')">直接回顾</UiButton>
            </div>
            <p>已表达 {{ attendance.size }} / {{ plan.groupSize }}（点座号标记，仅本节可见）</p>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="i in plan.groupSize"
                :key="i"
                type="button"
                :aria-pressed="attendance.has(i)"
                class="min-h-10 min-w-10 cursor-pointer rounded-xl border border-border"
                :class="attendance.has(i) ? 'bg-forest text-white' : 'bg-surface'"
                @click="attendance.has(i) ? attendance.delete(i) : attendance.add(i)"
              >
                {{ i }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <main
      class="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-4 py-6 sm:px-6 sm:py-8"
    >
      <UiAlert v-if="expandError" tone="info">浏览器未允许系统全屏，已铺满阅读窗口。</UiAlert>

      <ClassroomRestCard
        v-if="help"
        title="歇一歇，喝口水吧"
        message="不用急，用左右方向键翻页，点画线的英文词看中文意思。准备好了再继续！"
      >
        <template #actions>
          <UiButton variant="primary" size="child" @click="help = false">
            准备好了，继续读
          </UiButton>
        </template>
      </ClassroomRestCard>

      <div v-show="!help" class="space-y-5">
        <UiAlert v-if="extra" tone="info">{{ challenge[mode] }}</UiAlert>
        <div
          v-if="mode === 'warm'"
          class="mx-auto grid w-full max-w-5xl items-center gap-6 md:grid-cols-2"
        >
          <div class="relative overflow-hidden rounded-3xl border border-border bg-mint/35">
            <img
              :src="
                book.sampleId === 'red-ball'
                  ? '/playground/park.svg'
                  : coverImage || book.coverIllustration
              "
              class="max-h-[48vh] min-h-52 w-full object-contain"
              :alt="book.title + ' · 热身图'"
            />
            <div class="absolute inset-0 grid grid-cols-2 grid-rows-2">
              <button
                v-for="where in ['左上', '右上', '左下', '右下']"
                :key="where"
                :aria-label="'观察' + where"
                :aria-pressed="pick === where"
                class="cursor-pointer rounded-xl border border-white/25 hover:bg-white/15"
                :class="pick === where ? 'ring-4 ring-inset ring-forest bg-white/20' : ''"
                @click="pick = where"
              >
                <span
                  v-if="pick === where"
                  class="rounded-full bg-forest px-4 py-2 font-bold text-white"
                  >看这里</span
                >
              </button>
            </div>
          </div>
          <div class="space-y-4">
            <UiBadge tone="warm" dot>第 1 环 · 看图猜一猜 · {{ plan.groupSize }} 人</UiBadge>
            <h1 class="font-serif text-3xl font-bold text-forest sm:text-4xl">
              {{ book.title }}
            </h1>
            <p class="font-display text-xl font-semibold">
              {{ book.sampleId === 'red-ball' ? 'Where is the ball?' : 'What can you see?' }}
            </p>
            <p class="text-lg leading-relaxed">
              {{
                book.sampleId === 'red-ball' ? '米娅的球不见了。你会先去哪里找？' : current.prompt
              }}
            </p>
            <div class="rounded-2xl bg-white p-4 text-ink-muted">
              {{
                pick
                  ? '你选了' + pick + '。找一位猜得不一样的伙伴，说说各自的理由。'
                  : '先别说答案。数到三，大家一起指！请一位伙伴点图，说说发现了什么。'
              }}
            </div>
            <UiButton size="child" variant="primary" @click="change('create', true)"
              >一起编开头 <UiIcon name="arrow-right" :size="19"
            /></UiButton>
          </div>
        </div>
        <StoryWorkshop
          v-else-if="mode === 'create'"
          :lesson="draft"
          :paused="!moving"
          :size="plan.groupSize"
          :minutes="plan.minutes"
          @finish="chooseStory"
        />
        <template v-else-if="mode === 'read'">
          <StorySpread
            :mode="line ? 'page' : 'cover'"
            :image-url="illustration"
            :image-alt="`${book.title} · 故事插图`"
            :bookmark="page < 0 ? '封面' : String(page + 1)"
            :eyebrow="
              line
                ? `第 ${page + 1} / ${book.sentences.length} 句`
                : `我们的小绘本 · ${book.sentences.length} 句`
            "
            :title-en="book.titleEn"
            :title-zh="book.title"
            :sentence-en="line?.en"
            :sentence-zh="line?.zh"
            :parts="parts"
            :active-word="word"
            :show-chinese="chinese"
            :can-toggle-chinese="Boolean(line)"
            :playing="playing"
            @select-word="(w) => (word = word === w ? '' : w)"
            @toggle-chinese="chinese = !chinese"
            @image-error="(src) => broken.add(src)"
          >
            <template v-if="!line">
              <div class="flex flex-wrap gap-3">
                <UiButton variant="primary" size="child" @click="turn(0)">
                  <span>开始一起读</span>
                  <UiIcon name="arrow-right" :size="20" />
                </UiButton>
              </div>
            </template>

            <template #wordCard>
              <div
                v-if="card"
                role="status"
                class="rounded-r-2xl border-l-4 border-terracotta bg-terracotta-soft px-4 py-3 text-sm text-ink"
              >
                <strong class="text-base">
                  <span lang="en">{{ card.en }}</span> · {{ card.zh }}
                </strong>
                <p lang="en" class="mt-1 font-display font-bold text-ink-muted">
                  {{ card.example }}
                </p>
              </div>
              <p v-else-if="parts.some((p) => p.card)" class="text-xs text-ink-muted">
                点画线的词，看看中文意思和例句。
              </p>
            </template>

            <template #controls>
              <div class="flex flex-wrap items-center gap-2.5 pt-1">
                <UiButton variant="primary" size="lg" @click="playing ? stop() : read()">
                  <UiIcon :name="playing ? 'stop' : 'play'" :size="18" />
                  <span>{{ playing ? '停止' : '听读' }}</span>
                </UiButton>
                <UiButton
                  variant="secondary"
                  size="md"
                  :pressed="slow"
                  @click="
                    slow = !slow;
                    if (playing) read();
                  "
                >
                  慢速
                </UiButton>
                <UiButton
                  variant="secondary"
                  size="md"
                  :pressed="continuous"
                  @click="continuous = !continuous"
                >
                  连播
                </UiButton>
              </div>
              <UiAlert v-if="silent" tone="info">
                这台设备暂时不能播放语音，请志愿者带着大家一起读吧。
              </UiAlert>
            </template>
          </StorySpread>

          <div
            v-if="line && cue"
            class="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-ink"
          >
            <button
              type="button"
              class="cursor-pointer font-bold text-terracotta-deep"
              :aria-expanded="promptVisible"
              @click="promptVisible = !promptVisible"
            >
              停下来猜一猜 · {{ (page % plan.groupSize) + 1 }} 号先说
              {{ promptVisible ? '−' : '+' }}
            </button>
            <p v-if="promptVisible" class="mt-2 text-lg">{{ cue }}</p>
          </div>
          <nav
            v-if="line"
            aria-label="绘本翻页"
            class="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <UiButton variant="secondary" size="lg" @click="turn(page - 1)">
              <UiIcon name="chevron-left" :size="18" />
              <span>{{ page === 0 ? '封面' : '上一句' }}</span>
            </UiButton>
            <div class="flex items-center gap-1.5" aria-hidden="true">
              <i
                v-for="n in book.sentences.length"
                :key="n"
                :class="[
                  'h-2.5 rounded-full transition-all',
                  n === page + 1 ? 'w-7 bg-forest' : 'w-2.5 bg-border-strong/40',
                ]"
              />
            </div>
            <UiButton variant="primary" size="lg" @click="isLast ? enterGames() : turn(page + 1)">
              <span>{{ isLast ? '开始合作闯关' : '下一句' }}</span>
              <UiIcon name="arrow-right" :size="18" />
            </UiButton>
          </nav>
        </template>

        <template v-else-if="mode === 'games'">
          <OrgGameArena
            ref="game"
            :lesson="book"
            :book="storyBook"
            :size="plan.groupSize"
            :minutes="plan.minutes"
            :paused="!moving"
            :grade-band="plan.gradeBand"
            :starting-turn="0"
            @played="(name) => played.push(name)"
            @finish="change('theatre', true)"
          />
        </template>
        <StoryTheatre
          v-else-if="mode === 'theatre'"
          ref="theatre"
          :lesson="performed ?? draft"
          :minutes="plan.minutes"
          :size="plan.groupSize"
          :speech-enabled="speechEnabled"
          :paused="!moving"
          @finish="celebrate"
        />
        <div v-else-if="!published" class="mx-auto w-full max-w-3xl">
          <UiCard variant="elevated" padding="lg" class="space-y-5">
            <UiBadge tone="warm" dot>第 6 环 · 带走一句话</UiBadge>
            <h1 class="font-serif text-3xl font-bold text-forest">你想把哪句话讲给家人听？</h1>
            <p>
              每位伙伴选一个词，用动作或短句给下一位伙伴出题。再选一句全组最喜欢的话，印在绘本里。
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="(w, i) in book.words"
                :key="i"
                type="button"
                class="cursor-pointer rounded-xl border border-border px-4 py-3 font-semibold"
                :class="takeaway === w.sentenceIndex ? 'bg-mint text-forest' : 'bg-white'"
                @click="takeaway = w.sentenceIndex"
              >
                {{ w.word }} · {{ w.meaning }}
              </button>
            </div>
            <label class="block space-y-2 font-semibold"
              >我们选择的句子<select
                v-model="takeaway"
                class="w-full rounded-xl border border-border bg-white px-4 py-3"
              >
                <option v-for="(s, i) in book.sentences" :key="i" :value="i">{{ s.en }}</option>
              </select></label
            >
            <div class="rounded-2xl bg-mint/50 p-5">
              <p class="font-serif text-2xl font-bold text-forest">
                {{ book.sentences[takeaway]?.en }}
              </p>
              <p>{{ book.sentences[takeaway]?.zh }}</p>
            </div>
            <UiButton variant="primary" size="child" @click="finish">完成课堂，制作小绘本</UiButton>
          </UiCard>
        </div>
        <div v-else class="mx-auto w-full max-w-4xl space-y-6">
          <UiCard variant="elevated" padding="lg" class="space-y-6">
            <div class="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              <div
                class="overflow-hidden rounded-2xl border border-border bg-surface-subtle md:col-span-5"
              >
                <img
                  :src="props.coverImage || book.coverIllustration"
                  :alt="`${book.title} 封面`"
                  class="aspect-square w-full object-cover"
                />
              </div>
              <div class="space-y-3 md:col-span-7">
                <UiBadge tone="warm" dot>我的小绘本</UiBadge>
                <h1 lang="en" class="font-serif text-3xl font-bold text-ink">
                  {{ book.titleEn }}
                </h1>
                <p class="text-lg font-semibold text-forest">{{ book.title }}</p>
                <p class="text-sm text-ink-muted">
                  不打分、不排名。保存这张小绘本，留住今天一起读的故事和
                  {{ book.words.length }} 个新词。
                </p>
                <div class="space-y-1.5 pt-2">
                  <label for="book-alias" class="block text-xs font-semibold text-ink-muted">
                    小作者昵称（选填，仅印在本地图片上，不上传服务器）
                  </label>
                  <input
                    id="book-alias"
                    v-model="alias"
                    type="text"
                    maxlength="24"
                    placeholder="例如：小宇 / 小组 A"
                    class="w-full max-w-xs rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                  />
                </div>
                <div class="flex flex-wrap gap-2.5 pt-2">
                  <UiButton
                    variant="primary"
                    size="lg"
                    :disabled="exportBusy"
                    @click="downloadBook('png')"
                  >
                    <UiIcon name="download" :size="18" />
                    <span>保存小绘本图片 (PNG)</span>
                  </UiButton>
                  <UiButton
                    variant="secondary"
                    size="lg"
                    :disabled="exportBusy"
                    @click="downloadBook('pdf')"
                  >
                    <span>导出 A4 打印版 (PDF)</span>
                  </UiButton>
                </div>
                <UiAlert v-if="exportError" tone="danger">{{ exportError }}</UiAlert>
                <UiAlert v-if="exportDone" tone="success">{{ exportDone }}</UiAlert>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-2">
              <div
                v-for="(s, idx) in book.sentences"
                :key="idx"
                class="rounded-xl bg-surface-subtle p-3.5"
              >
                <p lang="en" class="font-display text-base font-bold text-ink">{{ s.en }}</p>
                <p class="mt-1 text-sm text-ink-muted">{{ s.zh }}</p>
              </div>
            </div>

            <div class="space-y-2.5 border-t border-border pt-5">
              <p class="text-xs font-bold tracking-wide text-terracotta-deep">
                本课的 {{ book.words.length }} 个词
              </p>
              <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div
                  v-for="w in book.words"
                  :key="w.word"
                  class="rounded-xl border border-border bg-mint/45 p-3 text-center"
                >
                  <p lang="en" class="font-display text-base font-extrabold text-forest">
                    {{ w.word }}
                  </p>
                  <p class="mt-0.5 text-xs text-ink-muted">{{ w.meaning }}</p>
                </div>
              </div>
            </div>
          </UiCard>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-2.5">
              <UiButton
                variant="secondary"
                @click="
                  page = -1;
                  change('read');
                  published = false;
                "
                >再读一遍</UiButton
              >
              <UiButton variant="secondary" @click="emit('newStory')">再讲一个新故事</UiButton>
            </div>
            <UiButton variant="warm" size="lg" @click="report">
              <span>用 1 分钟登记本节课</span>
              <UiIcon name="arrow-right" :size="18" />
            </UiButton>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
