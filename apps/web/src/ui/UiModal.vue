<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import UiIcon from './UiIcon.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string | undefined;
    dismissible?: boolean;
  }>(),
  {
    description: undefined,
    dismissible: true,
  },
);

const emit = defineEmits<{
  close: [];
}>();

const dialog = ref<HTMLDialogElement>();
let previousFocus: HTMLElement | null = null;

function handleCancel() {
  if (props.dismissible) emit('close');
}

watch(
  () => props.open,
  async (open) => {
    await nextTick();
    const el = dialog.value;
    if (!el) return;
    if (open && !el.open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      el.showModal();
    } else if (!open && el.open) {
      el.close();
      previousFocus?.focus();
      previousFocus = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (dialog.value?.open) dialog.value.close();
});
</script>

<template>
  <dialog
    ref="dialog"
    :aria-label="props.title"
    class="tt-root m-auto min-h-0 w-[min(92vw,32rem)] rounded-[var(--radius-card)] border border-border bg-surface p-0 text-ink shadow-[var(--shadow-float)] backdrop:bg-ink/45 backdrop:backdrop-blur-[1px]"
    @cancel.prevent="handleCancel"
  >
    <div class="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
      <div class="min-w-0">
        <h2 class="text-lg font-bold text-ink">{{ props.title }}</h2>
        <p v-if="props.description" class="mt-1 text-sm text-ink-muted">{{ props.description }}</p>
      </div>
      <button
        v-if="props.dismissible"
        type="button"
        aria-label="关闭对话框"
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
        @click="emit('close')"
      >
        <UiIcon name="close" :size="20" />
      </button>
    </div>
    <div class="px-6 py-5">
      <slot />
    </div>
    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-paper/60 px-6 py-4"
    >
      <slot name="actions" />
    </div>
  </dialog>
</template>
