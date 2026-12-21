<script setup lang="ts">
import { computed, ref } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import { rolesFor, rounds } from '../pages/teach/reader/rounds';
import { UiAlert, UiBadge, UiButton, UiCard } from '../ui';

const props = defineProps<{
  book: StoryBook;
  size: number;
  startingTurn: number;
}>();

const emit = defineEmits<{
  finish: [];
  progress: [value: number];
}>();

const game = computed(() => rounds(props.book));
const stage = ref(0);
const seats = computed(() => rolesFor(props.size, props.startingTurn + stage.value));
const matched = ref<string[]>([]);
const chosen = ref('');
const wrong = ref(false);
const done = ref(false);
const hint = ref('');

const titles = ['听中文，选英文', '帮单词找到朋友', '补上故事里少掉的词', '小小剧场'];
const prompts = [
  '主讲读中文，找词伙伴选一个，其他人一起检查。',
  '先选左边的英文，再请配对伙伴找到右边的中文。',
  '请复述伙伴读一遍原句，再一起决定。',
  '一个人做动作，其他伙伴猜一猜。换一个人再来！',
];

function answer(option: string) {
  const { first, last, pairs } = game.value;
  const card =
    stage.value === 0 ? first : stage.value === 1 ? pairs.find((p) => p.en === chosen.value) : last;
  if (done.value || !card) return;
  wrong.value = option !== (stage.value === 1 ? card.zh : card.en);
  if (wrong.value) {
    hint.value =
      stage.value === 2
        ? '想一想「' + card.zh + '」怎么说？'
        : '听伙伴读一读这句话，再试一次。 ' + card.example;
    return;
  }
  if (stage.value === 1) {
    matched.value.push(card.en);
    chosen.value = '';
    if (matched.value.length < pairs.length) {
      hint.value = '配对成功！再找一组。';
      return;
    }
  }
  done.value = true;
  emit('progress', stage.value + 1);
  hint.value = '我们一起答对啦！';
}

function move() {
  stage.value++;
  done.value = wrong.value = false;
  hint.value = chosen.value = '';
}
</script>

<template>
  <UiCard variant="elevated" padding="lg" class="mx-auto w-full max-w-3xl text-center">
    <div v-if="stage < 4" class="flex flex-col items-center gap-5">
      <UiBadge tone="warm" dot>
        {{ stage < 3 ? '合作游戏 · 第 ' + (stage + 1) + ' 题，共 3 题' : '课外表演 · 自愿参加' }}
      </UiBadge>
      <h2 class="font-serif text-2xl font-bold text-ink sm:text-3xl">{{ titles[stage] }}</h2>

      <div class="flex flex-wrap justify-center gap-2">
        <span
          v-for="(role, i) in seats"
          :key="i"
          :class="[
            'rounded-full px-3.5 py-1.5 text-xs font-bold sm:text-sm',
            role === '主讲'
              ? 'bg-terracotta-soft text-terracotta-deep border border-terracotta/40'
              : 'bg-mint text-ink',
          ]"
        >
          {{ i + 1 }} 号 · {{ role }}
        </span>
      </div>

      <p class="max-w-lg text-sm text-ink-muted sm:text-base">{{ prompts[stage] }}</p>

      <template v-if="stage === 0 || stage === 2">
        <p
          :lang="stage === 2 ? 'en' : 'zh'"
          class="font-display text-2xl font-extrabold text-ink sm:text-3xl"
        >
          {{
            stage === 0 ? game.first.zh : done ? props.book.lines[game.last.line]?.en : game.blank
          }}
        </p>
        <p v-if="stage === 2" class="text-base text-ink-muted">
          {{ props.book.lines[game.last.line]?.zh }}
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <UiButton
            v-for="word in stage === 0 ? game.options : game.endings"
            :key="word"
            variant="secondary"
            size="child"
            :disabled="done"
            :pressed="done && word === (stage === 0 ? game.first.en : game.last.en)"
            @click="answer(word)"
          >
            <span lang="en">{{ word }}</span>
          </UiButton>
        </div>
      </template>

      <div v-else-if="stage === 1" class="grid w-full max-w-lg grid-cols-2 gap-4">
        <div class="flex flex-col gap-2.5">
          <UiButton
            v-for="w in game.pairs"
            :key="w.en"
            variant="secondary"
            size="child"
            block
            :disabled="matched.includes(w.en)"
            :pressed="chosen === w.en"
            @click="
              chosen = w.en;
              wrong = false;
              hint = '';
            "
          >
            <span lang="en">{{ w.en }} {{ matched.includes(w.en) ? '✓' : '' }}</span>
          </UiButton>
        </div>
        <div class="flex flex-col gap-2.5">
          <UiButton
            v-for="zh in game.meanings"
            :key="zh"
            variant="warm"
            size="child"
            block
            :disabled="!chosen || game.pairs.some((w) => w.zh === zh && matched.includes(w.en))"
            @click="answer(zh)"
          >
            {{ zh }}
          </UiButton>
        </div>
      </div>

      <template v-else>
        <p lang="en" class="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          {{ props.book.lines[game.first.line]?.en }}
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <UiButton variant="secondary" size="child" @click="move">跳过表演</UiButton>
          <UiButton variant="primary" size="child" @click="move">演完啦</UiButton>
        </div>
      </template>

      <UiAlert v-if="hint" :tone="wrong ? 'warning' : 'success'" class="w-full max-w-lg text-left">
        {{ hint }}
      </UiAlert>

      <UiButton v-if="done" variant="primary" size="child" @click="move">
        {{ stage === 2 ? '去小小剧场' : '下一题 · 换角色' }}
      </UiButton>
    </div>

    <div v-else class="flex flex-col items-center gap-4 py-6">
      <img src="/telli.svg" alt="" width="136" height="136" />
      <h2 class="font-serif text-2xl font-bold text-ink sm:text-3xl">伙伴挑战完成！</h2>
      <p class="max-w-md text-base text-ink-muted">想想看，今天从伙伴那里学到了哪个新词？</p>
      <UiButton variant="primary" size="child" @click="emit('finish')">回到绘本</UiButton>
    </div>
  </UiCard>
</template>
