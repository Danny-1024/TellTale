<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, watch } from 'vue';
import { CLASSIC_STORIES } from '@telltale/contracts';
import { StageTopBar } from '../classroom';
import AdultProof from '../family/AdultProof.vue';
import { UiAlert, UiButton, UiModal } from '../ui';
import CourseChildStage from './CourseChildStage.vue';
import CoursePrepareView from './CoursePrepareView.vue';
import CourseSummaryView from './CourseSummaryView.vue';
import { adjacentSentence } from './experience';
import { useCourse } from './useCourse';

const course = useCourse();
const {
  proof,
  stage,
  session,
  review,
  busy,
  error,
  loading,
  playback,
  settings,
  sentenceIndex,
  exerciseIndex,
  exerciseDone,
  dialog,
  lesson,
  progress,
  isChild,
  instruction,
  helpNotice,
  endDialog,
  readInstruction,
  visitSentence,
  showHint,
  adultHelp,
  rest,
  finish,
  unlockAdult,
  prepareNextLesson,
  close,
} = course;

const title = computed(
  () =>
    ({
      home: '让故事陪伴英语学习',
      setup: '先由成人准备',
      choose: '选择本课故事',
      input: '把故事讲给我们',
      waiting:
        session.value?.job?.kind === 'audio'
          ? '正在准备英语朗读'
          : session.value?.job?.kind === 'images'
            ? '正在准备配图'
            : '故事正在准备',
      review: '把关每一句话',
      report: '本课练习报告',
      cover: '今天的故事',
      listen: '听读故事',
      practice: '一起做练习',
      rest: '休息一下',
      summary: '把今天的收获带回家',
      book: '我的故事书',
      recover: '重新打开本课',
      expired: '这一课已结束',
      'generation-error': '故事还没有准备好',
    })[stage.value] ?? 'TellTale English',
);

const sourceLabel = computed(() => {
  const id = (review.value?.lesson ?? lesson.value)?.classicStoryId;
  if (id && CLASSIC_STORIES[id]) return '示例故事 · 经典故事 · 伊索寓言';
  if (lesson.value?.source === 'sample') return '示例故事';
  if (lesson.value?.source !== 'custom') return '英语故事课';
  return lesson.value.sentences.some((item) => item.imageUrl)
    ? lesson.value.illustrationSource === 'local'
      ? '我的故事 · AI 生成文字 · 素材配图'
      : '我的故事 · AI 生成文字和配图'
    : '我的故事 · AI 生成文字';
});

const dialogTitle = computed(
  () =>
    ({
      adult: '进入课程设置',
      help: '我们一步一步来',
      end: '今天先到这里？',
      close: '结束并清理本课',
      next: '准备下一课',
      guide: '如何开始一节故事课',
      privacy: '本课的数据怎样使用',
    })[dialog.value ?? 'guide'],
);

const isPrepStage = computed(() =>
  ['home', 'setup', 'input', 'waiting', 'generation-error', 'review'].includes(stage.value),
);
const isChildStage = computed(() =>
  ['choose', 'cover', 'listen', 'practice', 'rest'].includes(stage.value),
);

function focusTitle() {
  document.querySelector<HTMLElement>('main [data-title]')?.focus();
}

function onCourseKey(event: KeyboardEvent) {
  if (dialog.value || document.querySelector('dialog[open]') || stage.value !== 'listen') return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const target = event.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return;
  }
  event.preventDefault();
  const next = adjacentSentence(
    sentenceIndex.value,
    lesson.value?.sentences.length ?? 0,
    event.key === 'ArrowLeft' ? -1 : 1,
  );
  if (next !== null) void visitSentence(next);
}

onMounted(() => document.addEventListener('keydown', onCourseKey));
onUnmounted(() => document.removeEventListener('keydown', onCourseKey));

watch([stage, sentenceIndex, exerciseIndex], async () => {
  await nextTick();
  document.title = `${title.value} · TellTale English`;
  if (!dialog.value) focusTitle();
});
</script>

