<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import type { GradeBand, LessonData, PlanDuration, StoryBook } from '@telltale/contracts';
import { rolesFor } from './rounds';
import { createNarrator } from './narration';
import { classroomSfx } from './soundEffects';
import {
  games,
  gamePlan,
  titles,
  makeGame,
  helpFor,
  emptyQuiz,
  type QuizStats,
  type Game,
  type Word,
} from './gameDeck';
import { UiAlert, UiButton, UiCard } from '../ui';

const props = withDefaults(
  defineProps<{
    book: StoryBook;
    lesson?: LessonData | undefined;
    size: number;
    coverImage?: string;
    startingTurn: number;
    minutes?: PlanDuration;
    gradeBand?: GradeBand;
    paused?: boolean;
    speechEnabled?: boolean;
    resolveAudio?:
      | ((line: { en: string; audioUrl?: string | undefined }) => Promise<string | undefined>)
      | undefined;
  }>(),
  {
    lesson: undefined,
    coverImage: '',
    minutes: 25,
    gradeBand: '3-4',
    paused: false,
    speechEnabled: false,
    resolveAudio: undefined,
  },
);
const emit = defineEmits<{
  stats: [value: QuizStats];
  finish: [];
  progress: [value: number];
  played: [name: string];
}>();

const questions = gamePlan(props.minutes, props.gradeBand);
const roundIndex = ref(0);
const practice = ref<Game | null>(null);
const stats = ref(emptyQuiz());
const pieces = ref<number[]>([]);
const round = computed(() =>
  practice.value ? { kind: practice.value, count: 3 } : questions[roundIndex.value]!,
);
const kind = computed(() => round.value.kind);
const skipped = ref(false);
const correct = ref(false);
const done = computed(() => correct.value || skipped.value);
const last = computed(() => roundIndex.value === questions.length - 1);
const failedCover = ref(false);
const cover = computed(() =>
  failedCover.value
    ? '/valley.svg'
    : props.coverImage || props.lesson?.coverIllustration || '/valley.svg',
);
const notice = ref('');
const problem = ref(false);
const hints = ref(false);
const reveal = ref(false);
const chosen = ref('');
const picks = ref<number[]>([]);
const solved = ref<number[]>([]);
const heard = ref(false);
const missingVoice = ref(false);
const missingArt = ref<string[]>([]);
const changing = ref(false);
const turn = computed(() => roundIndex.value + (practice.value ? stats.value.extras + 1 : 0));
const group = computed(() => props.startingTurn + turn.value + solved.value.length);
const seats = computed(() => rolesFor(props.size, group.value));
// Keep the same card order during retries, pauses, and partial matches.
const seed = ref(0);
const puzzle = computed(() =>
  makeGame(props.book, props.lesson, round.value, props.gradeBand, seed.value),
);
const speaker = createNarrator();
const picture = computed(() => kind.value === 'hunt' || kind.value === 'listen');
const pictureReady = computed(
  () =>
    puzzle.value?.choices.every((w) => w.image && !missingArt.value.includes(w.image)) &&
    new Set(puzzle.value.choices.map((w) => w.image)).size === puzzle.value.choices.length,
);
const title = computed(() =>
  picture.value && !pictureReady.value
    ? kind.value === 'listen'
      ? '中选英'
      : '英选中'
    : titles[kind.value],
);
const multi = computed(() => ['pair', 'memory', 'order'].includes(kind.value));
const count = computed(() => {
  const p = puzzle.value;
  if (!p) return 0;
  if (kind.value === 'order') return p.frames.length;
  if (multi.value) return p.pairs.length;
  return round.value.count;
});
const prompts: Record<Game, string> = {
  hunt: '一起读出这个词。先用手指找一找，再让主讲点出来。',
  listen: '先听两遍。一个人指，另一个人点，大家一起说出这个词。',
  pair: '一位伙伴点英文，另一位点对应的中文。',
  memory: '轮流翻两张牌，找到意思相同的中英文搭档。',
  gap: '先读原句，想想哪个词躲起来了。',
  spell: '先说出这个词，再轮流点字母，把它拼出来。',
  order: '大家先商量，再按故事里的先后顺序选出每一幕。',
  clue: '根据线索找词。先猜一猜，再请一位伙伴说出理由。',
  truth: '这张双语词卡的意思对吗？先一起用手势表态。',
  command: '一位伙伴播放指令，其他人用动作回答。做完一起核对。',
  mime: '表演者悄悄看词，藏好后用动作提示伙伴，不说出答案。',
  relay: '主讲读开头，每位伙伴接一个词，最后一起把整句读出来。',
};

