<script setup lang="ts">
import { lessonObjective } from '../classroom/storyScenes';
import { computed, ref, onBeforeUnmount, onMounted, watch } from 'vue';
import {
  GRADE_BAND_OPTIONS,
  hasContactInformation,
  type GradeBand,
  type LessonPlanResponse,
  type LessonPlanRequest,
  type LessonData,
  type PlanDuration,
} from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { gamePlan, titles } from '../classroom/gameDeck';
import { enrichLesson, readingPrompt } from '../classroom/storyPath';
import { generatePlan, generateLesson } from './api';
import { SAMPLE_CATALOG, buildSampleLesson, sampleById, type SampleId } from './sampleCatalog';
import {
  templatePlan as localTemplate,
  validPlan,
  lessonWarning,
  suggestStory,
  serializeDraft,
  serializePlanOnly,
  parseDraft,
  draftKey,
} from './planning';

const props = defineProps<{
  generationEnabled?: boolean;
  initialPlan?: LessonPlanResponse | null;
  initialLesson?: LessonData | null;
}>();
const emit = defineEmits<{
  compose: [plan: LessonPlanResponse];
  start: [plan: LessonPlanResponse, lesson: LessonData];
  preview: [plan: LessonPlanResponse, lesson: LessonData];
}>();
const theme = ref(props.initialPlan?.theme ?? '小红球去哪了？');
const gradeBand = ref<GradeBand>(props.initialPlan?.gradeBand ?? '3-4');
const groupSize = ref(props.initialPlan?.groupSize ?? 4);
const minutes = ref<PlanDuration>(props.initialPlan?.minutes ?? 25);
const useAI = ref(false);
const writeStory = ref(false);
const plan = ref<LessonPlanResponse | null>(props.initialPlan ?? null);
const lesson = ref<LessonData | null>(props.initialLesson ?? null);
const custom = ref<LessonData | null>(null);
const choosing = ref(!plan.value);
const notice = ref('');
const warning = ref('');
const busy = ref(false);
const confirmSave = ref(false);
const hasDraft = ref(false);
let request: AbortController | undefined;

const previewIssue = computed(() => (lesson.value ? lessonWarning(lesson.value) : ''));
const ready = computed(() => !!plan.value && validPlan(plan.value));
const invalidTheme = computed(
  () =>
    hasContactInformation(theme.value) ||
    /[<>]|微信号|身份证|就读于|家庭住址|手机号码|学校名/u.test(theme.value),
);
const games = computed(() =>
  plan.value ? gamePlan(plan.value.minutes, plan.value.gradeBand).map((r) => titles[r.kind]) : [],
);
const questions = computed(
  () => lesson.value?.sentences.map((_, i) => readingPrompt(lesson.value!, i)) ?? [],
);
const objective = computed(() => (lesson.value ? lessonObjective(lesson.value) : ''));

const sample = (id: SampleId, band: GradeBand) => enrichLesson(buildSampleLesson(id, band));
function cancel() {
  request?.abort();
  request = undefined;
  busy.value = false;
}
onBeforeUnmount(cancel);

function syncLesson(next: LessonData) {
  if (!plan.value || next.gradeBand !== plan.value.gradeBand) return;
  cancel();
  lesson.value = enrichLesson(next);
  if (next.source === 'custom') custom.value = lesson.value;
}
defineExpose({ syncLesson });
watch(
  () => props.initialLesson,
  (next) => {
    if (next) syncLesson(next);
  },
);

function changeStory(e: Event) {
  const id = (e.target as HTMLSelectElement).value;
  if (!plan.value) return;
  const card = sampleById(id);
  const next = card ? sample(card.id, plan.value.gradeBand) : custom.value;
  if (next) syncLesson(next);
  notice.value = '故事已切换，已保留七步的引导语。';
}

function acceptPlan() {
  if (!plan.value || !ready.value) return;
  cancel();
  confirmSave.value = false;
}
function launch(mode: 'start' | 'preview') {
  if (!plan.value || !ready.value) return;
  acceptPlan();
  notice.value = '';
  if (!lesson.value) {
    emit('compose', plan.value);
    return;
  }
  if (mode === 'start' && previewIssue.value) return;
  if (mode === 'start') emit('start', plan.value, lesson.value);
  else emit('preview', plan.value, lesson.value);
}

