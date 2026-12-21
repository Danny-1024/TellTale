<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'elevated' | 'subtle' | 'accented';
    padding?: 'none' | 'sm' | 'md' | 'lg';
    as?: 'div' | 'section' | 'article' | 'aside';
  }>(),
  {
    variant: 'default',
    padding: 'md',
    as: 'section',
  },
);

const classes = computed(() => {
  const base = 'rounded-[var(--radius-card)] min-w-0';
  const variants: Record<NonNullable<typeof props.variant>, string> = {
    default: 'bg-surface border border-border shadow-[var(--shadow-card)]',
    elevated: 'bg-surface border border-border shadow-[var(--shadow-float)]',
    subtle: 'bg-surface-subtle border border-border/70',
    accented:
      'bg-surface border border-border border-t-4 border-t-forest shadow-[var(--shadow-card)]',
  };
  const paddings: Record<NonNullable<typeof props.padding>, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };
  return [base, variants[props.variant], paddings[props.padding]];
});
</script>

<template>
  <component :is="props.as" :class="classes">
    <slot />
  </component>
</template>
