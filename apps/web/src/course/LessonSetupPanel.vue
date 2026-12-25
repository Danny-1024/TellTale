<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import {
  GRADE_BAND_OPTIONS,
  inspectStoryInput,
  type GradeBand,
  type PlanDuration,
} from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { AdultRecording, browserRecordingEnvironment, type RecordingState } from './recording';
import { BUILT_IN_PHOTOS, SAMPLE_CATALOG, type SampleId } from './sampleCatalog';
import { transcribeVoice } from './voice';

const props = withDefaults(
  defineProps<{
    gradeBand: GradeBand;
    minutes: PlanDuration;
    groupSize: number;
    storyText: string;
    selectedCover: string;
    selectedCoverCredit: string;
    busy?: boolean;
    error?: string;
    speechEnabled?: boolean;
    generationEnabled?: boolean;
    highlightSamples?: boolean;
  }>(),
  {
    busy: false,
    error: '',
    speechEnabled: false,
    generationEnabled: true,
    highlightSamples: false,
  },
);

const emit = defineEmits<{
  'update:minutes': [value: PlanDuration];
  'update:groupSize': [value: number];
  'update:gradeBand': [value: GradeBand];
  'update:storyText': [value: string];
  selectCover: [url: string, credit: string, isObjectUrl?: boolean];
  generate: [];
  openSample: [id: SampleId];
}>();

const showSettings = ref(false);
const showVoice = ref(false);
const showCovers = ref(false);
const coverNotice = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const recState = ref<RecordingState>({
  phase: 'idle',
  url: '',
  durationMs: 0,
  bytes: 0,
  error: '',
  notice: '',
});
const transcribing = ref(false);
const voiceNotice = ref('');
const voiceError = ref('');

let recorder: AdultRecording | null = null;
let abortController: AbortController | null = null;

const inspection = computed(() => inspectStoryInput(props.storyText));
const shownPhoto = computed(() => BUILT_IN_PHOTOS.find((p) => p.url === props.selectedCover));
const shortGradeLabel = (value: GradeBand) =>
  value === '1-2' ? '低 1–2 年级' : value === '3-4' ? '中 3–4 年级' : '高 5–6 年级';
const recordingActive = computed(() =>
  ['requesting', 'recording', 'stopping'].includes(recState.value.phase),
);
const canGenerate = computed(
  () =>
    !props.busy &&
    props.generationEnabled &&
    !inspection.value.issue &&
    !transcribing.value &&
    !recordingActive.value,
);

function ensureRecorder() {
  if (!recorder) {
    recorder = new AdultRecording(browserRecordingEnvironment(), (next) => {
      recState.value = next;
      if (next.error) voiceError.value = next.error;
    });
  }
  return recorder;
}

function cancelAudio() {
  abortController?.abort();
  abortController = null;
  transcribing.value = false;
  recorder?.clear();
  voiceNotice.value = '';
  voiceError.value = '';
}

function toggleVoicePanel() {
  showVoice.value = !showVoice.value;
  if (showVoice.value) showCovers.value = false;
  else cancelAudio();
}

function toggleCoverPanel() {
  showCovers.value = !showCovers.value;
  if (showCovers.value) showVoice.value = false;
}

function pickBuiltIn(url: string, credit: string) {
  coverNotice.value = '';
  emit('selectCover', url, credit, false);
}

function clearCover() {
  coverNotice.value = '';
  emit('selectCover', '', '默认本地插图', false);
}

function triggerPhotoUpload() {
  fileInput.value?.click();
}

function onPhotoSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    coverNotice.value = '请选择 JPG、PNG 或 WebP 图片。';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    coverNotice.value = '图片请控制在 10 MB 以内。';
    return;
  }
  coverNotice.value = '';
  const url = URL.createObjectURL(file);
  emit('selectCover', url, '本机临时照片（不上传服务器）', true);
}

