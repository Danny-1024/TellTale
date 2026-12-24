<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type {
  CapabilitiesResponse,
  GradeBand,
  LessonData,
  LessonPlanResponse,
  PlanDuration,
} from '@telltale/contracts';
import { enrichLesson } from '../classroom/storyPath';
import { templatePlan } from './planning';
import { stageReport, type ClassReport } from '../classroom/session';
import SevenSteps from '../classroom/SevenSteps.vue';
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
const gradeBand = ref<GradeBand>('3-4');
const setupStep = ref<1 | 2>(1);
const preset = ref<LessonData | null>(null);
const prediction = ref('');
const checkingPlan = ref(false);
const busy = ref(false);
const activeStep = computed(() =>
  step.value === 'stage' ? 4 : step.value === 'preview' || busy.value ? 3 : setupStep.value,
);
const elapsed = ref([0, 0, 0]);
let mark = performance.now();
let away = document.hidden;
function timeIn(index: number) {
  const now = performance.now();
  if (index <= 3 && !away) elapsed.value[index - 1]! += now - mark;
  mark = now;
}
function visibility() {
  if (tab.value === 'class') timeIn(activeStep.value);
  away = document.hidden;
  mark = performance.now();
}
watch(
  [activeStep, tab],
  ([n], [last, previous]) => {
    if (previous === 'class') timeIn(last);
    else mark = performance.now();
    if (n !== last) window.scrollTo(0, 0);
  },
  { flush: 'sync' },
);
function leavePreset() {
  cancelPending();
  preset.value = null;
  prepared.value = null;
  checkingPlan.value = false;
  currentLesson.value = null;
  prediction.value = '';
  onSelectCover('', '');
  error.value = '';
  aiImageError.value = '';
}
function usePreset(result: string) {
  checkingPlan.value = false;
  if (!preset.value) return;
  prediction.value = result;
  currentLesson.value = preset.value;
  step.value = 'preview';
}
function chooseGrade(grade: GradeBand) {
  gradeBand.value = grade;
  if (preset.value && preset.value.gradeBand !== grade) {
    const id = sampleById(preset.value.sampleId)?.id;
    if (id) openSample(id, true);
    else leavePreset();
  }
}
function stopForSetup() {
  cancelPending();
  checkingPlan.value = false;
  step.value = 'setup';
  setupStep.value = 2;
}
function beginReading() {
  if (checkingPlan.value) {
    checkingPlan.value = false;
    stopForSetup();
    return;
  }
  cancelPending();
  step.value = 'stage';
}

const minutes = ref<PlanDuration>(25);
const groupSize = ref(4);
const prepared = ref<LessonPlanResponse | null>(null);
const panel = ref<InstanceType<typeof LessonPlanPanel> | null>(null);
const plan = computed(
  () =>
    prepared.value ??
    templatePlan({
      theme: currentLesson.value?.title.slice(0, 40) || '我们的故事',
      gradeBand: gradeBand.value,
      minutes: minutes.value,
      groupSize: groupSize.value,
      useAI: false,
    }),
);
let pending: AbortController | undefined;
function cancelPending() {
  pending?.abort();
  pending = undefined;
  busy.value = false;
  aiImageBusy.value = false;
}
function composePlan(value: LessonPlanResponse) {
  leavePreset();
  prepared.value = value;
  gradeBand.value = value.gradeBand;
  minutes.value = value.minutes;
  groupSize.value = value.groupSize;
  storyText.value = '今天，我们一起讲一个关于「' + value.theme + '」的故事。';
  elapsed.value = [0, 0, 0];
  mark = performance.now();
  setupStep.value = 2;
  step.value = 'setup';
  tab.value = 'class';
  window.scrollTo(0, 0);
}
function fromPlan(value: LessonPlanResponse, lesson: LessonData, start: boolean) {
  cancelPending();
  const same =
    prepared.value === value &&
    currentLesson.value?.sampleId === lesson.sampleId &&
    currentLesson.value?.titleEn === lesson.titleEn;
  prepared.value = value;
  gradeBand.value = value.gradeBand;
  minutes.value = value.minutes;
  groupSize.value = value.groupSize;
  currentLesson.value = lesson;
  storyText.value = '';
  if (!same) onSelectCover(lesson.coverIllustration, '本课插图');
  aiImageError.value = '';
  tab.value = 'class';
  preset.value = lesson;
  prediction.value = '';
  setupStep.value = 2;
  elapsed.value = [0, 0, 0];
  mark = performance.now();
  checkingPlan.value = !start;
  step.value = start ? 'setup' : 'preview';
  window.scrollTo(0, 0);
}
function updatePreview(lesson: LessonData) {
  currentLesson.value = lesson;
  if (preset.value) preset.value = lesson;
  if (prepared.value) panel.value?.syncLesson(lesson);
}
watch([minutes, groupSize], () => {
  if (
    prepared.value &&
    (minutes.value !== prepared.value.minutes || groupSize.value !== prepared.value.groupSize)
  )
    prepared.value = null;
});
function editPlan() {
  if (prepared.value) {
    tab.value = 'plan';
  } else step.value = 'setup';
  window.scrollTo(0, 0);
}
const storyText = ref('');
const selectedCover = ref('');
const selectedCoverCredit = ref('自动生成本地插图');
const currentLesson = ref<LessonData | null>(null);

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
  { value: 'plan', label: '20–30 分钟备课' },
];

