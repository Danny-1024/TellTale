<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { OrgSession, StoryBook } from '@telltale/contracts';
import { createNarrator } from '../pages/teach/reader/narration';
import { splitSentence } from '../pages/teach/reader/rounds';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import AdultUnlockModal from './AdultUnlockModal.vue';
import ClassroomRestCard from './ClassroomRestCard.vue';
import OrgGameArena from './OrgGameArena.vue';
import StageTopBar from './StageTopBar.vue';
import StorySpread from './StorySpread.vue';
import TeacherCueDrawer from './TeacherCueDrawer.vue';

const props = withDefaults(
  defineProps<{
    lesson: OrgSession;
    book?: StoryBook | undefined;
    artwork?: string | undefined;
    audio?: string[] | undefined;
    pages?: string[] | undefined;
    busy?: boolean;
    error?: string | undefined;
  }>(),
  {
    book: undefined,
    artwork: '/valley.svg',
    audio: () => [],
    pages: () => [],
    busy: false,
    error: undefined,
  },
);

const emit = defineEmits<{
  command: [
    action: 'pause' | 'resume' | 'rotate' | 'finish' | 'refresh',
    payload?: { pin?: string; games?: number },
  ];
}>();

const page = ref(-1);
const games = ref(false);
const help = ref(false);
const cueOpen = ref(false);
const unlockOpen = ref(false);
const chinese = ref(true);
const word = ref('');
const active = ref(false);
const slow = ref(false);
const continuous = ref(false);
const silent = ref(false);
const fullscreen = ref(false);
const expandError = ref(false);
const broken = ref(new Set<string>());
const gamesCompleted = ref(0);
const stepIndex = ref(0);
const now = ref(Date.now());

const narration = createNarrator();
let clock: number | undefined;

const seats = computed(() => {
  const roles =
    props.lesson.size === 3
      ? ['主讲', '找词', '配对和复述']
      : ['主讲', '找词', '配对', '复述', '观察'];
  return Array.from(
    { length: props.lesson.size },
    (_, i) =>
      roles[
        (((i - props.lesson.turn) % props.lesson.size) + props.lesson.size) % props.lesson.size
      ] ?? '伙伴',
  );
});

const speakerSeat = computed(() => {
  const idx = seats.value.findIndex((r) => r === '主讲');
  return idx >= 0 ? idx + 1 : 1;
});

const remaining = computed(() => {
  const running =
    props.lesson.runningSince === null ? 0 : Math.max(0, now.value - props.lesson.runningSince);
  const seconds = Math.max(
    0,
    props.lesson.minutes * 60 - Math.floor((props.lesson.elapsedMs + running) / 1000),
  );
  return (
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  );
});

const illustration = computed(
  () =>
    [props.pages[page.value], props.artwork].find((src) => src && !broken.value.has(src)) ||
    '/valley.svg',
);
const line = computed(() => props.book?.lines[page.value]);
const card = computed(() => props.book?.words.find((w) => w.en === word.value));
const parts = computed(() =>
  props.book ? splitSentence(line.value?.en ?? '', props.book.words) : [],
);
const isLast = computed(() => (props.book ? page.value === props.book.lines.length - 1 : false));
const currentStep = computed(() => props.lesson.steps?.[stepIndex.value]);

function stop() {
  narration.stop();
  active.value = false;
}

function read() {
  if (!line.value) return;
  silent.value = false;
  active.value = true;
  narration.play(line.value.en, props.audio[page.value], slow.value, (ok) => {
    active.value = false;
    silent.value = !ok;
    if (ok && continuous.value && !isLast.value) {
      turn(page.value + 1);
      read();
    }
  });
}

function turn(target: number) {
  if (!props.book) return;
  stop();
  word.value = '';
  silent.value = false;
  page.value = Math.min(props.book.lines.length - 1, Math.max(-1, target));
}

function switchMode(play: boolean) {
  turn(page.value);
  games.value = play;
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
  if (cueOpen.value || unlockOpen.value) return;
  if (event.key === 'Escape') {
    if (help.value) help.value = false;
    else if (card.value) word.value = '';
    else if (games.value) switchMode(false);
    return;
  }
  if (!props.book || games.value || help.value || event.altKey || event.ctrlKey || event.metaKey)
    return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turn(page.value + (event.key === 'ArrowLeft' ? -1 : 1));
  }
}

