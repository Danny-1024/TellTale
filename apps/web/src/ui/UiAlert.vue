<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';
import type { IconName } from './icons';

const props = withDefaults(
  defineProps<{
    tone?: 'info' | 'success' | 'warning' | 'danger';
    title?: string | undefined;
    dismissible?: boolean;
    live?: boolean;
  }>(),
  {
    tone: 'info',
    title: undefined,
    dismissible: false,
    live: true,
  },
);

const emit = defineEmits<{
  dismiss: [];
}>();

const role = computed(() => {
  if (!props.live) return undefined;
  return props.tone === 'danger' || props.tone === 'warning' ? 'alert' : 'status';
});

const iconName = computed<IconName>(() => {
  if (props.tone === 'success') return 'check';
  if (props.tone === 'warning' || props.tone === 'danger') return 'alert';
  return 'info';
});

const toneClasses = computed(() => {
  const map: Record<NonNullable<typeof props.tone>, string> = {
    info: 'border-border bg-surface-subtle text-ink',
    success: 'border-forest/25 bg-mint text-ink',
    warning: 'border-terracotta/40 bg-terracotta-soft text-terracotta-deep',
    danger: 'border-danger/35 bg-danger-soft text-danger',
  };
  return map[props.tone];
});
</script>

<template>
  <div
    :role="role"
    :class="['flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', toneClasses]"
  >
    <UiIcon :name="iconName" :size="18" class="mt-0.5" />
    <div class="min-w-0 flex-1 space-y-1">
      <p v-if="props.title" class="font-semibold">{{ props.title }}</p>
      <div><slot /></div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2 pt-1">
        <slot name="actions" />
      </div>
    </div>
    <button
      v-if="props.dismissible"
      type="button"
      aria-label="关闭提示"
      class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
      @click="emit('dismiss')"
    >
      <UiIcon name="close" :size="16" />
    </button>
  </div>
</template>
