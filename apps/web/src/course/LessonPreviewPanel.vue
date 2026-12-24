<script setup lang="ts">
import { lessonWarning } from './planning';
import { computed } from 'vue';
import type { LessonData } from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';

const props = withDefaults(
  defineProps<{
    lesson: LessonData;
    checkingPlan?: boolean;
    coverImage: string;
    coverCredit: string;
    aiImageEnabled?: boolean;
    aiImageBusy?: boolean;
    aiImageError?: string;
  }>(),
  {
    checkingPlan: false,
    aiImageEnabled: false,
    aiImageBusy: false,
    aiImageError: '',
  },
);

const warning = computed(() => lessonWarning(props.lesson));
const emit = defineEmits<{
  'update:lesson': [value: LessonData];
  generateAiImage: [];
  back: [];
  start: [];
}>();

function updateTitle(field: 'title' | 'titleEn', value: string) {
  emit('update:lesson', { ...props.lesson, [field]: value });
}

function updateSentence(index: number, field: 'en' | 'zh', value: string) {
  const sentences = props.lesson.sentences.map((s, i) =>
    i === index ? { ...s, [field]: value, ...(field === 'en' ? { audioUrl: undefined } : {}) } : s,
  );
  emit('update:lesson', { ...props.lesson, sentences });
}

function updateWord(index: number, field: 'word' | 'meaning', value: string) {
  const words = props.lesson.words.map((w, i) =>
    i === index ? { ...w, [field]: value, audioUrl: undefined, illustration: undefined } : w,
  );
  emit('update:lesson', { ...props.lesson, words });
}
</script>

<template>
  <UiCard variant="elevated" padding="lg" class="space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <UiBadge tone="warm" dot>第 3 步 · 绘本已生成</UiBadge>
        <h2 class="font-serif text-2xl font-bold text-ink">我们的故事和五个词</h2>
        <p class="text-sm text-ink-muted">
          如需调整措辞可直接修改输入框，{{
            checkingPlan ? '预览确认后，从讲故事开课。' : '满意后点「进入听读」开始听故事。'
          }}
        </p>
      </div>
      <div class="flex flex-wrap gap-2.5">
        <UiButton variant="secondary" @click="emit('back')">
          <UiIcon name="chevron-left" :size="16" />
          <span>返回修改故事</span>
        </UiButton>
        <UiButton variant="primary" size="lg" :disabled="!!warning" @click="emit('start')">
          <span>{{ checkingPlan ? '从讲故事开课' : '进入听读' }}</span>
          <UiIcon name="arrow-right" :size="18" />
        </UiButton>
      </div>
    </div>

    <p v-if="warning" role="alert" class="text-sm font-bold text-ink">{{ warning }}</p>
    <div class="grid grid-cols-1 gap-6 md:grid-cols-12">
      <!-- Cover preview + optional AI image button -->
      <div class="space-y-3 md:col-span-4">
        <div class="overflow-hidden rounded-2xl border border-border bg-surface-subtle">
          <img
            :src="props.coverImage || props.lesson.coverIllustration"
            :alt="props.lesson.title"
            class="aspect-square w-full object-cover"
          />
        </div>
        <p class="text-xs text-ink-muted">封面来源：{{ props.coverCredit }}</p>
        <UiButton
          v-if="props.aiImageEnabled"
          variant="warm"
          size="sm"
          block
          :disabled="props.aiImageBusy"
          @click="emit('generateAiImage')"
        >
          <UiIcon name="sparkles" :size="16" />
          <span>{{ props.aiImageBusy ? '正在生成 AI 配图…' : '用 AI 生成绘本配图' }}</span>
        </UiButton>
        <UiAlert v-if="props.aiImageError" tone="warning">{{ props.aiImageError }}</UiAlert>
      </div>

      <!-- Editable titles + sentences -->
      <div class="space-y-4 md:col-span-8">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="block space-y-1">
            <span class="text-xs font-bold text-ink-muted">中文标题</span>
            <input
              :value="props.lesson.title"
              type="text"
              class="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-bold text-ink focus:border-forest focus:outline-none"
              @input="updateTitle('title', ($event.target as HTMLInputElement).value)"
            />
          </label>
          <label class="block space-y-1">
            <span class="text-xs font-bold text-ink-muted">英文标题</span>
            <input
              :value="props.lesson.titleEn"
              type="text"
              lang="en"
              class="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-bold text-forest focus:border-forest focus:outline-none"
              @input="updateTitle('titleEn', ($event.target as HTMLInputElement).value)"
            />
          </label>
        </div>

        <div class="space-y-2.5">
          <p class="text-xs font-bold text-ink-muted">
            故事句子（共 {{ props.lesson.sentences.length }} 句）
          </p>
          <div
            v-for="(s, idx) in props.lesson.sentences"
            :key="idx"
            class="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface-subtle/60 p-3 sm:grid-cols-12"
          >
            <div class="flex items-center sm:col-span-1">
              <span
                class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-mint text-xs font-bold text-forest"
              >
                {{ idx + 1 }}
              </span>
            </div>
            <input
              :value="s.en"
              type="text"
              lang="en"
              :aria-label="`第 ${idx + 1} 句英文`"
              class="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink focus:border-forest focus:outline-none sm:col-span-6"
              @input="updateSentence(idx, 'en', ($event.target as HTMLInputElement).value)"
            />
            <input
              :value="s.zh"
              type="text"
              :aria-label="`第 ${idx + 1} 句中文`"
              class="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink-muted focus:border-forest focus:outline-none sm:col-span-5"
              @input="updateSentence(idx, 'zh', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 5 editable word cards -->
    <div class="space-y-2.5 border-t border-border pt-5">
      <p class="text-xs font-bold text-ink-muted">{{ lesson.words.length }} 张核心词卡</p>
      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
        <div
          v-for="(w, idx) in props.lesson.words"
          :key="idx"
          class="space-y-1.5 rounded-xl border border-border bg-mint/35 p-3"
        >
          <input
            :value="w.word"
            type="text"
            lang="en"
            :aria-label="`词卡 ${idx + 1} 英文`"
            class="w-full rounded-lg border border-border bg-surface px-2.5 py-1 text-center font-display text-sm font-extrabold text-forest focus:border-forest focus:outline-none"
            @input="updateWord(idx, 'word', ($event.target as HTMLInputElement).value)"
          />
          <input
            :value="w.meaning"
            type="text"
            :aria-label="`词卡 ${idx + 1} 中文`"
            class="w-full rounded-lg border border-border bg-surface px-2.5 py-1 text-center text-xs text-ink focus:border-forest focus:outline-none"
            @input="updateWord(idx, 'meaning', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
      <UiButton variant="secondary" @click="emit('back')">返回修改</UiButton>
      <UiButton variant="primary" size="lg" :disabled="!!warning" @click="emit('start')">
        <span>{{ checkingPlan ? '从讲故事开课' : '进入听读' }}</span>
        <UiIcon name="arrow-right" :size="18" />
      </UiButton>
    </div>
  </UiCard>
</template>
