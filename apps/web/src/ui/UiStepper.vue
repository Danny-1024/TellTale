<script setup lang="ts">
import UiIcon from './UiIcon.vue';

export interface StepItem {
  id: string;
  title: string;
  subtitle?: string;
  done?: boolean;
}

const props = withDefaults(
  defineProps<{
    steps: StepItem[];
    current: string;
    clickable?: boolean;
    ariaLabel?: string;
  }>(),
  {
    clickable: false,
    ariaLabel: '流程步骤',
  },
);

const emit = defineEmits<{
  select: [id: string];
}>();

function isActive(id: string) {
  return props.current === id;
}

function isBeforeCurrent(index: number) {
  const currentIndex = props.steps.findIndex((s) => s.id === props.current);
  return currentIndex >= 0 && index < currentIndex;
}
</script>

<template>
  <nav :aria-label="props.ariaLabel" class="w-full">
    <ol class="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
      <li
        v-for="(step, index) in props.steps"
        :key="step.id"
        class="flex min-w-0 flex-1 items-center gap-2"
      >
        <button
          type="button"
          :disabled="!props.clickable"
          :aria-current="isActive(step.id) ? 'step' : undefined"
          :class="[
            'flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors',
            props.clickable ? 'cursor-pointer hover:bg-mint/60' : 'cursor-default',
            isActive(step.id)
              ? 'border-forest bg-mint text-ink'
              : step.done || isBeforeCurrent(index)
                ? 'border-border bg-surface text-ink'
                : 'border-border/70 bg-surface-subtle/70 text-ink-muted',
          ]"
          @click="props.clickable && emit('select', step.id)"
        >
          <span
            :class="[
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums',
              isActive(step.id)
                ? 'bg-forest text-white'
                : step.done || isBeforeCurrent(index)
                  ? 'bg-forest/15 text-forest'
                  : 'bg-border/70 text-ink-muted',
            ]"
          >
            <UiIcon v-if="step.done && !isActive(step.id)" name="check" :size="14" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="min-w-0">
            <span class="block truncate text-sm font-semibold leading-tight">{{ step.title }}</span>
            <span v-if="step.subtitle" class="hidden truncate text-xs text-ink-muted sm:block">
              {{ step.subtitle }}
            </span>
          </span>
        </button>
      </li>
    </ol>
  </nav>
</template>
