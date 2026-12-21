<script setup lang="ts">
export interface TabItem {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    modelValue: string;
    items: TabItem[];
    ariaLabel?: string;
  }>(),
  {
    ariaLabel: '导航页签',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();
</script>

<template>
  <nav
    class="flex flex-wrap items-center gap-1 border-b border-border"
    :aria-label="props.ariaLabel"
  >
    <button
      v-for="item in props.items"
      :key="item.id"
      type="button"
      :disabled="item.disabled"
      :aria-pressed="props.modelValue === item.id"
      :class="[
        'relative inline-flex min-h-11 items-center gap-2 rounded-t-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
        props.modelValue === item.id
          ? 'bg-mint/70 text-forest shadow-[inset_0_-3px_0_var(--color-forest)]'
          : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
      ]"
      @click="emit('update:modelValue', item.id)"
    >
      <span>{{ item.label }}</span>
      <span
        v-if="item.count !== undefined"
        class="rounded-full bg-surface px-1.5 py-0.5 text-xs font-semibold text-ink-muted tabular-nums"
      >
        {{ item.count }}
      </span>
    </button>
  </nav>
</template>