let playSeq = 0;
function stopVoice() {
  playSeq++;
  speaker.stop();
}
async function play() {
  const p = puzzle.value;
  if (!p || props.paused) return;
  stopVoice();
  const seq = playSeq;
  heard.value = true;
  const command = kind.value === 'command';
  const text = command ? p.command : p.word.en;
  let url: string | undefined = command ? undefined : p.word.audio;
  if (!url && props.speechEnabled && props.resolveAudio) {
    url = await props.resolveAudio({ en: text, audioUrl: url });
    if (seq !== playSeq || props.paused) return;
  }
  speaker.play(text, url, false, (ok) => {
    if (seq === playSeq) missingVoice.value = !ok;
  });
}

let wrong = false;
let awaitingRetry = false;
function updateStats() {
  emit('stats', { ...stats.value });
}
function hint() {
  hints.value = !hints.value;
  if (!practice.value && hints.value) {
    stats.value.hints++;
    updateStats();
  }
}
function clear() {
  skipped.value = false;
  wrong = awaitingRetry = false;
  stopVoice();
  picks.value = [];
  solved.value = [];
  chosen.value = '';
  notice.value = '';
  correct.value =
    problem.value =
    heard.value =
    missingVoice.value =
    reveal.value =
    hints.value =
    changing.value =
      false;
  seed.value = turn.value;
}
function next() {
  if (!done.value || props.paused) return;
  if (last.value) {
    stopVoice();
    emit('finish');
    return;
  }
  roundIndex.value++;
  clear();
}
function extraRound() {
  if (props.paused) return;
  if (!last.value || !done.value) {
    notice.value = practice.value
      ? '完成当前加练后可以再选一项。'
      : '三题结束后，可以自由选择加练。';
    problem.value = false;
    return;
  }
  changing.value = !changing.value;
}
defineExpose({ extraRound });