async function toggleRecording() {
  voiceError.value = '';
  voiceNotice.value = '';
  const instance = ensureRecorder();
  if (recState.value.phase === 'recording') {
    instance.stop();
    return;
  }
  if (recState.value.phase === 'ready') {
    const blob = instance.recording();
    if (!blob) return;
    transcribing.value = true;
    const job = new AbortController();
    abortController = job;
    try {
      const text = await transcribeVoice(blob, job.signal);
      if (job.signal.aborted) return;
      const next = props.storyText.trim() ? `${props.storyText.trim()} ${text}` : text;
      if (Array.from(next).length > 300) {
        voiceError.value = '合并后超过 300 字，请先缩短已有文字或重录一段。';
        return;
      }
      emit('update:storyText', next);
      voiceNotice.value = '已转成文字并填入上方输入框，可直接修改。';
      instance.clear();
    } catch (cause) {
      if (job.signal.aborted) return;
      voiceError.value = cause instanceof Error ? cause.message : '语音转写失败，请直接打字输入。';
    } finally {
      if (abortController === job) {
        transcribing.value = false;
        abortController = null;
      }
    }
    return;
  }
  await instance.start(true);
}

function submit() {
  if (!canGenerate.value) return;
  emit('generate');
}

function openSampleCard(id: SampleId) {
  cancelAudio();
  emit('openSample', id);
}

