<script setup lang="ts">
import { UiBadge } from '../ui';

export interface StoryWordPart {
  text: string;
  card?: { en: string; zh: string; example: string } | undefined;
}

const props = withDefaults(
  defineProps<{
    mode: 'cover' | 'page';
    imageUrl?: string | undefined;
    imageAlt?: string | undefined;
    bookmark?: string | undefined;
    fallbackText?: string | undefined;
    classicArtwork?: boolean;
    eyebrow?: string | undefined;
    titleEn?: string | undefined;
    titleZh?: string | undefined;
    sentenceEn?: string | undefined;
    sentenceZh?: string | undefined;
    parts?: StoryWordPart[] | undefined;
    activeWord?: string | undefined;
    showChinese?: boolean;
    canToggleChinese?: boolean;
    playing?: boolean;
    culture?: { name: string; description: string; source: string } | undefined;
  }>(),
  {
    imageUrl: undefined,
    imageAlt: '',
    bookmark: undefined,
    fallbackText: '每一句，都是你的故事',
    classicArtwork: false,
    eyebrow: undefined,
    titleEn: undefined,
    titleZh: undefined,
    sentenceEn: undefined,
    sentenceZh: undefined,
    parts: undefined,
    activeWord: '',
    showChinese: true,
    canToggleChinese: false,
    playing: false,
    culture: undefined,
  },
);

const emit = defineEmits<{
  selectWord: [word: string];
  toggleChinese: [];
  imageError: [src: string];
}>();
</script>

<template>
  <article
    class="grid min-h-[min(60dvh,560px)] grid-cols-1 overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-float)] md:grid-cols-12"
  >
    <div
      class="relative flex items-center justify-center bg-[linear-gradient(180deg,#e4f0e8_0%,#f4f2e6_100%)] p-5 sm:p-7 md:col-span-5"
    >
      <span
        v-if="props.bookmark"
        class="absolute top-0 left-6 min-w-12 rounded-b-lg bg-terracotta-deep px-2.5 pt-2.5 pb-4 text-center text-xs font-bold text-white shadow-sm"
      >
        {{ props.bookmark }}
      </span>

      <img
        v-if="props.imageUrl"
        :key="props.imageUrl"
        :src="props.imageUrl"
        :alt="props.imageAlt"
        :class="[
          'max-h-[44dvh] w-full rounded-2xl object-contain md:max-h-[58dvh]',
          props.classicArtwork ? 'shadow-md' : '',
        ]"
        @error="props.imageUrl && emit('imageError', props.imageUrl)"
      />
      <div
        v-else
        aria-hidden="true"
        class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-strong/40 bg-surface/60 px-8 py-14 text-center"
      >
        <span class="font-serif text-6xl font-bold text-forest/70">Aa</span>
        <p class="text-sm font-medium text-ink-muted">{{ props.fallbackText }}</p>
      </div>
    </div>

    <div class="flex min-w-0 flex-col justify-center gap-4 p-6 sm:p-8 lg:p-10 md:col-span-7">
      <template v-if="props.mode === 'cover'">
        <div v-if="props.eyebrow">
          <UiBadge tone="warm" dot>{{ props.eyebrow }}</UiBadge>
        </div>
        <h1
          data-title
          tabindex="-1"
          lang="en"
          class="font-serif text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-5xl"
        >
          {{ props.titleEn }}
        </h1>
        <p v-if="props.titleZh" class="text-xl font-bold text-ink-muted sm:text-2xl">
          {{ props.titleZh }}
        </p>
        <div
          v-if="props.culture"
          class="rounded-r-2xl border-l-4 border-terracotta bg-terracotta-soft px-4 py-3 text-sm text-ink"
        >
          <strong class="block font-bold">{{ props.culture.name }}</strong>
          <p class="mt-1 text-ink-muted">{{ props.culture.description }}</p>
          <small class="mt-1 block text-xs text-ink-muted">来源 · {{ props.culture.source }}</small>
        </div>
        <slot />
      </template>

      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <UiBadge v-if="props.eyebrow" tone="mint" dot>{{ props.eyebrow }}</UiBadge>
          <button
            v-if="props.canToggleChinese"
            type="button"
            :aria-pressed="props.showChinese"
            class="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
            @click="emit('toggleChinese')"
          >
            {{ props.showChinese ? '隐藏中文' : '显示中文' }}
          </button>
        </div>

        <slot name="top" />

        <p
          data-title
          tabindex="-1"
          lang="en"
          aria-live="polite"
          :class="[
            'font-display text-2xl font-extrabold leading-snug text-ink sm:text-3xl lg:text-[2.1rem]',
            props.playing ? 'rounded-xl bg-[#fff3cf] px-3 py-1.5 -mx-3 transition-colors' : '',
          ]"
        >
          <template v-if="props.parts && props.parts.length">
            <template v-for="(part, index) in props.parts" :key="index">
              <button
                v-if="part.card"
                type="button"
                :aria-pressed="props.activeWord === part.card.en"
                :class="[
                  'inline rounded-md px-0.5 font-inherit underline decoration-terracotta decoration-4 underline-offset-4 transition-colors cursor-pointer hover:bg-terracotta-soft',
                  props.activeWord === part.card.en
                    ? 'bg-terracotta-soft text-terracotta-deep'
                    : 'text-forest',
                ]"
                @click="emit('selectWord', part.card.en)"
              >
                {{ part.text }}
              </button>
              <template v-else>{{ part.text }}</template>
            </template>
          </template>
          <template v-else>{{ props.sentenceEn }}</template>
        </p>

        <p v-if="props.showChinese && props.sentenceZh" class="text-lg text-ink-muted sm:text-xl">
          {{ props.sentenceZh }}
        </p>

        <slot name="wordCard" />
        <slot name="controls" />
        <slot name="footer" />
      </template>
    </div>
  </article>
</template>
