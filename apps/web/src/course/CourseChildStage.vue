<script setup lang="ts">
import { computed } from 'vue';
import { CLASSIC_STORIES } from '@telltale/contracts';
import { ClassroomRestCard, StorySpread } from '../classroom';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import MistakeReviewList from './MistakeReviewList.vue';
import { sampleById } from './sampleCatalog';
import type { CourseContext } from './types';

const props = defineProps<{
  course: CourseContext;
  title: string;
  sourceLabel: string;
}>();

const {
  stage,
  session,
  busy,
  chosen,
  sampleId,
  speechNotice,
  settings,
  sentenceIndex,
  exerciseIndex,
  selected,
  leftId,
  resolved,
  feedback,
  hint,
  lastAttempt,
  lesson,
  sentence,
  word,
  exercise,
  targetId,
  exerciseDone,
  progress,
  playback,
  playing,
  instruction,
  resumeInstruction,
  imageSource,
  favoriteWords,
  setFavorite,
  toggleAudio,
  speakText,
  showWord,
  visitSentence,
  practice,
  answer,
  retry,
  reviewMistake,
  showHint,
  chooseStory,
  resume,
  nextQuestion,
} = props.course;

const preparedSample = computed(() => sampleById(sampleId.value)!);
const classicStory = computed(() => {
  const id = lesson.value?.classicStoryId;
  return id ? CLASSIC_STORIES[id] : null;
});
const replay = computed(() =>
  lesson.value?.sentences.find((s) => s.id === exercise.value?.replaySentenceId),
);
const wordExample = computed(
  () => lesson.value?.sentences.find((s) => s.id === word.value?.sentenceId)?.en,
);