const effectiveCover = computed(
  () => selectedCover.value || currentLesson.value?.coverIllustration || '/valley.svg',
);

const highlightSamples = computed(() => route.query.demo === '1');

function onSelectCover(url: string, credit: string) {
  if (selectedCover.value.startsWith('blob:') && selectedCover.value !== url)
    URL.revokeObjectURL(selectedCover.value);
  selectedCover.value = url;
  selectedCoverCredit.value = credit;
}

function openSample(id: SampleId, pickGrade = false) {
  cancelPending();
  prepared.value = null;
  const sample = sampleById(id);
  const lesson = buildSampleLesson(id, gradeBand.value);
  currentLesson.value = enrichLesson(lesson);
  onSelectCover(lesson.coverIllustration, '');
  selectedCoverCredit.value =
    sample?.theme === '经典故事' ? 'Milo Winter · 1919 公共领域插图' : 'TellTale 内置示例插图';
  error.value = '';
  aiImageError.value = '';
  preset.value = currentLesson.value;
  prediction.value = '';
  setupStep.value = pickGrade ? 1 : 2;
  step.value = 'setup';
  window.scrollTo(0, 0);
}

async function handleGenerate() {
  if (busy.value) return;
  checkingPlan.value = false;
  if (preset.value) leavePreset();
  error.value = '';
  aiImageError.value = '';
  cancelPending();
  const req = (pending = new AbortController());
  busy.value = true;
  try {
    const lesson = await generateLesson(
      {
        story: storyText.value,
        gradeBand: gradeBand.value,
      },
      req.signal,
    );
    if (req.signal.aborted) return;
    currentLesson.value = enrichLesson(lesson);
    if (prepared.value) panel.value?.syncLesson(currentLesson.value);
    if (!selectedCover.value) {
      selectedCoverCredit.value = '本地免费插图';
    }
    step.value = 'preview';
  } catch (cause) {
    if (req.signal.aborted) return;
    error.value =
      cause instanceof Error ? cause.message : '生成故事失败，可以先点击下方示范故事立刻开始上课。';
  } finally {
    if (!req.signal.aborted) busy.value = false;
  }
}

async function handleAiImage() {
  if (!currentLesson.value) return;
  cancelPending();
  const req = (pending = new AbortController());
  aiImageBusy.value = true;
  aiImageError.value = '';
  try {
    const { imageDataUrl } = await generateAiCover(
      {
        titleEn: currentLesson.value.titleEn,
        storyHint: currentLesson.value.sentences[0]?.en ?? currentLesson.value.titleEn,
      },
      req.signal,
    );
    if (req.signal.aborted) return;
    onSelectCover(imageDataUrl, 'AI 生成绘本配图');
    selectedCoverCredit.value = 'AI 生成绘本配图';
  } catch (cause) {
    if (req.signal.aborted) return;
    aiImageError.value =
      cause instanceof Error ? cause.message : '生成 AI 配图失败，已保留当前插图。';
  } finally {
    if (!req.signal.aborted) aiImageBusy.value = false;
  }
}

function startNewStory() {
  elapsed.value = [0, 0, 0];
  mark = performance.now();
  preset.value = null;
  prediction.value = '';
  setupStep.value = 1;
  currentLesson.value = null;
  storyText.value = '';
  prepared.value = null;
  cancelPending();
  onSelectCover('', '');
  selectedCoverCredit.value = '自动生成本地插图';
  error.value = '';
  aiImageError.value = '';
  step.value = 'setup';
}