function swap(to: Game) {
  if (!last.value || !done.value || props.paused) return;
  practice.value = to;
  clear();
}
function skip() {
  if (done.value || props.paused) return;
  stopVoice();
  skipped.value = true;
  problem.value = false;
  if (!practice.value) {
    stats.value.skipped++;
    updateStats();
    emit('progress', roundIndex.value + 1);
  }
  notice.value = practice.value ? '本次加练已跳过。' : '已跳过，稍后可以和伙伴复习。';
}
function skipAll() {
  if (!practice.value) {
    stats.value.skipped = questions.length - stats.value.completed;
    updateStats();
  }
  emit('finish');
}
function attempt() {
  if (awaitingRetry && !practice.value) {
    stats.value.retries++;
    updateStats();
  }
  awaitingRetry = false;
}
function retry(text: string) {
  attempt();
  wrong = awaitingRetry = true;
  problem.value = true;
  notice.value = text;
  classroomSfx.play('retry');
}
function accept() {
  if (done.value || props.paused) return;
  attempt();
  problem.value = false;
  if (multi.value && solved.value.length < count.value) {
    notice.value = '找到了，换下一位伙伴！';
    classroomSfx.play('step');
    return;
  }
  stopVoice();
  correct.value = true;
  if (practice.value) {
    stats.value.extras++;
    notice.value = '完成加练！这次练习单独记录。';
    classroomSfx.play('correct');
  } else {
    pieces.value.push(roundIndex.value + 1);
    stats.value.completed++;
    if (!wrong) stats.value.firstCorrect++;
    emit('played', title.value);
    emit('progress', roundIndex.value + 1);
    const allDone = pieces.value.length === 3;
    notice.value = allDone ? '拼好了！这是我们今天一起读的故事。' : '拼图 +1！和伙伴一起读一遍。';
    classroomSfx.play(allDone ? 'celebrate' : 'correct');
  }
  updateStats();
}
function match(i: number) {
  const card = puzzle.value!.pairs[i]!;
  if (card.en !== chosen.value) {
    retry('这两个词意思不一样，换一张试试。');
    return;
  }
  chosen.value = '';
  solved.value.push(i);
  accept();
}
function flip(i: number) {
  const deck = puzzle.value!.deck;
  if (picks.value.length >= 2 || picks.value.includes(i)) return;
  picks.value.push(i);
  if (picks.value.length === 1) {
    classroomSfx.play('tap');
  } else if (picks.value.length === 2) {
    const item = deck[i]!;
    if (deck[picks.value[0]!]!.pair !== item.pair) {
      retry('不是同一组，记住它们的位置再翻一次。');
    } else {
      solved.value.push(item.pair);
      picks.value = [];
      accept();
    }
  }
}
function selectFrame(i: number) {
  if (i !== solved.value.length) {
    retry('再想想，这一幕之前还发生了什么？');
    return;
  }
  solved.value.push(i);
  accept();
}
function letter(i: number) {
  const p = puzzle.value!;
  if (p.letters[i] !== [...p.word.en.toLowerCase()][picks.value.length]) {
    retry('试试另一个字母。');
    return;
  }
  picks.value.push(i);
  notice.value = '';
  problem.value = false;
  if (picks.value.length === p.letters.length) accept();
  else classroomSfx.play('tap');
}
function choose(word: Word) {
  if (word === puzzle.value!.word) {
    accept();
    return;
  }
  retry('再听伙伴讲一次，看看提示。');
}
function checkTruth(answer: boolean) {
  if (answer === puzzle.value!.truth) {
    accept();
    return;
  }
  retry('回到这个词的例句，想想它在故事里的意思。');
}
function miss(image: string) {
  missingArt.value.push(image);
}
watch(
  () => props.paused,
  (paused) => {
    if (paused) stopVoice();
  },
);
onBeforeUnmount(stopVoice);
</script>

