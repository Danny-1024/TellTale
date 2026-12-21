<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import UiIcon from './UiIcon.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    subtitle?: string | undefined;
    side?: 'right' | 'left';
    widthClass?: string;
  }>(),
  {
    subtitle: undefined,
    side: 'right',
    widthClass: 'w-full max-w-md',
  },
);

const emit = defineEmits<{
  close: [];
}>();

const closeButton = ref<HTMLButtonElement>();
let previousFocus: HTMLElement | null = null;
let previousOverflow = '';

function onKeydown(event: KeyboardEvent) {
  if (props.open && event.key === 'Escape') {
    event.stopPropagation();
    emit('close');
  }
}

watch(
  () => props.open,
  async (open) => {
    if (typeof document === 'undefined') return;
    if (open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKeydown);
      await nextTick();
      closeButton.value?.focus();
    } else {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeydown);
      previousFocus?.focus();
      previousFocus = null;
    }
  },
);

onBeforeUnmount(() => {
  if (typeof document === 'undefined') return;
  document.body.style.overflow = previousOverflow;
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="props.open" class="tt-root fixed inset-0 z-50 flex min-h-0 bg-transparent">
      <div
        class="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
        aria-hidden="true"
        @click="emit('close')"
      />
      <aside
        role="dialog"
        aria-modal="true"
        :aria-label="props.title"
        :class="[
          'relative z-10 flex h-dvh flex-col bg-surface shadow-[var(--shadow-float)]',
          props.widthClass,
          props.side === 'right'
            ? 'ml-auto border-l border-border'
            : 'mr-auto border-r border-border',
        ]"
      >
        <div class="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div class="min-w-0">
            <h2 class="text-base font-bold text-ink">{{ props.title }}</h2>
            <p v-if="props.subtitle" class="mt-0.5 text-xs text-ink-muted">{{ props.subtitle }}</p>
          </div>
          <button
            ref="closeButton"
            type="button"
            aria-label="关闭"
            class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-transparent text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
            @click="emit('close')"
          >
            <UiIcon name="close" :size="20" />
          </button>
        </div>
        <div class="flex-1 overflow-y-auto px-5 py-4">
          <slot />
        </div>
        <div v-if="$slots.footer" class="border-t border-border bg-paper/70 px-5 py-3">
          <slot name="footer" />
        </div>
      </aside>
    </div>
  </Teleport>
</template>