function onVisibility() {
  if (document.hidden) stop();
}

function handleCommand(action: 'pause' | 'resume' | 'rotate' | 'refresh') {
  now.value = Date.now();
  emit('command', action);
}

function handleFinish(pin: string) {
  unlockOpen.value = false;
  emit('command', 'finish', { pin, games: gamesCompleted.value });
}

watch(
  () => [props.book, props.audio, props.artwork, props.pages],
  () => {
    stop();
    page.value = -1;
    word.value = '';
    broken.value.clear();
    games.value = help.value = false;
  },
  { deep: true },
);

onMounted(() => {
  clock = window.setInterval(() => {
    now.value = Date.now();
  }, 500);
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', stop);
});

onBeforeUnmount(() => {
  if (clock !== undefined) window.clearInterval(clock);
  if (fullscreen.value && document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  }
  stop();
  document.removeEventListener('keydown', handleKeydown);
  document.removeEventListener('fullscreenchange', updateFullscreen);
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('pagehide', stop);
});
</script>

<template>
  <div class="tt-root tt-child-stage flex min-h-dvh flex-col bg-paper text-ink">
    <StageTopBar
      :turn-label="`第 ${props.lesson.turn + 1} 轮 · ${speakerSeat}号主讲`"
      :timer-text="remaining"
      :paused="props.lesson.phase === 'paused'"
      :can-rotate="props.lesson.phase !== 'paused'"
      show-teacher-cue
      show-help
      show-fullscreen
      :fullscreen="fullscreen"
      :fullscreen-error="expandError"
      :busy="props.busy"
      @rotate="handleCommand('rotate')"
      @toggle-pause="handleCommand(props.lesson.phase === 'paused' ? 'resume' : 'pause')"
      @open-teacher-cue="cueOpen = true"
      @open-help="
        help = !help;
        stop();
      "
      @toggle-fullscreen="toggleFullscreen"
      @open-lock="unlockOpen = true"
    />

    <main
      class="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-4 py-6 sm:px-6 sm:py-8"
    >
      <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>
      <UiAlert v-if="expandError" tone="info">浏览器未允许系统全屏，已铺满阅读窗口。</UiAlert>
      <UiAlert v-if="remaining === '00:00'" tone="warning">
        时间到了，请老师带大家完成最后的分享。
      </UiAlert>

      <ClassroomRestCard
        v-if="help"
        title="歇一歇，请伙伴或老师来帮忙。"
        message="用左右方向键翻页，点画线的词看例句。按 Esc 返回绘本。"
      >
        <template #actions>
          <UiButton variant="primary" size="child" @click="help = false">
            准备好了，继续吧
          </UiButton>
        </template>
      </ClassroomRestCard>

      <!-- Storybook mode -->
      <template v-else-if="props.book">
        <OrgGameArena
          v-if="games"
          :book="props.book"
          :size="props.lesson.size"
          :starting-turn="props.lesson.turn"
          @finish="switchMode(false)"
          @progress="gamesCompleted = Math.max(gamesCompleted, $event)"
        />

        <StorySpread
          v-else
          :mode="line ? 'page' : 'cover'"
          :image-url="illustration"
          :image-alt="props.book.titleZh + ' · 故事插图'"
          :bookmark="page < 0 ? '封面' : String(page + 1)"
          :eyebrow="
            line
              ? `第 ${page + 1} / ${props.book.lines.length} 页`
              : `我们的小绘本 · ${props.book.lines.length} 页`
          "
          :title-en="props.book.title"
          :title-zh="props.book.titleZh"
          :culture="props.book.culture"
          :sentence-en="line?.en"
          :sentence-zh="line?.zh"
          :parts="parts"
          :active-word="word"
          :show-chinese="chinese"
          :can-toggle-chinese="Boolean(line)"
          :playing="active"
          @select-word="(w) => (word = word === w ? '' : w)"
          @toggle-chinese="chinese = !chinese"
          @image-error="(src) => broken.add(src)"
        >
          <template v-if="!line">
            <div>
              <UiButton variant="primary" size="child" @click="turn(0)">
                <span>开始阅读</span>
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
              <p lang="en" class="mt-1 font-display font-bold text-ink-muted">{{ card.example }}</p>
            </div>
            <p v-else-if="parts.some((p) => p.card)" class="text-xs text-ink-muted">
              点画线的词，看看它的意思和例句。
            </p>
          </template>

          <template #controls>
            <div class="flex flex-wrap items-center gap-2.5 pt-1">
              <UiButton variant="primary" size="lg" @click="active ? stop() : read()">
                <UiIcon :name="active ? 'stop' : 'play'" :size="18" />
                <span>{{ active ? '停止' : '听读' }}</span>
              </UiButton>
              <UiButton
                variant="secondary"
                size="md"
                :pressed="slow"
                @click="
                  slow = !slow;
                  if (active) read();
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
              这台设备暂时不能朗读，请老师带大家读一遍。
            </UiAlert>
          </template>
        </StorySpread>

        <nav
          v-if="games || line"
          aria-label="绘本翻页"
          class="flex flex-wrap items-center justify-between gap-3 pt-1"
        >
          <UiButton v-if="games" variant="secondary" size="lg" @click="switchMode(false)">
            <UiIcon name="chevron-left" :size="18" />
            <span>回到绘本</span>
          </UiButton>
          <template v-else>
            <UiButton variant="secondary" size="lg" @click="turn(page - 1)">
              <UiIcon name="chevron-left" :size="18" />
              <span>{{ page === 0 ? '封面' : '上一页' }}</span>
            </UiButton>
            <div class="flex items-center gap-1.5" aria-hidden="true">
              <i
                v-for="n in props.book.lines.length"
                :key="n"
                :class="[
                  'h-2.5 rounded-full transition-all',
                  n === page + 1 ? 'w-7 bg-forest' : 'w-2.5 bg-border-strong/40',
                ]"
              />
            </div>
            <UiButton
              variant="primary"
              size="lg"
              @click="isLast ? switchMode(true) : turn(page + 1)"
            >
              <span>{{ isLast ? '合作游戏' : '下一页' }}</span>
              <UiIcon name="arrow-right" :size="18" />
            </UiButton>
          </template>
        </nav>
      </template>

      <!-- Plan-only fallback discussion stage -->
      <UiCard
        v-else-if="currentStep"
        variant="elevated"
        padding="lg"
        class="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-6 md:grid-cols-12"
      >
        <div class="hidden justify-center md:col-span-4 md:flex">
          <img src="/telli.svg" width="180" height="180" alt="" />
        </div>
        <div class="space-y-4 md:col-span-8">
          <UiBadge tone="warm" dot>
            {{ currentStep.title }} · {{ currentStep.minutes }} 分钟
          </UiBadge>
          <h1
            data-title
            tabindex="-1"
            class="font-serif text-2xl font-bold leading-snug text-ink sm:text-3xl"
          >
            {{ currentStep.prompt }}
          </h1>
          <p class="text-base text-ink-muted">{{ currentStep.action }}</p>
          <div class="flex flex-wrap items-center gap-2.5 pt-2">
            <UiButton variant="secondary" :disabled="stepIndex <= 0" @click="stepIndex--">
              上一环节
            </UiButton>
            <UiButton
              variant="warm"
              :disabled="props.busy || props.lesson.phase === 'paused'"
              @click="handleCommand('rotate')"
            >
              轮换角色
            </UiButton>
            <UiButton
              variant="primary"
              :disabled="stepIndex + 1 >= (props.lesson.steps?.length ?? 0)"
              @click="stepIndex++"
            >
              下一环节
            </UiButton>
          </div>
        </div>
      </UiCard>
    </main>

    <TeacherCueDrawer
      :open="cueOpen"
      :steps="props.lesson.steps ?? []"
      :current-step-index="stepIndex"
      :seats="seats"
      :turn="props.lesson.turn"
      :remaining="remaining"
      :paused="props.lesson.phase === 'paused'"
      :busy="props.busy"
      @close="cueOpen = false"
      @select-step="(i) => (stepIndex = i)"
      @rotate="handleCommand('rotate')"
      @toggle-pause="handleCommand(props.lesson.phase === 'paused' ? 'resume' : 'pause')"
      @refresh="handleCommand('refresh')"
    />

    <AdultUnlockModal
      :open="unlockOpen"
      :busy="props.busy"
      :error="props.error"
      @close="unlockOpen = false"
      @submit="handleFinish"
    />
  </div>
</template>
