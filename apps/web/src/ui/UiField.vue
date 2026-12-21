<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string;
    forId?: string | undefined;
    hint?: string | undefined;
    error?: string | undefined;
    required?: boolean;
  }>(),
  {
    forId: undefined,
    hint: undefined,
    error: undefined,
    required: false,
  },
);
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <label :for="props.forId" class="text-sm font-semibold text-ink">
      {{ props.label }}
      <span v-if="props.required" class="ml-0.5 text-danger" aria-hidden="true">*</span>
    </label>
    <slot />
    <p v-if="props.error" class="text-xs font-medium text-danger" role="alert">
      {{ props.error }}
    </p>
    <p v-else-if="props.hint" class="text-xs text-ink-muted">
      {{ props.hint }}
    </p>
  </div>
</template>