async function createPlan() {
  if (
    invalidTheme.value ||
    !Number.isInteger(groupSize.value) ||
    groupSize.value < 1 ||
    groupSize.value > 20
  )
    return;
  cancel();
  const input: LessonPlanRequest = {
    theme: theme.value.trim() || '我们的故事',
    gradeBand: gradeBand.value,
    groupSize: groupSize.value,
    minutes: minutes.value,
    useAI: !!props.generationEnabled && useAI.value,
  };
  plan.value = localTemplate(input);
  const suggested = suggestStory(input.theme);
  lesson.value = suggested ? sample(suggested, input.gradeBand) : null;
  custom.value = null;
  choosing.value = false;
  confirmSave.value = false;
  warning.value = '';
  notice.value = '';
  const wantsStory = !!props.generationEnabled && writeStory.value;
  if (!input.useAI && !wantsStory) return;
  const run = new AbortController();
  request = run;
  busy.value = true;
  const jobs: Promise<void>[] = [];
  const errors: string[] = [];
  const timeout = window.setTimeout(() => {
    if (request === run) {
      cancel();
      warning.value = '定制时间较长，已保留当前教案与可用的故事。';
    }
  }, 30000);
  if (input.useAI)
    jobs.push(
      generatePlan(input, run.signal)
        .then((result) => {
          if (request !== run) return;
          if (
            result.source === 'ai' &&
            validPlan(result) &&
            result.theme === input.theme &&
            result.minutes === input.minutes &&
            result.gradeBand === input.gradeBand &&
            result.groupSize === input.groupSize
          )
            plan.value = result;
          else errors.push('引导语采用本地模板');
        })
        .catch(() => {
          errors.push('引导语采用本地模板');
        }),
    );
  if (wantsStory)
    jobs.push(
      generateLesson(
        {
          story:
            '小伙伴们一起经历了一件关于「' + input.theme + '」的事，遇到了困难，最后合作解决。',
          gradeBand: input.gradeBand,
        },
        run.signal,
      )
        .then((next) => {
          if (request !== run) return;
          if (next.gradeBand !== input.gradeBand || !next.sentences?.length || !next.words?.length)
            throw Error('故事未生成');
          custom.value = enrichLesson(next);
          lesson.value = custom.value;
        })
        .catch(() => {
          errors.push('可以从主题共创，或在下方选择书架故事');
        }),
    );
  await Promise.all(jobs);
  window.clearTimeout(timeout);
  if (request !== run) return;
  request = undefined;
  busy.value = false;
  if (errors.length) warning.value = errors.join('。') + '。';
  else notice.value = '定制内容已就绪。请确认故事和引导语，再开始上课。';
}

function inspectDraft() {
  try {
    hasDraft.value = !!sessionStorage.getItem(draftKey);
  } catch {
    hasDraft.value = false;
  }
}
onMounted(inspectDraft);
function save() {
  if (!ready.value || !plan.value) return;
  acceptPlan();
  notice.value = warning.value = '';
  try {
    sessionStorage.setItem(
      draftKey,
      lesson.value ? serializeDraft(plan.value, lesson.value) : serializePlanOnly(plan.value),
    );
    hasDraft.value = true;
    notice.value = '文字草稿已保存在本标签页，刷新后可继续。';
  } catch {
    warning.value = '保存失败。请检查浏览器存储权限，文字中不要包含联系方式。';
  }
}
function clear() {
  try {
    sessionStorage.removeItem(draftKey);
    hasDraft.value = false;
    notice.value = '已清除暂存的文字草稿。';
    warning.value = '';
  } catch {
    warning.value = '无法清除暂存，请检查浏览器的存储设置。';
  }
}
function restore() {
  cancel();
  notice.value = warning.value = '';
  try {
    const raw = sessionStorage.getItem(draftKey) ?? '';
    const data = JSON.parse(raw);
    const saved =
      data?.planOnly === true && validPlan(data.plan)
        ? {
            plan: JSON.parse(serializePlanOnly(data.plan)).plan as LessonPlanResponse,
            lesson: null,
          }
        : parseDraft(raw, sample);
    plan.value = saved.plan;
    lesson.value = saved.lesson;
    custom.value = saved.lesson?.source === 'custom' ? saved.lesson : null;
    theme.value = saved.plan.theme;
    gradeBand.value = saved.plan.gradeBand;
    minutes.value = saved.plan.minutes;
    groupSize.value = saved.plan.groupSize;
    choosing.value = false;
    confirmSave.value = false;
    notice.value = '已恢复教学文字，图片使用本地素材。';
  } catch {
    warning.value = '无法读取草稿。请清除后重新备课。';
  }
}
async function copyPlan() {
  if (!plan.value) return;
  const text = [
    'TellTale English · ' +
      plan.value.theme +
      ' / ' +
      plan.value.minutes +
      ' 分钟 / ' +
      plan.value.groupSize +
      ' 人',
    ...(lesson.value
      ? [
          lesson.value.title + ' · ' + lesson.value.titleEn,
          objective.value,
          lesson.value.words.map((w) => w.word + ' ' + w.meaning).join(' · '),
          ...lesson.value.sentences.map((s, i) =>
            [s.en, s.zh, questions.value[i]].filter(Boolean).join(' '),
          ),
          games.value.join(' → '),
        ]
      : ['按主题共同创作故事']),
    ...plan.value.steps.map((s, i) =>
      [
        i + 1 + '. ' + s.title + '（' + s.minutes + ' 分钟）',
        s.action,
        s.prompt,
        '备选 ' + s.backup,
      ].join('\n'),
    ),
  ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    notice.value = '已复制教学手卡。';
  } catch {
    warning.value = '浏览器未允许复制，可直接打印手卡。';
  }
}
function printPlan() {
  window.print();
}
</script>

