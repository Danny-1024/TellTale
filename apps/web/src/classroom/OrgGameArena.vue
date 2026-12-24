<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import type { GradeBand, LessonData, PlanDuration, StoryBook } from '@telltale/contracts';
import { rolesFor } from './rounds';
import { createNarrator } from './narration';
import { games, gamePlan, titles, makeGame, helpFor, type Game, type Word } from './gameDeck';
import { UiAlert, UiButton, UiCard } from '../ui';

const props = withDefaults(
  defineProps<{
    book: StoryBook;
    lesson?: LessonData | undefined;
    size: number;
    startingTurn: number;
    minutes?: PlanDuration;
    gradeBand?: GradeBand;
    paused?: boolean;
  }>(),
  { lesson: undefined, minutes: 25, gradeBand: '3-4', paused: false },
);
const emit = defineEmits<{ finish: []; progress: [value: number]; played: [name: string] }>();

const queue = ref(gamePlan(props.minutes, props.gradeBand));
const roundIndex = ref(0);
const turn = ref(0);
const attempt = ref(0);
const round = computed(() => queue.value[roundIndex.value]!);
const kind = computed(() => round.value.kind);
const done = ref(false);
const correct = ref(false);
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
const completed = computed(() => roundIndex.value + Number(done.value));
const group = computed(() => props.startingTurn + turn.value);
const seats = computed(() => rolesFor(props.size, group.value));
// Keep the same shuffle during retries, pauses and role changes.
const seed = ref(0);
const puzzle = computed(() =>
  makeGame(props.book, props.lesson, round.value, props.gradeBand, seed.value),
);
const speaker = createNarrator();
const picture = computed(() => kind.value === 'hunt' || kind.value === 'listen');
const pictureReady = computed(() =>
  puzzle.value?.choices.every((w) => w.image && !missingArt.value.includes(w.image)),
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

function stopVoice() {
  speaker.stop();
}
function play() {
  const p = puzzle.value;
  if (!p || props.paused) return;
  heard.value = true;
  const command = kind.value === 'command';
  speaker.play(command ? p.command : p.word.en, command ? undefined : p.word.audio, false, (ok) => {
    missingVoice.value = !ok;
  });
}

function clear() {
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
  if (!correct.value || props.paused) return;
  if (done.value) {
    if (roundIndex.value + 1 === queue.value.length) {
      emit('finish');
      return;
    }
    roundIndex.value++;
    attempt.value = 0;
    done.value = false;
  } else attempt.value++;
  clear();
}
function extraRound() {
  const nextGame =
    games.find((g) => !queue.value.some((r) => r.kind === g)) ??
    games[queue.value.length % games.length]!;
  queue.value.push({ kind: nextGame, count: 2 });
  changing.value = false;
  notice.value = '已在最后加入「' + titles[nextGame] + '」。';
  problem.value = false;
}
defineExpose({ extraRound });

function swap(to: Game) {
  if (done.value || attempt.value || solved.value.length || correct.value) return;
  queue.value[roundIndex.value] = { kind: to, count: round.value.count };
  clear();
}
function retry(text: string) {
  problem.value = true;
  notice.value = text;
}
function accept() {
  if (correct.value || props.paused) return;
  problem.value = false;
  if (!multi.value || solved.value.length === count.value) stopVoice();
  turn.value++;
  if (multi.value && solved.value.length < count.value) {
    notice.value = '找到了，换下一位伙伴！';
    return;
  }
  correct.value = true;
  done.value = multi.value || attempt.value + 1 === count.value;
  if (done.value) {
    emit('played', titles[kind.value]);
    emit('progress', roundIndex.value + 1);
  }
  notice.value = done.value
    ? '拼图 +1！我们一起完成了这一轮。'
    : '答对啦！和伙伴一起把答案说一遍。';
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
  if (picks.value.length === 2) {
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
  if (p.letters[i] !== p.word.en.toLowerCase()[picks.value.length]) {
    retry('试试另一个字母。');
    return;
  }
  picks.value.push(i);
  notice.value = '';
  problem.value = false;
  if (picks.value.length === p.letters.length) accept();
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
        <span>合作闯关 {{ roundIndex + 1 }} / {{ queue.length }}</span>
        <span
          class="puzzle"
          role="img"
          :aria-label="'拼图已收集 ' + completed + ' 块，共 ' + queue.length + ' 块'"
        >
          <span
            v-for="i in queue.length"
            :key="i"
            :style="{
              backgroundPosition: ((i - 1) * 100) / (queue.length - 1) + '% center',
              backgroundSize: queue.length * 100 + '% 100%',
            }"
            :class="{ locked: i > completed }"
          />
        </span>
      </div>
      <UiButton
        v-if="!attempt && !correct && !solved.length"
        size="sm"
        :pressed="changing"
        :disabled="paused"
        @click="changing = !changing"
        >{{ changing ? '收起玩法' : '换个玩法' }}</UiButton
      >
    </div>
    <div v-if="changing && !paused" class="grid grid-cols-2 gap-2 py-4 sm:grid-cols-3">
      <UiButton
        v-for="g in games"
        :key="g"
        :pressed="kind === g"
        :disabled="paused"
        @click="swap(g)"
        >{{ titles[g] }}</UiButton
      >
    </div>
    <template v-if="puzzle">
      <div v-if="paused" class="py-10">已暂停，等伙伴们准备好再继续。</div>
      <div v-else class="mt-3 flex flex-col items-center gap-4">
        <h2 aria-live="polite" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ titles[kind] }}
          <span class="text-base text-ink-muted"
            >{{ multi ? Math.min(count, solved.length + 1) : attempt + 1 }} / {{ count }}</span
          >
        </h2>
        <div v-if="!correct" class="flex flex-wrap justify-center gap-2">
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
        <p v-if="size > 5 && !correct" class="text-sm text-ink-muted">
          各组同时商量，请第 {{ (group % Math.ceil(size / 5)) + 1 }} 组的主讲操作屏幕。
        </p>
        <p v-if="size < 3 && !correct" class="text-sm text-ink-muted">
          老师可以加入小队，和孩子轮流操作。
        </p>
        <p v-if="!correct" class="text-base text-ink-muted">{{ prompts[kind] }}</p>
        <template v-if="!correct">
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
            <template v-if="kind === 'listen' || kind === 'hunt'">
              <UiButton variant="warm" size="child" @click="play">{{
                heard ? '再听一次' : '听听这个词'
              }}</UiButton>
              <p v-if="missingVoice">
                请老师带读 <span lang="en">{{ puzzle.word.en }}</span>
              </p>
              <p v-if="!pictureReady" class="text-sm text-ink-muted">
                这组没有完整词图，改用中文线索。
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
                :disabled="kind === 'listen' && !heard"
                @click="choose(w)"
              >
                <template v-if="picture && pictureReady">
                  <img
                    :src="w.image"
                    :alt="w.zh"
                    class="mx-auto aspect-square w-full rounded-lg object-contain"
                    @error="miss(w.image!)"
                  />
                  {{ hints ? w.zh : i + 1 + ' 号图' }}
                </template>
                <span v-else-if="picture">{{ w.zh }}</span>
                <span v-else lang="en">{{ w.en }}</span>
              </button>
            </div>
          </template>
          <template v-if="kind !== 'mime' || reveal">
            <UiButton variant="ghost" size="sm" :pressed="hints" @click="hints = !hints">{{
              hints ? '收起提示' : '给我一点提示'
            }}</UiButton>
            <p v-if="hints" class="rounded-xl bg-mint p-3 text-base font-bold">
              {{ helpFor(kind, puzzle) }}
            </p>
          </template>
        </template>
        <template v-else>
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
          <img
            v-if="done && completed === queue.length"
            src="/telli.svg"
            alt="全组已拼出小伙伴"
            width="110"
            height="110"
          />
        </template>
        <div aria-live="polite" class="max-w-lg">
          <UiAlert v-if="notice" :tone="problem ? 'warning' : 'success'">{{ notice }}</UiAlert>
        </div>
        <div v-if="correct" class="flex flex-wrap justify-center gap-3">
          <UiButton v-if="done && completed === queue.length" size="child" @click="extraRound"
            >再玩一轮</UiButton
          >
          <UiButton variant="primary" size="child" @click="next">{{
            done
              ? completed === queue.length
                ? '进入小小剧场'
                : '下一轮 · 换角色'
              : '下一题 · 换角色'
          }}</UiButton>
        </div>
      </div>
    </template>
    <div v-else class="py-8">
      <p>这节课没有可用词卡，请伙伴们用动作演出最喜欢的情节。</p>
      <UiButton :disabled="paused" @click="emit('finish')">进入小小剧场</UiButton>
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
  gap: 1px;
  max-width: 155px;
  width: 80px;
  height: 48px;
}
.puzzle span {
  background: url(/telli.svg) no-repeat;
  flex: 1;
  border-radius: 4px;
}
.puzzle .locked {
  background: var(--color-surface-subtle);
  border: 1px dashed var(--color-border);
}
</style>