<template>
  <UiCard variant="elevated" class="arena mx-auto w-full max-w-3xl text-center">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-sm font-bold text-forest">
        <span>{{ practice ? '自由加练 · 单独记录' : '第 ' + (roundIndex + 1) + ' 题 / 3' }}</span>
        <span
          class="puzzle"
          role="img"
          :aria-label="'封面拼图已收集 ' + pieces.length + ' 块，共 3 块'"
        >
          <img :src="cover" alt="" @error="failedCover = true" />
          <span v-for="i in 3" :key="i" :class="{ locked: !pieces.includes(i) }" />
        </span>
      </div>
      <UiButton v-if="!done && puzzle" :disabled="paused" variant="ghost" size="sm" @click="skip">{{
        practice ? '结束加练' : '跳过本题'
      }}</UiButton>
      <UiButton
        v-if="last && done"
        size="sm"
        :pressed="changing"
        :disabled="paused"
        @click="extraRound"
        >{{ changing ? '收起玩法' : '自由加练' }}</UiButton
      >
    </div>
    <div v-if="changing && !paused" class="grid grid-cols-2 gap-2 py-4 sm:grid-cols-3">
      <UiButton v-for="g in games" :key="g" :disabled="paused" @click="swap(g)">{{
        titles[g]
      }}</UiButton>
    </div>
    <template v-if="puzzle">
      <div v-if="paused" class="py-10">已暂停，等伙伴们准备好再继续。</div>
      <div v-else class="mt-3 flex flex-col items-center gap-4">
        <h2 aria-live="polite" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ title }}
          <span v-if="multi && !skipped" class="text-base text-ink-muted">
            {{ solved.length }} / {{ count }} {{ kind === 'order' ? '幕' : '组' }}
          </span>
        </h2>
        <div v-if="!done" class="flex flex-wrap justify-center gap-2">
          <span
            v-for="(role, i) in seats"
            :key="i"
            class="rounded-full px-3 py-1 text-sm font-bold"
            :class="
              role.endsWith('主讲') ? 'bg-terracotta-soft text-terracotta-deep' : 'bg-mint text-ink'
            "
            >{{ i + 1 }} 号 · {{ role }}</span
          >
        </div>
        <p v-if="size > 5 && !done" class="text-sm text-ink-muted">
          各组同时商量，请第 {{ (group % Math.ceil(size / 5)) + 1 }} 组的主讲操作屏幕。
        </p>
        <p v-if="size < 3 && !done" class="text-sm text-ink-muted">
          老师可以加入小队，和孩子轮流操作。
        </p>
        <p v-if="!done" class="text-base text-ink-muted">
          {{
            picture && !pictureReady
              ? kind === 'listen'
                ? '读中文，选出对应的英文单词。'
                : '读英文，选出对应的中文意思。'
              : prompts[kind]
          }}
        </p>
        <template v-if="!done">
          <div v-if="kind === 'pair'" class="grid w-full max-w-md grid-cols-2 gap-3">
            <div class="flex flex-col gap-2">
              <UiButton
                v-for="(w, i) in puzzle.pairs"
                :key="w.en"
                :disabled="solved.includes(i)"
                :pressed="chosen === w.en"
                size="child"
                @click="
                  chosen = w.en;
                  classroomSfx.play('tap');
                  notice = '';
                "
              >
                <span lang="en">{{ w.en }} {{ solved.includes(i) ? '✓' : '' }}</span>
              </UiButton>
            </div>
            <div class="flex flex-col gap-2">
              <UiButton
                v-for="w in puzzle.meanings"
                :key="w.en"
                :disabled="!chosen || solved.includes(puzzle.pairs.indexOf(w))"
                variant="warm"
                size="child"
                @click="match(puzzle.pairs.indexOf(w))"
                >{{ w.zh }}</UiButton
              >
            </div>
          </div>
          <template v-else-if="kind === 'memory'">
            <div
              class="grid w-full max-w-md gap-2"
              :class="puzzle.deck.length === 6 ? 'grid-cols-3' : 'grid-cols-2'"
            >
              <UiButton
                v-for="(tile, i) in puzzle.deck"
                :key="i"
                class="min-h-20"
                size="child"
                :pressed="picks.includes(i)"
                :disabled="solved.includes(tile.pair) || picks.includes(i) || picks.length === 2"
                @click="flip(i)"
              >
                <span v-if="picks.includes(i) || solved.includes(tile.pair)" :lang="tile.lang"
                  >{{ tile.text }} {{ solved.includes(tile.pair) ? '✓' : '' }}</span
                >
                <span v-else>{{ i + 1 }} 号牌</span>
              </UiButton>
            </div>
            <UiButton
              v-if="picks.length === 2"
              variant="primary"
              @click="
                picks = [];
                notice = '';
              "
              >盖上再翻</UiButton
            >
          </template>
          <div v-else-if="kind === 'order'" class="grid w-full gap-3">
            <button
              v-for="f in puzzle.frames"
              :key="f.position"
              class="flex min-h-16 items-center gap-3 rounded-xl border border-border p-3 text-left font-bold hover:bg-mint disabled:bg-mint"
              :disabled="solved.includes(f.position)"
              @click="selectFrame(f.position)"
            >
              <img
                v-if="f.image && !missingArt.includes(f.image)"
                :src="f.image"
                alt=""
                class="h-16 w-16 rounded-xl object-contain"
                @error="miss(f.image)"
              />
              <span
                ><span v-if="solved.includes(f.position)">{{ f.position + 1 }} ✓ </span
                ><span lang="en">{{ f.en }}</span
                ><small v-if="gradeBand === '1-2' || hints" class="block">{{ f.zh }}</small></span
              >
            </button>
          </div>
          <template v-else-if="kind === 'spell'">
            <p class="text-lg font-bold">{{ puzzle.word.zh }}</p>
            <p class="flex flex-wrap justify-center gap-1" lang="en" aria-live="polite">
              <span
                v-for="i in puzzle.letters.length"
                :key="i"
                class="font-display border-b-2 border-forest px-2 text-2xl font-bold"
                >{{ i <= picks.length ? puzzle.letters[picks[i - 1]!] : '·' }}</span
              >
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              <UiButton
                v-for="(piece, i) in puzzle.letters"
                :key="i"
                size="child"
                :disabled="picks.includes(i)"
                @click="letter(i)"
                >{{ piece === ' ' ? '空格' : piece }}</UiButton
              >
            </div>
          </template>
          <template v-else-if="kind === 'truth'">
            <p class="prompt">
              <span lang="en">{{ puzzle.word.en }}</span> · {{ puzzle.assertion }}
            </p>
            <div class="flex gap-4">
              <UiButton size="child" @click="checkTruth(true)">对得上</UiButton>
              <UiButton size="child" @click="checkTruth(false)">不对哦</UiButton>
            </div>
          </template>
          <template v-else-if="kind === 'command'">
            <UiButton variant="warm" size="child" @click="play">听动作指令</UiButton>
            <p v-if="heard" class="prompt" lang="en">{{ puzzle.command }}</p>
            <p v-if="missingVoice">请主讲读出指令。</p>
            <p v-if="reveal">{{ puzzle.action }}</p>
            <UiButton
              v-if="heard"
              variant="primary"
              size="child"
              @click="reveal ? accept() : (reveal = true)"
              >{{ reveal ? '已一起核对动作' : '做完了，核对指令' }}</UiButton
            >
          </template>
          <template v-else-if="kind === 'relay'">
            <p aria-live="polite" lang="en" class="prompt">
              {{ puzzle.tokens.slice(0, picks.length + 1).join(' ') }}
              {{ picks.length + 1 < puzzle.tokens.length ? '…' : '' }}
            </p>
            <p>{{ puzzle.translation }}</p>
            <UiButton
              v-if="picks.length + 1 < puzzle.tokens.length"
              size="child"
              @click="picks.push(picks.length)"
              >换到 {{ ((group + picks.length + 1) % size) + 1 }} 号，揭晓下一个词</UiButton
            >
            <UiButton v-else size="child" variant="primary" @click="accept"
              >全组已接读整句</UiButton
            >
          </template>
          <template v-else>
            <p v-if="kind === 'hunt'" lang="en" class="prompt">Find “{{ puzzle.word.en }}”</p>
            <p v-if="kind === 'listen' && !pictureReady" class="prompt">{{ puzzle.word.zh }}</p>
            <template v-if="picture && pictureReady">
              <UiButton variant="warm" size="child" @click="play">{{
                heard ? '再听一次' : '听听这个词'
              }}</UiButton>
              <p v-if="missingVoice">
                请老师带读 <span lang="en">{{ puzzle.word.en }}</span>
              </p>
            </template>
            <template v-if="kind === 'gap'">
              <p lang="en" class="prompt">{{ puzzle.word.blank }}</p>
              <p>{{ puzzle.word.translation }}</p>
            </template>
            <template v-if="kind === 'clue'">
              <p class="rounded-xl bg-mint p-4">
                线索一 · 这个词藏在「{{ puzzle.word.translation }}」里。
              </p>
              <UiButton v-if="!reveal" size="child" @click="reveal = true">再找一条线索</UiButton>
              <p v-else class="rounded-xl bg-terracotta-soft p-4">
                线索二 · 共 {{ puzzle.word.en.length }} 个字符，最后一个是
                {{ puzzle.word.en.at(-1) }}。
              </p>
            </template>
            <template v-if="kind === 'mime' && !reveal">
              <p v-if="heard" class="prompt">{{ puzzle.word.en }} · {{ puzzle.word.zh }}</p>
              <UiButton v-if="!heard" variant="warm" size="child" @click="heard = true"
                >请伙伴转身，表演者看词</UiButton
              >
              <UiButton v-else variant="primary" size="child" @click="reveal = true"
                >藏好词，开始猜</UiButton
              >
            </template>
            <div
              v-if="kind !== 'mime' || reveal"
              class="flex w-full flex-wrap justify-center gap-2"
            >
              <button
                v-for="(w, i) in puzzle.choices"
                :key="w.en"
                class="option"
                :class="{ 'with-image': picture && pictureReady }"
                :disabled="kind === 'listen' && pictureReady && !heard"
                @click="choose(w)"
              >
                <template v-if="picture && pictureReady">
                  <img
                    :src="w.image"
                    :alt="w.zh"
                    class="mx-auto aspect-square w-full rounded-lg object-contain"
                    @error="miss(w.image!)"
                  />
                  {{ hints || w.image?.startsWith('/playground/') ? w.zh : i + 1 + ' 号图' }}
                </template>
                <span v-else-if="kind === 'hunt'">{{ w.zh }}</span>
                <span v-else lang="en">{{ w.en }}</span>
              </button>
            </div>
          </template>
          <template v-if="kind !== 'mime' || reveal">
            <UiButton variant="ghost" size="sm" :pressed="hints" @click="hint">{{
              hints ? '收起提示' : '给我一点提示'
            }}</UiButton>
            <p v-if="hints" class="rounded-xl bg-mint p-3 text-base font-bold">
              {{ helpFor(kind, puzzle) }}
            </p>
          </template>
        </template>
        <template v-else-if="correct">
          <p v-if="kind === 'order'" class="text-lg" lang="en">
            {{
              [...puzzle.frames]
                .sort((a, b) => a.position - b.position)
                .map((f) => f.en)
                .join(' ')
            }}
          </p>
          <p v-else-if="multi" class="text-lg">
            {{ puzzle.pairs.map((w) => w.en + ' · ' + w.zh).join(' / ') }}
          </p>
          <p v-else-if="kind === 'relay'" class="prompt" lang="en">{{ puzzle.original }}</p>
          <p v-else class="prompt">{{ puzzle.word.en }} · {{ puzzle.word.zh }}</p>
          <p v-if="kind === 'gap'" lang="en">{{ puzzle.word.example }}</p>
        </template>
        <img
          v-if="last && done && pieces.length === 3"
          :src="cover"
          :alt="book.titleZh + ' · 拼好的封面'"
          class="max-h-44 w-full rounded-xl object-contain"
        />
        <div aria-live="polite" class="max-w-lg">
          <UiAlert v-if="notice" :tone="problem ? 'warning' : 'success'">{{ notice }}</UiAlert>
        </div>
        <UiButton v-if="done" variant="primary" size="child" @click="next">{{
          last ? '进入保存绘本' : '下一题 · 换角色'
        }}</UiButton>
      </div>
    </template>
    <div v-else class="py-8">
      <p>这节课没有可用词卡，请伙伴们用动作演出最喜欢的情节。</p>
      <UiButton :disabled="paused" @click="skipAll">跳过测验，进入保存绘本</UiButton>
    </div>
  </UiCard>
</template>
<style scoped>
.arena :deep(button) {
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.3;
}
.prompt {
  font: 700 clamp(1.35rem, 3vw, 1.9rem)/1.45 var(--font-display);
  overflow-wrap: anywhere;
}
.option {
  min-width: 85px;
  padding: 0.75rem 1rem;
  border-radius: 1rem;
  border: 2px solid var(--color-border);
  background: var(--color-surface);
  font-size: 1.25rem;
  font-weight: bold;
  cursor: pointer;
}
.option:disabled {
  opacity: 0.5;
  cursor: default;
}
.option:hover:enabled {
  background: var(--color-mint);
  border-color: var(--color-forest);
}
.with-image {
  width: clamp(88px, 30%, 154px);
  padding: 0.5rem;
  font-size: 1rem;
}
.puzzle {
  display: inline-flex;
  position: relative;
  width: 90px;
  height: 54px;
  border-radius: 8px;
  overflow: hidden;
}
.puzzle img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.puzzle span {
  position: relative;
  flex: 1;
}
.puzzle .locked {
  background: var(--color-surface-subtle);
  border: 1px dashed var(--color-border);
}
</style>