function goToImpact(report: ClassReport) {
  stageReport(report);
  void router.push('/impact');
}
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibility);
  cancelPending();
  onSelectCover('', '');
});
watch(tab, () => cancelPending());

function syncFromRoute() {
  if (route.query.tab === 'plan') {
    tab.value = 'plan';
    return;
  }
  const sampleId = typeof route.query.sample === 'string' ? route.query.sample : '';
  if (sampleId && sampleById(sampleId)) {
    tab.value = 'class';
    openSample(sampleId as SampleId, true);
  }
}

watch(
  () => [route.query.tab, route.query.sample],
  () => syncFromRoute(),
);

onMounted(async () => {
  document.addEventListener('visibilitychange', visibility);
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
    :prediction="prediction"
    :elapsed-before="elapsed"
    :plan="plan"
    :cover-image="effectiveCover"
    :cover-credit="selectedCoverCredit"
    :speech-enabled="capabilities.speech"
    @back-to-edit="step = 'preview'"
    @new-story="startNewStory"
    @go-impact="goToImpact"
  />

  <PublicShell
    v-show="step !== 'stage' || tab === 'plan'"
    title="故事课堂 & 备课"
    subtitle="选一本故事直接上课，或先生成一份能带着全组一起玩的教案。"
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
      </div>

      <SevenSteps v-if="tab === 'class'" :step="activeStep" />
      <details v-if="tab === 'class' && step !== 'stage'" class="text-sm text-ink-muted">
        <summary class="cursor-pointer text-forest font-bold">
          教师助手 · {{ plan.steps[activeStep - 1]?.title }} · 建议
          {{ plan.steps[activeStep - 1]?.minutes }} 分钟
        </summary>
        <div class="rounded-2xl p-4 bg-mint/40 space-y-2 mt-2">
          <p>{{ plan.steps[activeStep - 1]?.action }}</p>
          <p class="font-bold">{{ plan.steps[activeStep - 1]?.prompt }}</p>
          <p>备选 · {{ plan.steps[activeStep - 1]?.backup }}</p>
        </div>
      </details>
      <div v-show="tab === 'plan'">
        <LessonPlanPanel
          ref="panel"
          :generation-enabled="capabilities.generation"
          @compose="composePlan"
          @start="(p, l) => fromPlan(p, l, true)"
          @preview="(p, l) => fromPlan(p, l, false)"
        />
      </div>
      <div
        v-if="tab === 'class' && step === 'preview' && currentLesson"
        class="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-mint px-5 py-3 font-semibold text-forest"
      >
        <span>{{ plan.theme }} · {{ plan.groupSize }} 人 · {{ plan.minutes }} 分钟</span>
        <button v-if="prepared" class="cursor-pointer underline" @click="editPlan">返回备课</button>
        <span v-if="prediction" class="text-sm">{{ prediction }}</span>
      </div>

      <LessonPreviewPanel
        v-if="tab === 'class' && step === 'preview' && currentLesson"
        :lesson="currentLesson"
        :cover-image="effectiveCover"
        :cover-credit="selectedCoverCredit"
        :checking-plan="checkingPlan"
        :ai-image-enabled="capabilities.aiImage"
        :ai-image-busy="aiImageBusy"
        :ai-image-error="aiImageError"
        @update:lesson="updatePreview"
        @generate-ai-image="handleAiImage"
        @back="stopForSetup"
        @start="beginReading"
      />

      <LessonSetupPanel
        v-if="tab === 'class' && step === 'setup'"
        v-model:minutes="minutes"
        v-model:group-size="groupSize"
        :step="setupStep"
        :preset="preset"
        :grade-band="gradeBand"
        :story-text="storyText"
        :selected-cover="selectedCover"
        :selected-cover-credit="selectedCoverCredit"
        :busy="busy"
        :error="error"
        :speech-enabled="capabilities.speech"
        :generation-enabled="capabilities.generation"
        :highlight-samples="highlightSamples"
        @step="
          (n) => {
            cancelPending();
            setupStep = n;
          }
        "
        @leave-preset="leavePreset"
        @use-preset="usePreset"
        @update:grade-band="chooseGrade"
        @update:story-text="(val) => (storyText = val)"
        @select-cover="onSelectCover"
        @generate="handleGenerate"
        @open-sample="(id) => openSample(id)"
      />
    </div>
  </PublicShell>
</template>
