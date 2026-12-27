<script setup lang="ts">
import { UiIcon } from '../ui';

const props = withDefaults(
  defineProps<{
    title?: string | undefined;
    progressText?: string | undefined;
    showHelp?: boolean;
    showSound?: boolean;
    soundEnabled?: boolean;
    showFullscreen?: boolean;
    fullscreen?: boolean;
    fullscreenError?: boolean;
    backLabel?: string;
    busy?: boolean;
  }>(),
  {
    title: undefined,
    progressText: undefined,
    showHelp: false,
    showSound: false,
    soundEnabled: true,
    showFullscreen: false,
    fullscreen: false,
    fullscreenError: false,
    backLabel: '返回修改',
    busy: false,
  },
);

const emit = defineEmits<{
  openHelp: [];
  toggleSound: [];
  toggleFullscreen: [];
  back: [];
  brandClick: [];
}>();
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm">
    <div
      class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5"
    >
      <div class="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          :disabled="props.busy"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer disabled:opacity-50 sm:text-sm"
          @click="emit('back')"
        >
          <UiIcon name="chevron-left" :size="16" />
          <span>{{ props.backLabel }}</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-11 items-center gap-2 rounded-xl px-1.5 text-ink hover:bg-surface-subtle cursor-pointer"
          aria-label="TellTale English"
          @click="emit('brandClick')"
        >
          <img src="/telli.svg" width="32" height="32" alt="" class="shrink-0" />
          <span class="hidden font-serif text-lg font-bold tracking-tight sm:inline" lang="en">
            TellTale
          </span>
        </button>

        <p
          v-if="props.progressText"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          class="inline-flex min-h-9 items-center rounded-full bg-mint px-3.5 py-1 text-xs font-bold text-forest sm:text-sm"
        >
          {{ props.progressText }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          v-if="props.showSound"
          type="button"
          :aria-pressed="props.soundEnabled"
          :aria-label="props.soundEnabled ? '关闭课堂音效' : '开启课堂音效'"
          :class="[
            'inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer sm:text-sm',
            props.soundEnabled
              ? 'border-forest/30 bg-mint/70 text-forest hover:bg-mint'
              : 'border-border bg-surface text-ink-muted hover:bg-surface-subtle',
          ]"
          @click="emit('toggleSound')"
        >
          <UiIcon name="volume" :size="16" />
          <span class="hidden sm:inline">{{ props.soundEnabled ? '音效开' : '音效关' }}</span>
        </button>

        <button
          v-if="props.showHelp"
          type="button"
          :disabled="props.busy"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer disabled:opacity-50 sm:text-sm"
          @click="emit('openHelp')"
        >
          <UiIcon name="help" :size="16" />
          <span class="hidden sm:inline">歇一歇</span>
        </button>

        <button
          v-if="props.showFullscreen"
          type="button"
          :aria-label="props.fullscreen ? '退出全屏' : props.fullscreenError ? '重试全屏' : '全屏'"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer sm:px-3 sm:text-sm"
          @click="emit('toggleFullscreen')"
        >
          <UiIcon :name="props.fullscreen ? 'compress' : 'expand'" :size="16" />
          <span class="hidden md:inline">
            {{ props.fullscreen ? '退出全屏' : props.fullscreenError ? '重试全屏' : '全屏' }}
          </span>
        </button>
      </div>
    </div>
  </header>
</template>
