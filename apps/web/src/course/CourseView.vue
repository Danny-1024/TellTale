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
const minutes = ref<PlanDuration>(25);
const groupSize = ref(4);
const storyText = ref('');
const selectedCover = ref('');
const selectedCoverCredit = ref('默认本地插图');
const currentLesson = ref<LessonData | null>(null);
const prepared = ref<LessonPlanResponse | null>(null);
const panel = ref<InstanceType<typeof LessonPlanPanel> | null>(null);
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
  { value: 'plan', label: '20–30 分钟备课' },
];

const flowSteps = [
  { id: 1, label: '讲故事' },
  { id: 2, label: '微调' },
  { id: 3, label: '听读游戏' },
  { id: 4, label: '绘本记录' },
] as const;

const compactStep = computed(() =>
  step.value === 'stage' ? 3 : step.value === 'preview' || busy.value ? 2 : 1,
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
  if (tab.value === 'class') timeIn(compactStep.value === 1 ? 2 : 3);
  away = document.hidden;
  mark = performance.now();
}
watch(
  [compactStep, tab],
  ([n], [last, previous]) => {
    if (previous === 'class') timeIn(last === 1 ? 2 : 3);
    else mark = performance.now();
    if (n !== last) window.scrollTo(0, 0);
  },
  { flush: 'sync' },
);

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

watch([minutes, groupSize], () => {
  if (
    prepared.value &&
    (minutes.value !== prepared.value.minutes || groupSize.value !== prepared.value.groupSize)
  ) {
    prepared.value = null;
  }
});

let pending: AbortController | undefined;
function cancelPending() {
  pending?.abort();
  pending = undefined;
  busy.value = false;
  aiImageBusy.value = false;
}

const effectiveCover = computed(
  () => selectedCover.value || currentLesson.value?.coverIllustration || '/valley.svg',
);

const highlightSamples = computed(() => route.query.demo === '1');

function onSelectCover(url: string, credit: string) {
  if (selectedCover.value.startsWith('blob:') && selectedCover.value !== url) {
    URL.revokeObjectURL(selectedCover.value);
  }
  selectedCover.value = url;
  selectedCoverCredit.value = credit || '默认本地插图';
}

function chooseGrade(grade: GradeBand) {
  gradeBand.value = grade;
  if (currentLesson.value?.sampleId && currentLesson.value.gradeBand !== grade) {
    const id = sampleById(currentLesson.value.sampleId)?.id;
    if (id) {
      const updated = enrichLesson(buildSampleLesson(id, grade));
      currentLesson.value = updated;
    }
  }
}

function openSample(id: SampleId) {
  cancelPending();
  prepared.value = null;
  const sample = sampleById(id);
  const lesson = enrichLesson(buildSampleLesson(id, gradeBand.value));
  currentLesson.value = lesson;
  onSelectCover(
    lesson.coverIllustration,
    sample?.theme === '经典故事' ? 'Milo Winter · 1919 公共领域插图' : 'TellTale 内置示例插图',
  );
  error.value = '';
  aiImageError.value = '';
  tab.value = 'class';
  step.value = 'preview';
  window.scrollTo(0, 0);
}

function composePlan(value: LessonPlanResponse) {
  cancelPending();
  prepared.value = value;
  gradeBand.value = value.gradeBand;
  minutes.value = value.minutes;
  groupSize.value = value.groupSize;
  storyText.value = `今天，我们一起讲一个关于「${value.theme}」的故事。`;
  currentLesson.value = null;
  onSelectCover('', '默认本地插图');
  elapsed.value = [0, 0, 0];
  mark = performance.now();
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
  currentLesson.value = enrichLesson(lesson);
  if (!same) onSelectCover(lesson.coverIllustration, '本课插图');
  aiImageError.value = '';
  elapsed.value = [0, 0, 0];
  mark = performance.now();
  tab.value = 'class';
  step.value = start ? 'stage' : 'preview';
  window.scrollTo(0, 0);
}

function updatePreview(lesson: LessonData) {
  currentLesson.value = lesson;
  if (prepared.value) panel.value?.syncLesson(lesson);
}

function editPlan() {
  if (prepared.value) {
    tab.value = 'plan';
  } else {
    step.value = 'setup';
  }
  window.scrollTo(0, 0);
}

