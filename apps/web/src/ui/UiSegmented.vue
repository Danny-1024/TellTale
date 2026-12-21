<script setup lang="ts">
export interface SegmentedOption {
  value: string | number | boolean;
  label: string;
  hint?: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number | boolean;
    options: SegmentedOption[];
    ariaLabel?: string;
    fullWidth?: boolean;
  }>(),
  {
    ariaLabel: '选项切换',
    fullWidth: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string | number | boolean];
}>();
</script>

<template>
  <div
    role="group"
    :aria-label="props.ariaLabel"
    :class="[
      'inline-flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface-subtle p-1',
      props.fullWidth ? 'w-full' : '',
    ]"
  >
    <button
      v-for="option in props.options"
      :key="String(option.value)"
      type="button"
      :disabled="option.disabled"
      :aria-pressed="props.modelValue === option.value"
      :class="[
        'inline-flex min-h-10 flex-col items-center justify-center rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
        props.fullWidth ? 'flex-1' : '',
        props.modelValue === option.value
          ? 'bg-forest text-white shadow-xs'
          : 'text-ink hover:bg-surface',
      ]"
      @click="emit('update:modelValue', option.value)"
    >
      <span>{{ option.label }}</span>
      <span
        v-if="option.hint"
        :class="[
          'text-[11px] font-normal leading-tight',
          props.modelValue === option.value ? 'text-white/85' : 'text-ink-muted',
        ]"
      >
        {{ option.hint }}
      </span>
    </button>
  </div>
</template>
