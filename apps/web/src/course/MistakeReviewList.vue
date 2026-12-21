<script setup lang="ts">
import { computed, ref } from 'vue';
import type { MistakeReview, StoryExercise } from '@telltale/contracts';
import { UiBadge, UiButton } from '../ui';

const props = withDefaults(
  defineProps<{
    exercises: StoryExercise[];
    mistakes: MistakeReview[];
    interactive?: boolean;
    busy?: boolean;
  }>(),
  {
    interactive: false,
    busy: false,
  },
);

const emit = defineEmits<{
  answer: [exerciseId: string, leftId: string | null, optionId: string];
}>();

const choices = ref<Record<string, string>>({});
const items = computed(() =>
  props.mistakes.map((mistake) => {
    const exercise = props.exercises.find((item) => item.id === mistake.exerciseId)!;
    // 配对题只显示此前答错的左侧词语。
    const left = exercise.left.find((item) => item.id === mistake.targetId);
    return { ...mistake, exercise, left, options: left ? exercise.right : exercise.options };
  }),
);
</script>

<template>
  <details class="rounded-2xl border border-border bg-surface p-4 text-left">
    <summary class="cursor-pointer text-sm font-bold text-ink">
      本课错题回顾（{{ items.length }}）
    </summary>
    <p v-if="!items.length" class="mt-2.5 text-sm text-ink-muted">本课还没有答错的题目。</p>
    <div v-else class="mt-3 space-y-3">
      <section
        v-for="item in items"
        :key="item.targetId"
        class="space-y-2 rounded-xl border border-border bg-paper p-3.5"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-bold text-ink">
            {{ item.exercise.prompt }}
            <span v-if="item.left" lang="en" class="text-forest">{{ item.left.text }}</span>
          </h3>
          <UiBadge :tone="item.lastResult === 'correct' ? 'mint' : 'warm'">
            {{
              item.lastResult === 'correct'
                ? '回顾答对了'
                : item.lastResult === 'incorrect'
                  ? '再试一次'
                  : '未回顾'
            }}
            · {{ item.reviews }} 次
          </UiBadge>
        </div>
        <p
          v-if="item.exercise.sentence"
          lang="en"
          class="font-display text-base font-bold text-ink"
        >
          {{ item.exercise.sentence }}
        </p>
        <form
          v-if="props.interactive && item.lastResult !== 'correct'"
          class="flex flex-wrap items-end gap-2.5 pt-1"
          @submit.prevent="
            emit('answer', item.exerciseId, item.left?.id ?? null, choices[item.targetId]!)
          "
        >
          <label class="flex flex-1 flex-col gap-1 text-xs font-semibold text-ink-muted">
            选择回顾答案
            <select
              v-model="choices[item.targetId]"
              :disabled="props.busy"
              required
              class="min-h-10 rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink"
            >
              <option disabled :value="undefined">请选择</option>
              <option v-for="option in item.options" :key="option.id" :value="option.id">
                {{ option.text }}
              </option>
            </select>
          </label>
          <UiButton
            type="submit"
            variant="secondary"
            size="sm"
            :disabled="props.busy || !choices[item.targetId]"
          >
            提交回顾答案
          </UiButton>
        </form>
      </section>
    </div>
  </details>
</template>
