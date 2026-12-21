<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    tone?: 'neutral' | 'forest' | 'warm' | 'mint' | 'danger';
    dot?: boolean;
  }>(),
  {
    tone: 'neutral',
    dot: false,
  },
);

const toneClasses = computed(() => {
  const map: Record<NonNullable<typeof props.tone>, string> = {
    neutral: 'bg-surface-subtle text-ink border-border',
    forest: 'bg-forest text-white border-forest',
    warm: 'bg-terracotta-soft text-terracotta-deep border-terracotta/30',
    mint: 'bg-mint text-ink border-border',
    danger: 'bg-danger-soft text-danger border-danger/30',
  };
  return map[props.tone];
});

const dotClasses = computed(() => {
  const map: Record<NonNullable<typeof props.tone>, string> = {
    neutral: 'bg-ink-muted',
    forest: 'bg-white',
    warm: 'bg-terracotta',
    mint: 'bg-forest',
    danger: 'bg-danger',
  };
  return map[props.tone];
});
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap',
      toneClasses,
    ]"
  >
    <span v-if="props.dot" :class="['h-2 w-2 rounded-full', dotClasses]" aria-hidden="true" />
    <slot />
  </span>
</template>
