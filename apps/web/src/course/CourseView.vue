<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { CapabilitiesResponse, GradeBand, LessonData } from '@telltale/contracts';
import { StoryStage } from '../classroom';
import PublicShell from '../layouts/PublicShell.vue';
import { UiSegmented } from '../ui';
import { fetchCapabilities, generateAiCover, generateLesson } from './api';
import LessonPlanPanel from './LessonPlanPanel.vue';
import LessonPreviewPanel from './LessonPreviewPanel.vue';
import LessonSetupPanel from './LessonSetupPanel.vue';
import { buildSampleLesson, sampleById, type SampleId } from './sampleCatalog';

const route = useRoute();
const router = useRouter();

type TabMode = 'class' | 'plan';
type ClassStep = 'setup' | 'preview' | 'stage';

const tab = ref<TabMode>(route.query.tab === 'plan' ? 'plan' : 'class');
const step = ref<ClassStep>('setup');
const gradeBand = ref<GradeBand>('1-2');
const storyText = ref('');
const selectedCover = ref('');
const selectedCoverCredit = ref('自动生成本地插图');
const currentLesson = ref<LessonData | null>(null);
const busy = ref(false);
const error = ref('');
const aiImageBusy = ref(false);
const aiImageError = ref('');

const capabilities = ref<CapabilitiesResponse>({
  generation: true,
  speech: false,
  aiImage: false,
  recordProtected: true,
  version: '',
});

const tabOptions = [
  { value: 'class', label: '上故事课' },
  { value: 'plan', label: '20 分钟备课' },
];

const effectiveCover = computed(
  () => selectedCover.value || currentLesson.value?.coverIllustration || '/valley.svg',
);

const highlightSamples = computed(() => route.query.demo === '1');

function onSelectCover(url: string, credit: string) {
  selectedCover.value = url;
  selectedCoverCredit.value = credit;
}

function openSample(id: SampleId) {
  const sample = sampleById(id);
  const lesson = buildSampleLesson(id, gradeBand.value);
  currentLesson.value = lesson;
  selectedCover.value = lesson.coverIllustration;
  selectedCoverCredit.value =
    sample?.theme === '经典故事' ? 'Milo Winter · 1919 公共领域插图' : 'TellTale 内置示例插图';
  error.value = '';
  aiImageError.value = '';
  step.value = 'preview';
}

async function handleGenerate() {
  error.value = '';
  aiImageError.value = '';
  busy.value = true;
  try {
    const lesson = await generateLesson({
      story: storyText.value,
      gradeBand: gradeBand.value,
    });
    currentLesson.value = lesson;
    if (!selectedCover.value) {
      selectedCoverCredit.value = '本地免费插图';
    }
    step.value = 'preview';
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : '生成故事失败，可以先点击下方示范故事立刻开始上课。';
  } finally {
    busy.value = false;
  }
}

async function handleAiImage() {
  if (!currentLesson.value) return;
  aiImageBusy.value = true;
  aiImageError.value = '';
  try {
    const { imageDataUrl } = await generateAiCover({
      titleEn: currentLesson.value.titleEn,
      storyHint: currentLesson.value.sentences[0]?.en ?? currentLesson.value.titleEn,
    });
    selectedCover.value = imageDataUrl;
    selectedCoverCredit.value = 'AI 生成绘本配图';
  } catch (cause) {
    aiImageError.value =
      cause instanceof Error ? cause.message : '生成 AI 配图失败，已保留当前插图。';
  } finally {
    aiImageBusy.value = false;
  }
}

function startNewStory() {
  currentLesson.value = null;
  storyText.value = '';
  selectedCover.value = '';
  selectedCoverCredit.value = '自动生成本地插图';
  error.value = '';
  aiImageError.value = '';
  step.value = 'setup';
}

function goToImpact() {
  void router.push({
    path: '/impact',
    query: {
      grade: currentLesson.value?.gradeBand ?? gradeBand.value,
      stories: '1',
    },
  });
}

function syncFromRoute() {
  if (route.query.tab === 'plan') {
    tab.value = 'plan';
    return;
  }
  const sampleId = typeof route.query.sample === 'string' ? route.query.sample : '';
  if (sampleId && sampleById(sampleId)) {
    tab.value = 'class';
    openSample(sampleId as SampleId);
  }
}

watch(
  () => [route.query.tab, route.query.sample],
  () => syncFromRoute(),
);

onMounted(async () => {
  syncFromRoute();
  try {
    capabilities.value = await fetchCapabilities();
  } catch {
    capabilities.value = {
      generation: false,
      speech: false,
      aiImage: false,
      recordProtected: true,
      version: '',
    };
  }
});
</script>

<template>
  <!-- Full-screen zero-PIN storybook stage -->
  <StoryStage
    v-if="tab === 'class' && step === 'stage' && currentLesson"
    :lesson="currentLesson"
    :cover-image="effectiveCover"
    :cover-credit="selectedCoverCredit"
    :speech-enabled="capabilities.speech"
    @back-to-edit="step = 'preview'"
    @new-story="startNewStory"
    @go-impact="goToImpact"
  />

  <PublicShell
    v-else
    title="故事课堂 & 备课"
    subtitle="零登录、零口令、零邀请码：直接选年级讲故事，或一键生成 20 分钟教案。"
    show-page-header
  >
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <UiSegmented
          :model-value="tab"
          :options="tabOptions"
          label="切换上课或备课"
          @update:model-value="(val) => (tab = val as TabMode)"
        />
        <RouterLink
          to="/impact"
          class="text-sm font-semibold text-forest no-underline hover:underline"
        >
          课后 1 分钟登记 &amp; 查看公益数据 →
        </RouterLink>
      </div>

      <LessonPlanPanel v-if="tab === 'plan'" :generation-enabled="capabilities.generation" />

      <LessonPreviewPanel
        v-else-if="step === 'preview' && currentLesson"
        :lesson="currentLesson"
        :cover-image="effectiveCover"
        :cover-credit="selectedCoverCredit"
        :ai-image-enabled="capabilities.aiImage"
        :ai-image-busy="aiImageBusy"
        :ai-image-error="aiImageError"
        @update:lesson="(val) => (currentLesson = val)"
        @generate-ai-image="handleAiImage"
        @back="step = 'setup'"
        @start="step = 'stage'"
      />

      <LessonSetupPanel
        v-else
        :grade-band="gradeBand"
        :story-text="storyText"
        :selected-cover="selectedCover"
        :selected-cover-credit="selectedCoverCredit"
        :busy="busy"
        :error="error"
        :speech-enabled="capabilities.speech"
        :generation-enabled="capabilities.generation"
        :highlight-samples="highlightSamples"
        @update:grade-band="(val) => (gradeBand = val)"
        @update:story-text="(val) => (storyText = val)"
        @select-cover="onSelectCover"
        @generate="handleGenerate"
        @open-sample="openSample"
      />
    </div>
  </PublicShell>
</template>
