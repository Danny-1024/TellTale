<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title?: string;
    message?: string;
    resumeHint?: string | undefined;
  }>(),
  {
    title: '休息一下，没关系。',
    message: '可以喝口水、伸伸懒腰。准备好了，就回到刚才的地方。',
    resumeHint: undefined,
  },
);
</script>

<template>
  <section
    class="mx-auto flex w-full max-w-xl flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-surface px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-10 sm:py-12"
  >
    <img src="/telli.svg" width="112" height="112" alt="" class="select-none" />
    <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
      {{ props.title }}
    </h1>
    <p class="max-w-md text-base leading-relaxed text-ink-muted">{{ props.message }}</p>
    <p v-if="props.resumeHint" class="text-sm text-ink-muted">{{ props.resumeHint }}</p>
    <div v-if="$slots.actions" class="flex flex-wrap items-center justify-center gap-3 pt-2">
      <slot name="actions" />
    </div>
  </section>
</template>