<template>
  <div class="space-y-5">
    <div v-if="hasDraft" class="flex flex-wrap items-center gap-2 print:hidden">
      <span class="text-sm text-ink-muted">本标签页有一份文字草稿</span>
      <UiButton size="sm" @click="restore">继续备课</UiButton>
      <UiButton size="sm" variant="ghost" @click="clear">清除草稿</UiButton>
    </div>
    <UiCard v-if="choosing" variant="elevated" padding="md" class="space-y-4 print:hidden sm:p-6">
      <div class="space-y-1">
        <UiBadge tone="forest" dot>志愿者备课</UiBadge>
        <h2 class="font-serif text-2xl font-bold text-ink">准备一节 20–30 分钟故事课</h2>
        <p class="text-sm text-ink-muted">
          填好主题、年级、人数和时长，一键生成教学大纲，可在线修改、打印或直接开课。
        </p>
      </div>
      <form class="space-y-4" @submit.prevent="createPlan">
        <div class="grid grid-cols-2 gap-3.5 lg:grid-cols-6">
          <label class="col-span-2 flex min-w-0 flex-col gap-1.5 text-sm">
            <span class="font-semibold text-ink-muted">本节主题</span>
            <input
              v-model="theme"
              type="text"
              maxlength="40"
              placeholder="例如，公园里的小动物"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
            />
          </label>
          <label class="col-span-2 flex min-w-0 flex-col gap-1.5 text-sm">
            <span class="font-semibold text-ink-muted">年级段</span>
            <select
              v-model="gradeBand"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
            >
              <option v-for="item in GRADE_BAND_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </select>
          </label>
          <label class="flex min-w-0 flex-col gap-1.5 text-sm">
            <span class="font-semibold text-ink-muted">人数</span>
            <input
              v-model.number="groupSize"
              required
              type="number"
              min="1"
              max="20"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
            />
          </label>
          <label class="flex min-w-0 flex-col gap-1.5 text-sm">
            <span class="font-semibold text-ink-muted">时长</span>
            <select
              v-model.number="minutes"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-ink focus:border-forest focus:outline-none"
            >
              <option v-for="m in [20, 25, 30]" :key="m" :value="m">{{ m }} 分钟</option>
            </select>
          </label>
        </div>
        <UiAlert v-if="invalidTheme" tone="warning"
          >请勿填写联系方式、住址或学校等个人信息。</UiAlert
        >
        <div v-if="generationEnabled" class="space-y-1.5">
          <div class="flex flex-wrap gap-4 text-sm font-semibold text-ink">
            <label class="inline-flex items-center gap-1.5 cursor-pointer"
              ><input v-model="useAI" type="checkbox" class="h-4 w-4 accent-forest" /> AI
              定制引导语</label
            >
            <label class="inline-flex items-center gap-1.5 cursor-pointer"
              ><input v-model="writeStory" type="checkbox" class="h-4 w-4 accent-forest" /> AI
              创作主题故事</label
            >
          </div>
          <p class="text-xs text-ink-muted">
            默认使用本地教学模板和书架故事。勾选后会把备课主题交给 AI，请使用虚构内容。
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <UiButton v-if="plan" variant="ghost" @click="choosing = false">保留原教案</UiButton>
          </div>
          <UiButton type="submit" variant="primary" size="lg" :disabled="invalidTheme">
            <UiIcon name="sparkles" :size="18" />{{ plan ? '重新生成' : '生成' }}
            {{ minutes }} 分钟大纲
          </UiButton>
        </div>
      </form>
    </UiCard>
    <UiAlert v-if="notice" class="print:hidden" tone="success">{{ notice }}</UiAlert>
    <UiAlert v-if="warning" class="print:hidden" tone="warning">{{ warning }}</UiAlert>
    <template v-if="plan && !choosing">
      <UiCard variant="elevated" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-forest">
              {{ plan.gradeBand }} 年级 · {{ plan.groupSize }} 人 · {{ plan.minutes }} 分钟 ·
              {{ plan.source === 'ai' ? 'AI 引导语' : '本地教案' }}
            </p>
            <h2 class="font-serif text-2xl font-bold break-words">{{ plan.theme }}</h2>
          </div>
          <UiButton
            size="sm"
            variant="ghost"
            class="print:hidden"
            @click="
              cancel();
              choosing = true;
              notice = warning = '';
            "
            >调整备课设置</UiButton
          >
        </div>
        <UiAlert v-if="previewIssue" tone="warning"
          >{{ previewIssue }} 请在「预览课堂」里修改。</UiAlert
        >
        <UiAlert v-if="busy" class="print:hidden"
          >正在准备 AI 内容。可以直接用当前教案开课，稍后的结果不会替换课堂。
          <template #actions><UiButton size="sm" @click="cancel">用当前内容</UiButton></template>
        </UiAlert>
        <p class="text-sm text-ink-muted">
          已选好年级。开课从第 2 步讲故事开始，预览可提前检查和编辑。课后登记另计 1 分钟。
        </p>
        <div
          class="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3 print:hidden"
        >
          <div class="flex flex-wrap gap-2">
            <UiButton
              v-if="lesson"
              variant="secondary"
              :disabled="!ready"
              @click="launch('preview')"
              >预览微调</UiButton
            >
            <UiButton
              variant="secondary"
              :disabled="!ready"
              @click="
                cancel();
                confirmSave = !confirmSave;
              "
              >暂存草稿</UiButton
            >
            <UiButton
              variant="ghost"
              @click="
                cancel();
                copyPlan();
              "
              >复制大纲</UiButton
            >
            <UiButton
              variant="ghost"
              @click="
                cancel();
                printPlan();
              "
              ><UiIcon name="printer" :size="16" />打印手卡</UiButton
            >
          </div>
          <UiButton
            size="lg"
            variant="primary"
            :disabled="!ready || !!previewIssue"
            @click="launch('start')"
            >{{ lesson ? '按此教案开课' : '去讲故事开课' }}<UiIcon name="arrow-right" :size="18"
          /></UiButton>
        </div>
        <UiAlert v-if="confirmSave" class="print:hidden"
          >请核对故事与引导语，确保不含儿童个人信息。只在本标签页暂存文字，不保存照片、录音或生成的图片。关闭标签页后不再保留。{{
            hasDraft ? '保存将覆盖上次草稿。' : ''
          }}
          <template #actions
            ><UiButton :disabled="!ready" @click="save">确认保存文字</UiButton
            ><UiButton variant="ghost" @click="confirmSave = false">取消</UiButton></template
          >
        </UiAlert>
        <UiAlert v-if="!ready" tone="warning">请补全各环节的引导语和做法，并移除联系方式。</UiAlert>
        <div v-if="!lesson" class="rounded-xl bg-mint p-4">
          <b>以「{{ plan.theme }}」为题一起编故事</b>
          <p>主角是谁？碰到了什么事？你们想让故事怎么结束？开课后一起补充。也可以改用书架故事。</p>
          <select
            class="my-2 w-full rounded-xl bg-white p-3"
            aria-label="改用书架故事"
            @change="changeStory"
          >
            <option value="">保留本组主题</option>
            <option v-for="s in SAMPLE_CATALOG" :key="s.id" :value="s.id">{{ s.title }}</option>
          </select>
        </div>
        <template v-else
          ><div class="flex flex-wrap items-start gap-4 rounded-2xl bg-mint p-4">
            <img
              class="h-24 w-24 object-contain rounded-xl print:hidden"
              :src="lesson.coverIllustration"
              :alt="lesson.title"
            />
            <div class="min-w-0 flex-1 basis-56 space-y-2">
              <label class="flex min-w-0 flex-col gap-1.5 text-sm print:hidden">
                <span class="font-semibold text-ink-muted"
                  >本课故事 · {{ lesson.sentences.length }} 句，可切换</span
                >
                <select
                  :value="lesson.sampleId ?? 'custom'"
                  class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-ink focus:border-forest focus:outline-none"
                  @change="changeStory"
                >
                  <option v-if="custom" value="custom">原创 · {{ custom.title }}</option>
                  <option v-for="s in SAMPLE_CATALOG" :key="s.id" :value="s.id">
                    {{ s.title }} · {{ s.titleEn }}
                  </option>
                </select>
              </label>
              <h3 class="hidden font-bold print:block">
                {{ lesson.title }} · {{ lesson.titleEn }}
              </h3>
              <p>{{ objective }}</p>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="(w, i) in lesson.words"
                  :key="i"
                  class="rounded-lg bg-surface px-2 py-1 text-sm"
                  >{{ w.word }} · {{ w.meaning }}</span
                >
              </div>
              <p class="text-sm text-forest font-semibold">
                三题测验 · {{ games.join(' → ') }}（无合适词图时改用中选英）
              </p>
            </div>
          </div>
          <details class="print:hidden">
            <summary class="cursor-pointer font-bold text-forest">查看故事与提问</summary>
            <ol class="mt-2 space-y-2">
              <li v-for="(s, i) in lesson.sentences" :key="i">
                <span class="text-ink-muted">{{ i + 1 }}. </span
                ><strong lang="en">{{ s.en }}</strong>
                {{ s.zh }}
                <p v-if="questions[i]" class="text-sm text-forest">{{ questions[i] }}</p>
              </li>
            </ol>
          </details>
          <ol class="hidden print:block">
            <li v-for="(s, i) in lesson.sentences" :key="i">
              {{ i + 1 }}. {{ s.en }} {{ s.zh }} {{ questions[i] }}
            </li>
          </ol></template
        >
      </UiCard>
      <div class="grid gap-4 md:grid-cols-2 print:block">
        <UiCard
          v-for="(step, idx) in plan.steps"
          :key="idx"
          class="space-y-3 break-inside-avoid print:mb-2"
        >
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-serif text-lg font-bold text-ink">{{ idx + 1 }}. {{ step.title }}</h3>
            <UiBadge tone="warm">{{ idx === 6 ? '课后 +' : '' }}{{ step.minutes }} 分钟</UiBadge>
          </div>
          <label class="flex min-w-0 flex-col gap-1.5 text-sm print:hidden">
            <span class="font-semibold text-ink-muted">怎么做</span>
            <textarea
              v-model="step.action"
              rows="3"
              maxlength="200"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-ink focus:border-forest focus:outline-none"
              @input="cancel"
            />
          </label>
          <label class="flex min-w-0 flex-col gap-1.5 text-sm print:hidden">
            <span class="font-semibold text-ink-muted">可以这样问孩子</span>
            <textarea
              v-model="step.prompt"
              rows="2"
              maxlength="160"
              class="w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-ink focus:border-forest focus:outline-none"
              @input="cancel"
            />
          </label>
          <p class="hidden print:block">{{ step.action }}</p>
          <p class="hidden print:block">{{ step.prompt }}</p>
          <p class="rounded-lg bg-surface-subtle px-3 py-2 text-sm text-ink-muted">
            备选做法 {{ step.backup }}
          </p>
        </UiCard>
      </div>
      <div class="text-center print:hidden">
        <UiButton
          variant="primary"
          size="lg"
          :disabled="!ready || !!previewIssue"
          @click="launch('start')"
          >准备好了，去讲故事</UiButton
        >
      </div>
    </template>
  </div>
</template>