onBeforeUnmount(() => {
  recorder?.dispose();
  abortController?.abort();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Single-screen primary story setup card -->
    <UiCard variant="elevated" padding="md" class="space-y-4 sm:p-6">
      <!-- Top compact row: grade pills + collapsible class size/duration -->
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div role="group" aria-label="选择年级段" class="flex flex-wrap items-center gap-2">
          <button
            v-for="option in GRADE_BAND_OPTIONS"
            :key="option.value"
            type="button"
            :aria-pressed="props.gradeBand === option.value"
            :title="option.hint"
            :class="[
              'inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-bold transition-colors cursor-pointer',
              props.gradeBand === option.value
                ? 'border-forest bg-forest text-white shadow-xs'
                : 'border-border bg-surface text-ink hover:bg-mint/50',
            ]"
            @click="emit('update:gradeBand', option.value)"
          >
            {{ shortGradeLabel(option.value) }}
          </button>
        </div>

        <button
          type="button"
          :aria-expanded="showSettings"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface-subtle/70 px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-border-strong hover:text-ink cursor-pointer"
          @click="showSettings = !showSettings"
        >
          <UiIcon name="users" :size="14" />
          <span>{{ props.groupSize }} 人 · {{ props.minutes }} 分钟</span>
          <UiIcon name="chevron-down" :size="14" />
        </button>
      </div>

      <!-- Optional collapsible class settings -->
      <div
        v-if="showSettings"
        class="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-subtle/60 px-4 py-3 text-sm"
      >
        <label class="inline-flex items-center gap-2 font-semibold text-ink">
          <span>小组人数</span>
          <input
            :value="props.groupSize"
            type="number"
            min="1"
            max="20"
            class="w-16 rounded-lg border border-border bg-surface px-2.5 py-1 text-center text-sm focus:border-forest focus:outline-none"
            @input="
              emit(
                'update:groupSize',
                Math.min(20, Math.max(1, Number(($event.target as HTMLInputElement).value) || 1)),
              )
            "
          />
          <span class="text-xs font-normal text-ink-muted">人</span>
        </label>
        <label class="inline-flex items-center gap-2 font-semibold text-ink">
          <span>计划时长</span>
          <select
            :value="props.minutes"
            class="rounded-lg border border-border bg-surface px-2.5 py-1 text-sm focus:border-forest focus:outline-none"
            @change="
              emit(
                'update:minutes',
                Number(($event.target as HTMLSelectElement).value) as PlanDuration,
              )
            "
          >
            <option :value="20">20 分钟</option>
            <option :value="25">25 分钟</option>
            <option :value="30">30 分钟</option>
          </select>
        </label>
      </div>

      <!-- Primary work area: story textarea -->
      <div class="space-y-2">
        <div class="flex items-baseline justify-between gap-2">
          <label for="story-input" class="text-base font-bold text-ink">
            孩子讲的小故事（中文，5–300 字）
          </label>
          <span class="text-xs text-ink-muted tabular-nums">{{ inspection.count }} / 300</span>
        </div>
        <textarea
          id="story-input"
          :value="props.storyText"
          rows="4"
          maxlength="300"
          :disabled="props.busy || transcribing"
          placeholder="例如：放学路上，一只小猫躲在树下避雨。我撑开伞，它跟着我慢慢走……（请勿写孩子真实姓名或联系方式）"
          class="w-full rounded-xl border border-border bg-surface px-4 py-3 text-base leading-relaxed text-ink transition-colors focus:border-forest focus:outline-none"
          @input="emit('update:storyText', ($event.target as HTMLTextAreaElement).value)"
        />
        <p
          v-if="inspection.issue && props.storyText.trim()"
          role="alert"
          class="text-sm font-semibold text-danger"
        >
          {{ inspection.issue.message }}
        </p>
      </div>

      <!-- Inline on-demand tool strip -->
      <div class="flex flex-wrap items-center gap-2">
        <UiButton
          v-if="props.speechEnabled || recordingActive || transcribing"
          size="sm"
          :variant="showVoice ? 'warm' : 'secondary'"
          @click="toggleVoicePanel"
        >
          <UiIcon name="mic" :size="15" />
          <span>录音转文字</span>
        </UiButton>

        <UiButton size="sm" :variant="showCovers ? 'warm' : 'secondary'" @click="toggleCoverPanel">
          <UiIcon name="camera" :size="15" />
          <span>
            {{
              props.selectedCover
                ? `封面：${shownPhoto?.label ?? '已选本机照片'}`
                : '配封面图（选填）'
            }}
          </span>
        </UiButton>

        <img
          v-if="props.selectedCover"
          :src="props.selectedCover"
          :alt="shownPhoto?.label ?? '已选封面缩略图'"
          class="h-8 w-8 rounded-lg border border-border object-cover"
        />
      </div>

      <!-- Inline expanded voice recorder -->
      <div
        v-if="showVoice && (props.speechEnabled || recordingActive || transcribing)"
        class="space-y-2.5 rounded-xl border border-border bg-surface-subtle/70 p-3.5"
      >
        <p class="text-xs text-ink-muted">
          请由成人复述虚构故事（最长 60 秒），试听确认后转写填入上方输入框，离开后自动清除录音。
        </p>
        <audio v-if="recState.url" :src="recState.url" controls class="max-w-full" />
        <div class="flex flex-wrap items-center gap-2">
          <UiButton
            size="sm"
            :variant="recState.phase === 'recording' ? 'danger' : 'primary'"
            :disabled="
              props.busy ||
              transcribing ||
              recState.phase === 'requesting' ||
              recState.phase === 'stopping'
            "
            @click="toggleRecording"
          >
            <UiIcon :name="recState.phase === 'recording' ? 'stop' : 'mic'" :size="15" />
            <span>
              {{
                transcribing
                  ? '正在转写…'
                  : recState.phase === 'recording'
                    ? `停止录音 · ${Math.floor(recState.durationMs / 1000)} 秒`
                    : recState.phase === 'ready'
                      ? '确认转写填入输入框'
                      : recState.phase === 'requesting'
                        ? '等待麦克风权限…'
                        : recState.phase === 'stopping'
                          ? '正在停止…'
                          : '开始录音'
              }}
            </span>
          </UiButton>
          <UiButton v-if="recState.phase !== 'idle'" size="sm" variant="ghost" @click="cancelAudio">
            {{ recState.phase === 'requesting' ? '取消等待' : '删除录音' }}
          </UiButton>
        </div>
        <UiAlert v-if="voiceNotice" tone="success">{{ voiceNotice }}</UiAlert>
        <UiAlert v-if="voiceError" tone="warning">{{ voiceError }}</UiAlert>
      </div>

      <!-- Inline expanded cover picker -->
      <div
        v-if="showCovers"
        class="space-y-3 rounded-xl border border-border bg-surface-subtle/70 p-3.5"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-ink-muted">
            可选内置插图，或从本机临时选一张照片作封面（不上传云端，请避开人脸与地址）。
          </p>
          <div class="flex flex-wrap gap-2">
            <UiButton size="sm" variant="secondary" @click="triggerPhotoUpload">
              <UiIcon name="camera" :size="14" />
              <span>选本机照片</span>
            </UiButton>
            <UiButton v-if="props.selectedCover" size="sm" variant="ghost" @click="clearCover">
              恢复默认
            </UiButton>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            @change="onPhotoSelected"
          />
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="photo in BUILT_IN_PHOTOS"
            :key="photo.id"
            type="button"
            :aria-pressed="props.selectedCover === photo.url"
            :title="photo.label"
            :class="[
              'h-14 w-14 overflow-hidden rounded-xl border-2 transition-all cursor-pointer',
              props.selectedCover === photo.url
                ? 'border-forest ring-2 ring-forest/20'
                : 'border-border hover:border-border-strong',
            ]"
            @click="pickBuiltIn(photo.url, photo.credit)"
          >
            <img :src="photo.url" :alt="photo.label" class="h-full w-full object-cover" />
          </button>
        </div>
        <UiAlert v-if="coverNotice" tone="warning">{{ coverNotice }}</UiAlert>
      </div>

      <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>

      <!-- Always-visible primary CTA footer bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p class="text-sm text-ink-muted">
          <template v-if="!props.generationEnabled">
            当前未连接 AI 生成服务，可直接点击下方
            <a href="#sample-shelf" class="font-semibold text-forest underline">示范故事</a>
            开始上课。
          </template>
          <template v-else-if="!props.storyText.trim()">
            输入 5 字以上即可生成，或点下方
            <a href="#sample-shelf" class="font-semibold text-forest underline">示范故事</a>
            秒开课。
          </template>
          <template v-else>生成后可直接微调文字，无需口令或勾选清单。</template>
        </p>

        <UiButton variant="primary" size="lg" :disabled="!canGenerate" @click="submit">
          <UiIcon name="sparkles" :size="18" />
          <span>{{ props.busy ? '正在生成故事和词卡…' : '生成英文故事和词卡' }}</span>
        </UiButton>
      </div>
    </UiCard>

    <!-- One-click sample bookshelf -->
    <section
      id="sample-shelf"
      :class="[
        'space-y-3 rounded-2xl border p-4 sm:p-5',
        props.highlightSamples
          ? 'border-terracotta/50 bg-terracotta-soft/35'
          : 'border-border bg-surface-subtle/60',
      ]"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-serif text-lg font-bold text-ink">没想好故事？选一篇示范故事直接开课</h2>
        <p class="text-xs text-ink-muted">点击卡片直接进入微调预览，内置标准朗读。</p>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="sample in SAMPLE_CATALOG"
          :key="sample.id"
          type="button"
          :disabled="props.busy"
          class="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition-all hover:border-forest hover:shadow-sm cursor-pointer disabled:opacity-60"
          @click="openSampleCard(sample.id)"
        >
          <img
            :src="sample.coverUrl"
            :alt="sample.title"
            class="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
          />
          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex items-center gap-1.5">
              <span class="truncate text-sm font-bold text-ink">{{ sample.title }}</span>
              <UiBadge :tone="sample.theme === '经典故事' ? 'warm' : 'neutral'">
                {{ sample.theme }}
              </UiBadge>
            </div>
            <p lang="en" class="truncate text-xs font-semibold text-forest">
              {{ sample.titleEn }}
            </p>
            <p lang="en" class="truncate text-xs text-ink-muted">{{ sample.preview }}</p>
          </div>
        </button>
      </div>
    </section>
  </div>
</template>
