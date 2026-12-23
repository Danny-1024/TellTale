<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { LessonData, StoryBook } from '@telltale/contracts';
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
  goImpact: [];
}>();

type StageMode = 'read' | 'games' | 'keepsake';

const mode = ref<StageMode>('read');
const page = ref(-1);
const help = ref(false);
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
      props.lesson.choice.wordIndex,
      ...props.lesson.match.wordIndices,
      props.lesson.cloze.wordIndex,
    ]),
  ).slice(0, 3);
  return {
    title: props.lesson.titleEn,
    titleZh: props.lesson.title,
    lines: props.lesson.sentences.map(({ en, zh }) => ({ en, zh })),
    words: props.lesson.words.map((w) => ({
      en: w.word,
      zh: w.meaning,
      line: w.sentenceIndex,
      example: props.lesson.sentences[w.sentenceIndex]?.en ?? props.lesson.sentences[0]?.en ?? '',
    })),
    focus: focusIndices
      .map((i) => props.lesson.words[i]?.word)
      .filter((item): item is string => Boolean(item)),
  };
});

const line = computed(() => (page.value >= 0 ? props.lesson.sentences[page.value] : undefined));
const card = computed(() => storyBook.value.words.find((w) => w.en === word.value));
const parts = computed(() =>
  line.value ? splitSentence(line.value.en, storyBook.value.words) : [],
);
const isLast = computed(() => page.value === props.lesson.sentences.length - 1);

const illustration = computed(() => {
  const candidates =
    page.value < 0
      ? [props.coverImage, props.lesson.coverIllustration]
      : [line.value?.illustration, props.coverImage, props.lesson.coverIllustration];
  return candidates.find((src) => src && !broken.value.has(src)) ?? '/valley.svg';
});

const progressText = computed(() => {
  if (mode.value === 'games') return '3 个小游戏';
  if (mode.value === 'keepsake') return '我的小绘本';
  if (page.value < 0) return `封面 · 共 ${props.lesson.sentences.length} 句`;
  return `第 ${page.value + 1} / ${props.lesson.sentences.length} 句`;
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
    if (ok && continuous.value && !isLast.value) {
      turn(page.value + 1);
      void read();
    }
  });
}

function turn(target: number) {
  stop();
  word.value = '';
  silent.value = false;
  page.value = Math.min(props.lesson.sentences.length - 1, Math.max(-1, target));
}

function enterGames() {
  stop();
  mode.value = 'games';
}

function enterKeepsake() {
  stop();
  mode.value = 'keepsake';
}

function backToStory() {
  stop();
  mode.value = 'read';
}

async function downloadBook(format: 'png' | 'pdf') {
  exportBusy.value = true;
  exportError.value = '';
  exportDone.value = '';
  try {
    const pages = props.lesson.sentences.map((s) => s.illustration ?? '');
    const blob = await renderBook(
      {
        book: storyBook.value,
        artwork: props.coverImage || props.lesson.coverIllustration || '/valley.svg',
        pages,
        credit: props.coverCredit,
      },
      alias.value.trim(),
      format,
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeTitle = props.lesson.titleEn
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
  if (document.hidden) stop();
}

watch(
  () => props.lesson,
  () => {
    stop();
    mode.value = 'read';
    page.value = -1;
    word.value = '';
    broken.value.clear();
  },
);

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', stop);
});

onBeforeUnmount(() => {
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
    <StageTopBar
      :progress-text="progressText"
      back-label="返回修改"
      show-help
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

      <!-- Step 4: Sentence-by-sentence reading -->
      <template v-else-if="mode === 'read'">
        <StorySpread
          :mode="line ? 'page' : 'cover'"
          :image-url="illustration"
          :image-alt="`${props.lesson.title} · 故事插图`"
          :bookmark="page < 0 ? '封面' : String(page + 1)"
          :eyebrow="
            line
              ? `第 ${page + 1} / ${props.lesson.sentences.length} 句`
              : `我们的小绘本 · ${props.lesson.sentences.length} 句`
          "
          :title-en="props.lesson.titleEn"
          :title-zh="props.lesson.title"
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
              <UiButton variant="secondary" size="lg" @click="enterKeepsake">
                <span>直接看小绘本</span>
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
              <p lang="en" class="mt-1 font-display font-bold text-ink-muted">{{ card.example }}</p>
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
              v-for="n in props.lesson.sentences.length"
              :key="n"
              :class="[
                'h-2.5 rounded-full transition-all',
                n === page + 1 ? 'w-7 bg-forest' : 'w-2.5 bg-border-strong/40',
              ]"
            />
          </div>
          <UiButton variant="primary" size="lg" @click="isLast ? enterGames() : turn(page + 1)">
            <span>{{ isLast ? '玩 3 个小游戏' : '下一句' }}</span>
            <UiIcon name="arrow-right" :size="18" />
          </UiButton>
        </nav>
      </template>

      <!-- Step 5: 3 fun mini-games (no score, no ranking) -->
      <template v-else-if="mode === 'games'">
        <OrgGameArena :book="storyBook" :size="3" :starting-turn="0" @finish="enterKeepsake" />
        <div class="flex flex-wrap items-center justify-between gap-3">
          <UiButton variant="secondary" size="lg" @click="backToStory">
            <UiIcon name="chevron-left" :size="18" />
            <span>回到故事</span>
          </UiButton>
          <UiButton variant="primary" size="lg" @click="enterKeepsake">
            <span>跳过游戏，看我的小绘本</span>
            <UiIcon name="arrow-right" :size="18" />
          </UiButton>
        </div>
      </template>

      <!-- Step 6: My little picture book + Step 7 jump to 1-min record -->
      <div v-else class="mx-auto w-full max-w-4xl space-y-6">
        <UiCard variant="elevated" padding="lg" class="space-y-6">
          <div class="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div
              class="overflow-hidden rounded-2xl border border-border bg-surface-subtle md:col-span-5"
            >
              <img
                :src="props.coverImage || props.lesson.coverIllustration"
                :alt="`${props.lesson.title} 封面`"
                class="aspect-square w-full object-cover"
              />
            </div>
            <div class="space-y-3 md:col-span-7">
              <UiBadge tone="warm" dot>我的小绘本</UiBadge>
              <h1 lang="en" class="font-serif text-3xl font-bold text-ink">
                {{ props.lesson.titleEn }}
              </h1>
              <p class="text-lg font-semibold text-forest">{{ props.lesson.title }}</p>
              <p class="text-sm text-ink-muted">
                不打分、不排名。保存这张小绘本，留住今天一起读的故事和 5 个新词。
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
              v-for="(s, idx) in props.lesson.sentences"
              :key="idx"
              class="rounded-xl bg-surface-subtle p-3.5"
            >
              <p lang="en" class="font-display text-base font-bold text-ink">{{ s.en }}</p>
              <p class="mt-1 text-sm text-ink-muted">{{ s.zh }}</p>
            </div>
          </div>

          <div class="space-y-2.5 border-t border-border pt-5">
            <p class="text-xs font-bold tracking-wide text-terracotta-deep">今天认识的 5 个词</p>
            <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              <div
                v-for="w in props.lesson.words"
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
            <UiButton variant="secondary" @click="backToStory">再读一遍</UiButton>
            <UiButton variant="secondary" @click="emit('newStory')">再讲一个新故事</UiButton>
          </div>
          <UiButton variant="warm" size="lg" @click="emit('goImpact')">
            <span>用 1 分钟登记本节课</span>
            <UiIcon name="arrow-right" :size="18" />
          </UiButton>
        </div>
      </div>
    </main>
  </div>
</template>
