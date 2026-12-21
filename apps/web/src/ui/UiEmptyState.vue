<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string;
    description?: string | undefined;
    showMascot?: boolean;
  }>(),
  {
    description: undefined,
    showMascot: true,
  },
);
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-border-strong/50 bg-surface/60 px-6 py-10 text-center"
  >
    <img
      v-if="props.showMascot"
      src="/telli.svg"
      alt=""
      width="88"
      height="88"
      class="mb-4 opacity-90"
    />
    <h3 class="text-base font-bold text-ink">{{ props.title }}</h3>
    <p v-if="props.description" class="mt-1.5 max-w-md text-sm text-ink-muted">
      {{ props.description }}
    </p>
    <div v-if="$slots.actions" class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
      <slot name="actions" />
    </div>
  </div>
</template>