function selectLeft(id: string) {
  leftId.value = leftId.value === id ? null : id;
  selected.value = null;
  feedback.value = '';
}
function selectOption(id: string) {
  selected.value = selected.value === id ? null : id;
  feedback.value = '';
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-5">
    <!-- Choose Story -->
    <section v-if="stage === 'choose'" class="space-y-6 text-center">
      <div class="space-y-2">
        <UiBadge tone="warm" dot>和成人一起选故事</UiBadge>
        <h1 data-title tabindex="-1" class="font-serif text-3xl font-bold text-ink sm:text-4xl">
          {{ props.title }}
        </h1>
        <p class="mx-auto max-w-lg text-base text-ink-muted">{{ instruction }}</p>
      </div>

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2" role="group" aria-label="本课故事">
        <button
          type="button"
          :aria-pressed="chosen === 'custom'"
          :disabled="busy"
          :class="[
            'flex flex-col items-center gap-3 rounded-3xl border-2 bg-surface p-8 text-center transition-all cursor-pointer disabled:opacity-50',
            chosen === 'custom'
              ? 'border-forest shadow-[0_6px_0_var(--color-forest)]'
              : 'border-border hover:border-border-strong',
          ]"
          @click="chosen = 'custom'"
        >
          <span
            class="flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta-soft text-3xl text-terracotta-deep"
            aria-hidden="true"
          >
            ✎
          </span>
          <strong class="font-serif text-2xl font-bold text-ink">我的故事</strong>
          <span class="text-sm text-ink-muted">请成人记录我的故事</span>
          <UiBadge :tone="chosen === 'custom' ? 'forest' : 'neutral'">
            {{ chosen === 'custom' ? '✓ 已选择' : '选择这个故事' }}
          </UiBadge>
        </button>

        <button
          type="button"
          :aria-pressed="chosen === 'sample'"
          :disabled="busy"
          :class="[
            'flex flex-col items-center gap-3 rounded-3xl border-2 bg-mint/45 p-8 text-center transition-all cursor-pointer disabled:opacity-50',
            chosen === 'sample'
              ? 'border-forest shadow-[0_6px_0_var(--color-forest)]'
              : 'border-border hover:border-border-strong',
          ]"
          @click="chosen = 'sample'"
        >
          <span
            class="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface text-3xl text-forest"
            aria-hidden="true"
          >
            <UiIcon name="book" :size="30" />
          </span>
          <strong class="font-serif text-2xl font-bold text-ink">{{ preparedSample.title }}</strong>
          <span class="text-sm text-ink-muted">示例故事 · {{ preparedSample.theme }}</span>
          <UiBadge :tone="chosen === 'sample' ? 'forest' : 'neutral'">
            {{ chosen === 'sample' ? '✓ 已选择' : '选择这个故事' }}
          </UiBadge>
        </button>
      </div>

      <div>
        <UiButton
          variant="primary"
          size="child"
          :loading="busy"
          :disabled="!chosen"
          @click="chooseStory"
        >
          <span>{{ busy ? '正在准备…' : '开始' }}</span>
          <UiIcon name="arrow-right" :size="20" />
        </UiButton>
      </div>
    </section>

    <!-- Cover -->
    <template v-else-if="stage === 'cover' && lesson">
      <StorySpread
        mode="cover"
        :image-url="imageSource(lesson.sentences[0]?.imageUrl)"
        :image-alt="lesson.sentences[0]?.imageAlt ?? ''"
        :classic-artwork="Boolean(classicStory)"
        bookmark="封面"
        :eyebrow="props.sourceLabel"
        :title-en="lesson.titleEn"
        :title-zh="lesson.title"
      >
        <p class="text-base font-semibold text-forest">
          {{ lesson.sentences.length }} 句 · 5 张词卡 · 3 道练习
        </p>
        <p class="text-sm text-ink-muted">
          {{
            lesson.source === 'sample'
              ? '想听的时候，按一下播放。'
              : '可以自己读，也可以请成人陪你读。'
          }}
        </p>
        <div class="pt-2">
          <UiButton variant="primary" size="child" :disabled="busy" @click="visitSentence(0)">
            <span>开始读故事</span>
            <UiIcon name="arrow-right" :size="20" />
          </UiButton>
        </div>
      </StorySpread>
    </template>

    <!-- Listen / Read -->
    <template v-else-if="stage === 'listen' && sentence && lesson">
      <StorySpread
        mode="page"
        :image-url="imageSource(sentence.imageUrl)"
        :image-alt="sentence.imageAlt ?? ''"
        :classic-artwork="Boolean(classicStory)"
        :bookmark="String(sentenceIndex + 1)"
        :eyebrow="progress"
        :sentence-en="sentence.en"
        :sentence-zh="sentence.zh"
        :show-chinese="settings.showChinese"
        :playing="playback === 'audio' || playback === 'speech'"
      >
        <template #top>
          <div class="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="句子列表">
            <button
              v-for="(item, index) in lesson.sentences"
              :key="item.id"
              type="button"
              :aria-current="index === sentenceIndex ? 'true' : undefined"
              :aria-label="`第 ${index + 1} 句`"
              :disabled="busy"
              :class="[
                'inline-flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-bold tabular-nums cursor-pointer',
                index === sentenceIndex
                  ? 'border-forest bg-forest text-white'
                  : 'border-border bg-paper text-ink-muted hover:bg-mint hover:text-ink',
              ]"
              @click="visitSentence(index)"
            >
              {{ index + 1 }}
            </button>
          </div>
        </template>

        <template #controls>
          <div class="flex flex-wrap items-center gap-2.5">
            <UiButton
              v-if="sentence.audioUrl"
              variant="primary"
              size="lg"
              :disabled="busy"
              @click="toggleAudio(sentence.audioUrl)"
            >
              <UiIcon :name="playback === 'audio' ? 'stop' : 'play'" :size="18" />
              <span>{{ playback === 'audio' ? '停止播放' : '播放这句话' }}</span>
            </UiButton>
            <UiButton
              v-else
              variant="primary"
              size="lg"
              @click="playback === 'speech' ? toggleAudio(null) : speakText(sentence.en)"
            >
              <UiIcon :name="playback === 'speech' ? 'stop' : 'volume'" :size="18" />
              <span>{{ playback === 'speech' ? '停止朗读' : '朗读这句话' }}</span>
            </UiButton>
          </div>
          <UiAlert v-if="speechNotice" tone="info">{{ speechNotice }}</UiAlert>
        </template>

        <template #wordCard>
          <div class="space-y-3">
            <div class="flex flex-wrap gap-2" role="group" aria-label="故事词卡">
              <UiButton
                v-for="(item, index) in lesson.words"
                :key="item.id"
                variant="secondary"
                size="sm"
                :pressed="word?.id === item.id"
                @click="showWord(word?.id === item.id ? null : index)"
              >
                <span lang="en">{{ item.word }}</span>
              </UiButton>
            </div>

            <section
              v-if="word"
              :aria-label="`词卡 ${word.word}`"
              class="flex flex-wrap items-start justify-between gap-3 rounded-r-2xl border-l-4 border-terracotta bg-terracotta-soft px-4 py-3"
            >
              <div class="flex min-w-0 flex-1 items-start gap-3">
                <img
                  v-if="imageSource(word.imageUrl)"
                  :src="imageSource(word.imageUrl)"
                  :alt="word.meaning"
                  class="h-14 w-14 shrink-0 rounded-xl bg-surface object-contain p-1"
                />
                <div class="space-y-1">
                  <h2 lang="en" tabindex="-1" class="font-display text-lg font-extrabold text-ink">
                    {{ word.word }}
                  </h2>
                  <p class="text-sm font-semibold text-ink-muted">{{ word.meaning }}</p>
                  <p
                    v-if="wordExample"
                    lang="en"
                    class="font-display text-sm font-bold text-forest"
                  >
                    {{ wordExample }}
                  </p>
                  <div class="flex flex-wrap gap-2 pt-1">
                    <UiButton
                      variant="secondary"
                      size="sm"
                      :pressed="favoriteWords.some((item) => item.id === word!.id)"
                      :disabled="busy"
                      @click="
                        setFavorite(word.id, !favoriteWords.some((item) => item.id === word!.id))
                      "
                    >
                      收藏词卡
                    </UiButton>
                    <UiButton
                      variant="secondary"
                      size="sm"
                      @click="word.audioUrl ? toggleAudio(word.audioUrl) : speakText(word.word)"
                    >
                      {{ word.audioUrl && playback === 'audio' ? '停止播放' : '朗读这个词' }}
                    </UiButton>
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="关闭词卡"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface/70 hover:text-ink cursor-pointer"
                @click="showWord(null)"
              >
                ×
              </button>
            </section>
            <p v-else class="text-xs text-ink-muted">点击一个词语，看看它在故事里的意思。</p>
          </div>
        </template>

        <template #footer>
          <details class="rounded-xl border border-border bg-paper px-3.5 py-2 text-xs">
            <summary class="cursor-pointer font-semibold text-ink-muted">
              本课收藏（{{ favoriteWords.length }}）
            </summary>
            <p v-if="!favoriteWords.length" class="mt-2 text-ink-muted">
              打开一张词卡，选择“收藏词卡”即可加入这里。
            </p>
            <div v-else class="mt-2 flex flex-wrap gap-1.5">
              <UiButton
                v-for="item in favoriteWords"
                :key="item.id"
                variant="secondary"
                size="sm"
                @click="showWord(lesson.words.findIndex((entry) => entry.id === item.id))"
              >
                {{ item.word }} · {{ item.meaning }}
              </UiButton>
            </div>
          </details>
        </template>
      </StorySpread>

      <nav class="flex flex-wrap items-center justify-between gap-3 pt-1" aria-label="句子翻页">
        <UiButton
          variant="secondary"
          size="lg"
          :disabled="busy || sentenceIndex === 0"
          @click="visitSentence(sentenceIndex - 1)"
        >
          <UiIcon name="chevron-left" :size="18" />
          <span>上一句</span>
        </UiButton>
        <UiButton
          variant="primary"
          size="lg"
          :disabled="busy"
          @click="
            sentenceIndex < lesson.sentences.length - 1
              ? visitSentence(sentenceIndex + 1)
              : practice()
          "
        >
          <span>{{ sentenceIndex < lesson.sentences.length - 1 ? '下一句' : '去做练习' }}</span>
          <UiIcon name="arrow-right" :size="18" />
        </UiButton>
      </nav>
    </template>

    <!-- Practice -->
    <UiCard
      v-else-if="stage === 'practice' && exercise && lesson"
      variant="elevated"
      padding="lg"
      class="space-y-5"
    >
      <div class="space-y-2 text-center">
        <UiBadge tone="warm" dot
          >{{ props.sourceLabel }} · 练习 {{ exerciseIndex + 1 }} / 3</UiBadge
        >
        <h1 data-title tabindex="-1" class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ exercise.prompt }}
        </h1>
        <p
          v-if="exercise.sentence"
          lang="en"
          class="font-display text-2xl font-extrabold text-forest sm:text-3xl"
        >
          {{ exercise.sentence }}
        </p>
        <p class="text-sm text-ink-muted">{{ instruction }}</p>
      </div>

      <div v-if="exercise.type === 'match'" class="mx-auto grid w-full max-w-xl grid-cols-2 gap-4">
        <div class="flex flex-col gap-2.5">
          <UiButton
            v-for="item in exercise.left"
            :key="item.id"
            variant="secondary"
            size="child"
            block
            :pressed="leftId === item.id"
            :disabled="busy || Boolean(resolved[item.id])"
            @click="selectLeft(item.id)"
          >
            <span lang="en">{{ item.text }}</span>
            <small v-if="resolved[item.id]" class="text-xs">
              {{ resolved[item.id] === 'correct' ? '✓' : '已跳过' }}
            </small>
          </UiButton>
        </div>
        <div class="flex flex-col gap-2.5">
          <UiButton
            v-for="item in exercise.right"
            :key="item.id"
            variant="warm"
            size="child"
            block
            :pressed="selected === item.id"
            :disabled="busy || !leftId"
            @click="selectOption(item.id)"
          >
            {{ item.text }}
          </UiButton>
        </div>
      </div>

      <div v-else class="flex flex-wrap justify-center gap-3">
        <UiButton
          v-for="option in exercise.options"
          :key="option.id"
          variant="secondary"
          size="child"
          :pressed="selected === option.id"
          :disabled="busy || exerciseDone"
          @click="selectOption(option.id)"
        >
          <span lang="en">{{ option.text }}</span>
        </UiButton>
      </div>

      <UiAlert v-if="hint" tone="info">提示：{{ hint }}</UiAlert>
      <UiAlert v-if="feedback" :tone="lastAttempt?.result === 'incorrect' ? 'warning' : 'success'">
        <p>{{ feedback }}</p>
        <template #actions>
          <UiButton
            v-if="lastAttempt?.result === 'incorrect'"
            variant="secondary"
            size="sm"
            @click="retry"
          >
            再试一次
          </UiButton>
        </template>
      </UiAlert>

      <div class="flex flex-wrap items-center justify-center gap-2.5 border-t border-border pt-4">
        <UiButton
          v-if="replay?.audioUrl"
          variant="secondary"
          size="sm"
          @click="toggleAudio(replay.audioUrl, true)"
        >
          {{ playing ? '停止播放' : '再听一句' }}
        </UiButton>
        <UiButton variant="secondary" size="sm" :disabled="busy" @click="showHint">
          看看提示
        </UiButton>
        <UiButton
          variant="ghost"
          size="sm"
          :disabled="busy || exerciseDone || !targetId"
          @click="answer(true)"
        >
          先跳过这一项
        </UiButton>
      </div>

      <div class="flex justify-center pt-1">
        <UiButton
          v-if="exerciseDone"
          variant="primary"
          size="child"
          :disabled="busy"
          @click="nextQuestion"
        >
          <span>{{ exerciseIndex < 2 ? '下一题' : '完成本课' }}</span>
          <UiIcon name="arrow-right" :size="20" />
        </UiButton>
        <UiButton
          v-else
          variant="primary"
          size="child"
          :loading="busy"
          :disabled="!selected || !targetId"
          @click="answer(false)"
        >
          {{ busy ? '正在确认…' : '确认选择' }}
        </UiButton>
      </div>

      <MistakeReviewList
        :exercises="lesson.exercises"
        :mistakes="session?.mistakes ?? []"
        interactive
        :busy="busy"
        @answer="reviewMistake"
      />
    </UiCard>

    <!-- Rest -->
    <ClassroomRestCard
      v-else-if="stage === 'rest'"
      title="休息一下，没关系。"
      message="可以喝口水、伸伸懒腰。保持这个页面打开，刚才的选择会留在这里。"
      :resume-hint="`回来后可以这样做：${resumeInstruction}`"
    >
      <template #actions>
        <UiButton variant="primary" size="child" :disabled="busy" @click="resume">
          我准备好了，继续
        </UiButton>
      </template>
    </ClassroomRestCard>
  </div>
</template>
