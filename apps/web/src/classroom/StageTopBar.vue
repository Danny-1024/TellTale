<script setup lang="ts">
import { UiIcon } from '../ui';

const props = withDefaults(
  defineProps<{
    title?: string | undefined;
    progressText?: string | undefined;
    turnLabel?: string | undefined;
    timerText?: string | undefined;
    paused?: boolean;
    canRotate?: boolean;
    showTeacherCue?: boolean;
    showHelp?: boolean;
    showRest?: boolean;
    showFullscreen?: boolean;
    fullscreen?: boolean;
    fullscreenError?: boolean;
    lockLabel?: string;
    busy?: boolean;
  }>(),
  {
    title: undefined,
    progressText: undefined,
    turnLabel: undefined,
    timerText: undefined,
    paused: false,
    canRotate: false,
    showTeacherCue: false,
    showHelp: false,
    showRest: false,
    showFullscreen: false,
    fullscreen: false,
    fullscreenError: false,
    lockLabel: '成人结课',
    busy: false,
  },
);

const emit = defineEmits<{
  rotate: [];
  togglePause: [];
  openTeacherCue: [];
  openHelp: [];
  openRest: [];
  toggleFullscreen: [];
  openLock: [];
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
          class="inline-flex min-h-11 items-center gap-2 rounded-xl px-1.5 text-ink hover:bg-surface-subtle cursor-pointer"
          aria-label="TellTale English"
          @click="emit('brandClick')"
        >
          <img src="/telli.svg" width="34" height="34" alt="" class="shrink-0" />
          <span class="hidden font-serif text-lg font-bold tracking-tight sm:inline" lang="en">
            TellTale
          </span>
        </button>

        <button
          v-if="props.turnLabel"
          type="button"
          :disabled="props.busy || !props.canRotate"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-terracotta/40 bg-terracotta-soft px-3.5 text-xs font-bold text-terracotta-deep transition-colors hover:bg-terracotta/20 cursor-pointer disabled:cursor-default disabled:opacity-70 sm:text-sm"
          @click="emit('rotate')"
        >
          <UiIcon name="users" :size="15" />
          <span>{{ props.turnLabel }}</span>
        </button>

        <button
          v-if="props.timerText"
          type="button"
          :disabled="props.busy"
          :aria-label="props.paused ? '继续计时' : '暂停计时'"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 text-xs font-bold text-ink tabular-nums transition-colors hover:bg-mint cursor-pointer disabled:opacity-60 sm:text-sm"
          @click="emit('togglePause')"
        >
          <UiIcon :name="props.paused ? 'play' : 'clock'" :size="15" />
          <span role="timer">{{ props.timerText }}</span>
        </button>

        <p
          v-if="props.progressText && !props.turnLabel"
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
          v-if="props.showTeacherCue"
          type="button"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-mint hover:border-forest cursor-pointer sm:text-sm"
          @click="emit('openTeacherCue')"
        >
          <UiIcon name="book" :size="16" />
          <span>教师手卡</span>
        </button>

        <button
          v-if="props.showHelp"
          type="button"
          :disabled="props.busy"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer disabled:opacity-50 sm:text-sm"
          @click="emit('openHelp')"
        >
          <UiIcon name="help" :size="16" />
          <span class="hidden sm:inline">求助</span>
        </button>

        <button
          v-if="props.showRest"
          type="button"
          :disabled="props.busy"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer disabled:opacity-50 sm:text-sm"
          @click="emit('openRest')"
        >
          <span>休息</span>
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

        <button
          type="button"
          :disabled="props.busy"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer disabled:opacity-50 sm:text-sm"
          @click="emit('openLock')"
        >
          <UiIcon name="lock" :size="15" />
          <span>{{ props.lockLabel }}</span>
        </button>
      </div>
    </div>
  </header>
</template>
