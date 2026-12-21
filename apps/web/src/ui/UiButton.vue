<script setup lang="ts">
import { computed } from 'vue';
import type { RouteLocationRaw } from 'vue-router';

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'warm';
    size?: 'sm' | 'md' | 'lg' | 'child';
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    loading?: boolean;
    block?: boolean;
    to?: RouteLocationRaw | undefined;
    href?: string | undefined;
    pressed?: boolean | undefined;
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
    block: false,
    to: undefined,
    href: undefined,
    pressed: undefined,
  },
);

const classes = computed(() => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold leading-none whitespace-nowrap transition-colors duration-150 no-underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50';
  const variants: Record<NonNullable<typeof props.variant>, string> = {
    primary: 'bg-forest text-white border border-forest hover:bg-forest-hover',
    secondary: 'bg-surface text-ink border border-border-strong hover:bg-mint hover:border-forest',
    ghost: 'bg-transparent text-ink border border-transparent hover:bg-surface-subtle',
    danger: 'bg-surface text-danger border border-danger hover:bg-danger-soft',
    warm: 'bg-terracotta-soft text-terracotta-deep border border-terracotta/50 hover:bg-terracotta/20',
  };
  const sizes: Record<NonNullable<typeof props.size>, string> = {
    sm: 'min-h-9 px-3 py-1.5 text-sm',
    md: 'min-h-11 px-4 py-2.5 text-sm',
    lg: 'min-h-13 px-6 py-3.5 text-base',
    child: 'min-h-13 px-6 py-3.5 text-lg rounded-2xl',
  };
  return [
    base,
    variants[props.variant],
    sizes[props.size],
    props.block ? 'w-full' : '',
    props.pressed ? 'bg-forest text-white border-forest hover:bg-forest-hover' : '',
  ];
});

const isDisabled = computed(() => props.disabled || props.loading);
</script>

<template>
  <RouterLink
    v-if="props.to"
    :to="props.to"
    :class="classes"
    :aria-disabled="isDisabled || undefined"
  >
    <slot />
  </RouterLink>
  <a
    v-else-if="props.href"
    :href="props.href"
    :class="classes"
    :aria-disabled="isDisabled || undefined"
  >
    <slot />
  </a>
  <button
    v-else
    :type="props.type"
    :class="classes"
    :disabled="isDisabled"
    :aria-pressed="props.pressed"
    :aria-busy="props.loading || undefined"
  >
    <span
      v-if="props.loading"
      class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
    <slot />
  </button>
</template>
