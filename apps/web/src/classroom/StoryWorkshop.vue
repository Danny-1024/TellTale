<script setup lang="ts">
import { computed, ref } from 'vue';
import type { LessonData, PlanDuration } from '@telltale/contracts';
import { UiBadge, UiCard, UiButton } from '../ui';
import { adventure } from './storyScenes';
import { choosePath, friends, pathOf } from './storyPath';
const props = defineProps<{
  lesson: LessonData;
  size: number;
  minutes: PlanDuration;
  paused?: boolean;
}>();
const emit = defineEmits<{ finish: [result: LessonData] }>();
const spec = computed(() => adventure(props.lesson));
const friend = ref(pathOf(props.lesson)?.friend ?? 0);
const route = ref<0 | 1>(pathOf(props.lesson)?.route ?? 0);
const ballot = ref<(0 | 1)[]>([]);
const counts = computed(() => [0, 1].map((v) => ballot.value.filter((x) => x === v).length));
const result = computed(() => choosePath(props.lesson, route.value, friend.value));
const clue = computed(() => result.value.sentences[pathOf(result.value)!.pivot]!);
function vote(i: 0 | 1) {
  if (ballot.value.length >= props.size) return;
  ballot.value.push(i);
  if (counts.value[0] !== counts.value[1])
    route.value = counts.value[0]! > counts.value[1]! ? 0 : 1;
}
</script>
<template>
  <UiCard variant="elevated" padding="lg" class="mx-auto max-w-4xl space-y-5">
    <div class="flex flex-wrap gap-2 items-center">
      <UiBadge tone="warm">故事共创</UiBadge
      ><span class="text-sm text-ink-muted">{{ lesson.title }} · {{ size }} 人</span>
    </div>
    <h2 class="font-serif text-2xl font-bold text-ink sm:text-3xl">{{ spec.question }}</h2>
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-sm font-semibold">{{
        lesson.sampleId === 'red-ball' ? '谁丢了球？' : '谁发现了线索？'
      }}</span>
      <UiButton
        v-for="(person, i) in friends"
        :key="person.en"
        :pressed="i === friend"
        :disabled="paused"
        @click="friend = i"
        >{{ person.zh }} · {{ person.en }}</UiButton
      >
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      <button
        v-for="(option, i) in spec.clues"
        :key="i"
        type="button"
        class="flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 text-left transition-colors"
        :class="
          route === i ? 'border-forest bg-mint' : 'border-border bg-surface hover:bg-surface-subtle'
        "
        :aria-pressed="route === i"
        :disabled="paused"
        @click="route = i === 0 ? 0 : 1"
      >
        <span class="text-sm font-bold text-forest"
          >{{ i === 0 ? 'A' : 'B' }} · {{ route === i ? '已选线索' : '换这条线索' }} ·
          {{ counts[i] }} 票</span
        >
        <span class="text-xl font-bold text-ink" lang="en">{{ option.en }}</span>
        <span>{{ option.zh }}</span>
      </button>
    </div>
    <div v-if="size > 1" class="flex flex-wrap items-center gap-2 text-sm">
      <template v-if="ballot.length < size">
        <span aria-live="polite">可选投票 · 轮到 {{ ballot.length + 1 }} 号</span>
        <UiButton v-for="v in [0, 1] as const" :key="v" :disabled="paused" @click="vote(v)"
          >投给 {{ v === 0 ? 'A' : 'B' }}</UiButton
        >
      </template>
      <span v-else role="status">{{
        counts[0] === counts[1] ? '平票啦，讨论后点选一条线索。' : '投票完成，老师可以点选调整。'
      }}</span>
      <UiButton v-if="ballot.length" variant="ghost" :disabled="paused" @click="ballot = []"
        >重新投票</UiButton
      >
    </div>
    <div class="rounded-2xl bg-surface-subtle p-4 space-y-1" aria-live="polite">
      <div class="text-sm text-ink-muted">
        下一幕 · {{ friends[friend]?.zh }}
        {{ lesson.sampleId === 'red-ball' ? '问' : '发现了线索' }}
      </div>
      <p lang="en" class="font-serif font-bold text-xl">{{ clue.en }}</p>
      <p>{{ clue.zh }}</p>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-ink-muted">
        {{
          minutes === 20
            ? '请大家一起用动作表示这条线索。'
            : minutes === 25
              ? '先让同伴补一句，再一起读。'
              : '请两位伙伴分别猜一个结局，读完再核对。'
        }}
      </p>
      <UiButton variant="primary" size="child" :disabled="paused" @click="emit('finish', result)"
        >带着线索去共读</UiButton
      >
    </div>
  </UiCard>
</template>
