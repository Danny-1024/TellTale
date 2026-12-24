<script setup lang="ts">
import { computed } from 'vue';
import { UiButton } from '../ui';
import { tally, type Poll, type Choice } from './storyIdeas';

const props = defineProps<{ poll: Poll; size: number; modelValue: Choice[] }>();
const emit = defineEmits<{ 'update:modelValue': [value: Choice[]] }>();
const result = computed(() => tally(props.modelValue, props.poll.choices));
function cast(choice: Choice) {
  if (props.modelValue.length < props.size)
    emit('update:modelValue', [...props.modelValue, choice]);
}
</script>

<template>
  <div class="space-y-3 rounded-2xl border border-border bg-surface p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="font-bold text-ink">{{ poll.question }}</p>
      <span aria-live="polite" class="text-sm font-semibold text-forest">{{
        modelValue.length < size ? '可选投票 · 轮到 ' + (modelValue.length + 1) + ' 号' : '投票完成'
      }}</span>
    </div>
    <div class="grid gap-2 sm:grid-cols-2">
      <button
        v-for="i in [0, 1] as const"
        :key="i"
        type="button"
        :disabled="modelValue.length >= size"
        class="flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold disabled:cursor-default"
        :class="
          result.winner === i
            ? 'border-forest bg-mint/60 text-forest'
            : 'border-border bg-surface hover:border-forest'
        "
        @click="cast(i)"
      >
        <span>{{ i ? 'B' : 'A' }} · {{ poll.choices[i] }}</span
        ><span class="shrink-0 tabular-nums">{{ result.votes[i] }} 票</span>
      </button>
    </div>
    <div v-if="modelValue.length" class="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span v-if="result.winner === undefined">平票，听听两边的理由。</span>
      <span v-else>请一位伙伴说说选择 {{ result.winner ? 'B' : 'A' }} 的理由。</span>
      <UiButton
        size="sm"
        variant="ghost"
        @click="emit('update:modelValue', modelValue.slice(0, -1))"
        >撤回上一票</UiButton
      >
    </div>
  </div>
</template>