<template>
  <div
    class="tt-root flex min-h-dvh flex-col bg-paper text-ink"
    :class="{ 'reduce-motion': settings.reduceMotion, 'tt-child-stage': isChild }"
  >
    <AdultProof ref="proof" />
    <a class="tt-skip-link" href="#course-main" @click.prevent="focusTitle">跳到当前任务</a>

    <StageTopBar
      v-if="session && isChild"
      :progress-text="`${title} · ${progress}`"
      show-help
      :show-rest="stage !== 'rest'"
      lock-label="成人设置"
      :busy="busy"
      @brand-click="dialog = 'close'"
      @open-help="dialog = 'help'"
      @open-rest="rest"
      @open-lock="dialog = 'adult'"
    />

    <header v-else class="border-b border-border bg-surface">
      <div
        class="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <a
          href="/"
          class="inline-flex min-h-10 items-center gap-2 no-underline text-ink"
          @click="session ? ($event.preventDefault(), (dialog = 'close')) : undefined"
        >
          <img src="/telli.svg" width="36" height="36" alt="" />
          <span class="font-serif text-lg font-bold tracking-tight" lang="en"
            >TellTale English</span
          >
        </a>
        <nav class="flex items-center gap-4 text-sm font-semibold text-ink-muted" aria-label="页面">
          <RouterLink to="/guide" class="no-underline hover:text-forest">使用指南</RouterLink>
          <RouterLink to="/privacy" class="no-underline hover:text-forest">隐私说明</RouterLink>
          <RouterLink to="/about" class="no-underline hover:text-forest">关于</RouterLink>
        </nav>
      </div>
    </header>

    <main
      id="course-main"
      class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
      :aria-busy="busy"
    >
      <UiAlert v-if="error" tone="danger" dismissible @dismiss="error = ''">{{ error }}</UiAlert>
      <UiAlert v-if="helpNotice && !dialog" tone="info">{{ helpNotice }}</UiAlert>

      <p v-if="loading" class="py-12 text-center text-sm text-ink-muted" role="status">
        正在打开 TellTale…
      </p>
      <CoursePrepareView v-else-if="isPrepStage" :course="course" :title="title" />
      <CourseChildStage
        v-else-if="isChildStage"
        :course="course"
        :title="title"
        :source-label="sourceLabel"
      />
      <CourseSummaryView v-else :course="course" :title="title" :source-label="sourceLabel" />
    </main>

    <UiModal :open="Boolean(dialog)" :title="dialogTitle" @close="dialog = null">
      <template v-if="dialog === 'adult'">
        <p class="text-sm text-ink-muted">
          {{
            session?.phase === 'prepare'
              ? '请成人陪同调整本课设置。'
              : '学习中的课程会在进入设置后结束，已提交的练习仍可查看。'
          }}
        </p>
        <UiAlert v-if="error" tone="danger" class="mt-3">{{ error }}</UiAlert>
      </template>

      <template v-else-if="dialog === 'help'">
        <div class="space-y-3 text-sm text-ink-muted">
          <p>{{ instruction }}</p>
          <UiAlert v-if="helpNotice" tone="info">{{ helpNotice }}</UiAlert>
          <UiAlert v-if="error" tone="danger">{{ error }}</UiAlert>
          <p class="text-xs">步骤由 AI 朗读</p>
          <div class="flex flex-wrap gap-2">
            <UiButton variant="secondary" size="sm" @click="readInstruction">
              {{ playback === 'instruction' ? '停止朗读' : '重听步骤' }}
            </UiButton>
            <UiButton
              v-if="stage === 'practice' && !exerciseDone"
              variant="secondary"
              size="sm"
              :disabled="busy"
              @click="showHint"
            >
              查看本题提示
            </UiButton>
            <UiButton variant="secondary" size="sm" :disabled="busy" @click="adultHelp">
              请成人陪我看一看
            </UiButton>
            <UiButton
              v-if="stage !== 'rest'"
              variant="secondary"
              size="sm"
              :disabled="busy"
              @click="rest"
            >
              休息一下
            </UiButton>
            <UiButton variant="danger" size="sm" :disabled="busy" @click="dialog = endDialog">
              结束本课
            </UiButton>
          </div>
        </div>
      </template>

      <template v-else-if="dialog === 'end'">
        <p class="text-sm text-ink-muted">
          本课已经提交的练习会出现在结果页。还没有选择的题目不会算作答错。
        </p>
      </template>

      <template v-else-if="dialog === 'next'">
        <div class="space-y-2 text-sm text-ink-muted">
          <p v-if="session?.kind === 'family'">
            请成人确认采用本课建议。已保存的学习记录和审核版本会保留，返回原档案后可以调整下一课设置。
          </p>
          <p v-else>
            请成人确认。当前课堂的故事、配图、收藏和练习记录将清理，已下载的作品由设备保管。
          </p>
          <p>下一课将继承本课难度和显示设置，并显示已采用的陪伴建议。</p>
        </div>
      </template>

      <template v-else-if="dialog === 'close'">
        <p class="text-sm text-ink-muted">
          {{
            session?.kind === 'family'
              ? '将关闭本课，已保存的家庭学习记录仍可由成人验证查看。'
              : '本课故事、练习和记录将关闭访问并从在线课堂清理。请先下载需要保留的作品。共享设备上的下载文件请自行移走或删除。'
          }}
        </p>
      </template>

      <template #actions>
        <template v-if="dialog === 'adult'">
          <UiButton variant="secondary" @click="dialog = null">取消</UiButton>
          <UiButton variant="primary" :loading="busy" @click="unlockAdult">确认进入</UiButton>
        </template>
        <template v-else-if="dialog === 'help'">
          <UiButton variant="primary" @click="dialog = null">我知道了</UiButton>
        </template>
        <template v-else-if="dialog === 'end'">
          <UiButton variant="secondary" @click="dialog = null">继续学习</UiButton>
          <UiButton variant="primary" :loading="busy" @click="finish('early')">
            结束并看看收获
          </UiButton>
        </template>
        <template v-else-if="dialog === 'next'">
          <UiButton variant="secondary" :disabled="busy" @click="dialog = null">留在本课</UiButton>
          <UiButton variant="primary" :loading="busy" @click="prepareNextLesson">
            清理本课并准备下一课
          </UiButton>
        </template>
        <template v-else-if="dialog === 'close'">
          <UiButton variant="secondary" @click="dialog = null">留在本课</UiButton>
          <UiButton variant="danger" :loading="busy" @click="close">确认结束本课</UiButton>
        </template>
        <template v-else>
          <UiButton variant="primary" @click="dialog = null">知道了</UiButton>
        </template>
      </template>
    </UiModal>
  </div>
</template>