async function handleGenerate() {
  if (busy.value) return;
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
  currentLesson.value = null;
  storyText.value = '';
  prepared.value = null;
  cancelPending();
  onSelectCover('', '默认本地插图');
  error.value = '';
  aiImageError.value = '';
  step.value = 'setup';
}

function goToImpact(report: ClassReport) {
  stageReport(report);
  void router.push('/impact');
}

function syncFromRoute() {
  if (route.query.tab === 'plan') {
    tab.value = 'plan';
    return;
  }
  const sampleId = typeof route.query.sample === 'string' ? route.query.sample : '';
  if (sampleId && sampleById(sampleId)) {
    openSample(sampleId as SampleId);
  }
}

watch(tab, () => cancelPending());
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

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibility);
  cancelPending();
  onSelectCover('', '默认本地插图');
});
</script>

<template>
  <!-- Full-screen zero-PIN storybook stage -->
  <StoryStage
    v-if="tab === 'class' && step === 'stage' && currentLesson"
    :lesson="currentLesson"
    prediction=""
    :elapsed-before="elapsed"
    :plan="plan"
    :cover-image="effectiveCover"
    :cover-credit="selectedCoverCredit"
    :speech-enabled="capabilities.speech"
    @back-to-edit="step = 'preview'"
    @new-story="startNewStory"
    @go-impact="goToImpact"
  />

  <PublicShell v-show="step !== 'stage' || tab === 'plan'">
    <div class="space-y-5">
      <h1 class="sr-only">故事课堂与备课</h1>

      <!-- Single compact top bar: mode toggle + 4-step progress -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <UiSegmented
          :model-value="tab"
          :options="tabOptions"
          label="切换上课或备课"
          @update:model-value="(val) => (tab = val as TabMode)"
        />

        <nav v-if="tab === 'class'" aria-label="课堂步骤" class="overflow-x-auto">
          <ol class="flex items-center gap-1.5 text-xs font-bold whitespace-nowrap sm:text-sm">
            <li
              v-for="(item, idx) in flowSteps"
              :key="item.id"
              :aria-current="compactStep === item.id ? 'step' : undefined"
              class="flex items-center gap-1.5"
            >
              <span
                :class="[
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors',
                  compactStep === item.id
                    ? 'bg-forest text-white'
                    : compactStep > item.id
                      ? 'bg-mint text-forest'
                      : 'text-ink-muted',
                ]"
              >
                <span class="tabular-nums opacity-80">{{ item.id }}</span>
                <span>{{ item.label }}</span>
              </span>
              <span
                v-if="idx < flowSteps.length - 1"
                class="text-border-strong/60"
                aria-hidden="true"
                >→</span
              >
            </li>
          </ol>
        </nav>
      </div>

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
        v-if="tab === 'class' && step === 'preview' && prepared && currentLesson"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mint/60 px-4 py-2.5 text-sm font-semibold text-forest"
      >
        <span
          >当前教案：{{ prepared.theme }} · {{ prepared.groupSize }} 人 ·
          {{ prepared.minutes }} 分钟</span
        >
        <button type="button" class="cursor-pointer underline" @click="editPlan">返回备课</button>
      </div>

      <LessonPreviewPanel
        v-if="tab === 'class' && step === 'preview' && currentLesson"
        :lesson="currentLesson"
        :cover-image="effectiveCover"
        :cover-credit="selectedCoverCredit"
        :ai-image-enabled="capabilities.aiImage"
        :ai-image-busy="aiImageBusy"
        :ai-image-error="aiImageError"
        @update:lesson="updatePreview"
        @generate-ai-image="handleAiImage"
        @back="step = 'setup'"
        @start="step = 'stage'"
      />

      <LessonSetupPanel
        v-if="tab === 'class' && step === 'setup'"
        v-model:minutes="minutes"
        v-model:group-size="groupSize"
        :grade-band="gradeBand"
        :story-text="storyText"
        :selected-cover="selectedCover"
        :selected-cover-credit="selectedCoverCredit"
        :busy="busy"
        :error="error"
        :speech-enabled="capabilities.speech"
        :generation-enabled="capabilities.generation"
        :highlight-samples="highlightSamples"
        @update:grade-band="chooseGrade"
        @update:story-text="(val) => (storyText = val)"
        @select-cover="onSelectCover"
        @generate="handleGenerate"
        @open-sample="openSample"
      />
    </div>
  </PublicShell>
</template>
