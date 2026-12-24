<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { GRADE_BAND_OPTIONS, type GradeBand, type PlanDuration } from '@telltale/contracts';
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

function ensureRecorder() {
  if (!recorder) {
    recorder = new AdultRecording(browserRecordingEnvironment(), (next) => {
      recState.value = next;
      if (next.error) voiceError.value = next.error;
    });
  }
  return recorder;
}

function pickBuiltIn(url: string, credit: string) {
  emit('selectCover', url, credit, false);
}

function clearCover() {
  emit('selectCover', '', '自动生成本地插图', false);
}

function triggerPhotoUpload() {
  fileInput.value?.click();
}

function onPhotoSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    voiceError.value = '请选择常见的图片文件（JPG / PNG / WebP）。';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    voiceError.value = '图片请控制在 10 MB 以内。';
    return;
  }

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
    try {
      abortController = new AbortController();
      const text = await transcribeVoice(blob, abortController.signal);
      const next = props.storyText.trim() ? `${props.storyText.trim()} ${text}` : text;
      emit('update:storyText', next.slice(0, 300));
      voiceNotice.value = '已把刚才的语音转成文字，可以直接修改后再生成。';
      instance.clear();
    } catch (cause) {
      voiceError.value = cause instanceof Error ? cause.message : '语音转写失败，请直接打字输入。';
    } finally {
      transcribing.value = false;
      abortController = null;
    }
    return;
  }
  await instance.start(true);
}

onBeforeUnmount(() => {
  recorder?.dispose();
  abortController?.abort();
});
</script>

<template>
  <div class="space-y-8">
    <UiCard variant="elevated" padding="lg" class="space-y-6">
      <div class="space-y-1.5">
        <UiBadge tone="forest" dot>第 1–2 步 · 零登录立刻开讲</UiBadge>
        <h2 class="font-serif text-2xl font-bold text-ink">选年级，让孩子讲一个中文小故事</h2>
        <p class="text-sm text-ink-muted">
          打字、录音或选图，从猜图到演出，带孩子一起完成六个环节。
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <span class="text-sm font-bold">课时</span>
        <button
          v-for="m in [20, 25, 30] as const"
          :key="m"
          type="button"
          :aria-pressed="minutes === m"
          class="rounded-xl border border-border px-4 py-2 font-semibold cursor-pointer"
          :class="minutes === m ? 'bg-forest text-white' : 'bg-white'"
          @click="emit('update:minutes', m)"
        >
          {{ m }} 分钟
        </button>
        <label class="flex items-center gap-2 text-sm font-bold"
          >参与人数<select
            :value="groupSize"
            class="rounded-xl border border-border bg-white px-3 py-2"
            @change="emit('update:groupSize', Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="count in 20" :key="count" :value="count">{{ count }} 人</option>
          </select></label
        >
      </div>
      <div class="space-y-2.5">
        <span class="block text-sm font-bold text-ink">选择年级段</span>
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            v-for="option in GRADE_BAND_OPTIONS"
            :key="option.value"
            type="button"
            :aria-pressed="props.gradeBand === option.value"
            :class="[
              'rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer',
              props.gradeBand === option.value
                ? 'border-forest bg-mint/60 text-forest shadow-sm'
                : 'border-border bg-surface text-ink hover:bg-surface-subtle',
            ]"
            @click="emit('update:gradeBand', option.value)"
          >
            <p class="text-sm font-bold">{{ option.label }}</p>
            <p class="mt-0.5 text-xs text-ink-muted">{{ option.hint }}</p>
          </button>
        </div>
      </div>

      <!-- Story input -->
      <div class="space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label for="story-input" class="text-sm font-bold text-ink">
            孩子讲的小故事（中文，5–300 字）
          </label>
          <span class="text-xs text-ink-muted tabular-nums">
            {{ props.storyText.trim().length }} / 300
          </span>
        </div>
        <textarea
          id="story-input"
          :value="props.storyText"
          rows="4"
          maxlength="300"
          placeholder="例如：今天放学后，我在小区草地上看见一只棕色的小狗追着红球跑。我帮它捡起球，它开心地摇起了尾巴。（请不要写孩子姓名、学校或手机号）"
          class="w-full rounded-xl border border-border bg-surface px-4 py-3 text-base leading-relaxed text-ink focus:border-forest focus:outline-none"
          @input="emit('update:storyText', ($event.target as HTMLTextAreaElement).value)"
        />
        <div class="flex flex-wrap items-center gap-2.5">
          <UiButton
            v-if="props.speechEnabled || recState.phase !== 'idle' || transcribing"
            :variant="recState.phase === 'recording' ? 'danger' : 'secondary'"
            size="sm"
            :disabled="transcribing || props.busy || recState.phase === 'stopping'"
            @click="toggleRecording"
          >
            <UiIcon :name="recState.phase === 'recording' ? 'stop' : 'mic'" :size="16" />
            <span>
              {{
                transcribing
                  ? '正在转写…'
                  : recState.phase === 'recording'
                    ? '停止录音'
                    : recState.phase === 'ready'
                      ? '把这段录音转成文字'
                      : '录音转文字（选填）'
              }}
            </span>
          </UiButton>
          <UiButton
            v-if="recState.phase === 'ready' && !transcribing"
            variant="ghost"
            size="sm"
            @click="recorder?.clear()"
          >
            重录
          </UiButton>
          <span class="text-xs text-ink-muted">
            小贴士：请略去孩子真实姓名、学校、住址和联系方式。
          </span>
        </div>
        <UiAlert v-if="voiceNotice" tone="success">{{ voiceNotice }}</UiAlert>
        <UiAlert v-if="voiceError" tone="warning">{{ voiceError }}</UiAlert>
      </div>

      <!-- Picture book cover selector -->
      <div class="space-y-3 border-t border-border pt-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-sm font-bold text-ink">绘本封面配图（选填）</p>
            <p class="text-xs text-ink-muted">
              默认自动配本地插图；也可以选内置照片看图讲故事，或从本机临时选一张照片（不上传云端）。
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UiButton variant="secondary" size="sm" @click="triggerPhotoUpload">
              <UiIcon name="camera" :size="15" />
              <span>选本机照片</span>
            </UiButton>
            <UiButton v-if="props.selectedCover" variant="ghost" size="sm" @click="clearCover">
              恢复默认插图
            </UiButton>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onPhotoSelected"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            v-for="photo in BUILT_IN_PHOTOS"
            :key="photo.id"
            type="button"
            :aria-pressed="props.selectedCover === photo.url"
            :class="[
              'group relative h-16 w-16 overflow-hidden rounded-xl border-2 transition-all cursor-pointer',
              props.selectedCover === photo.url
                ? 'border-forest ring-2 ring-forest/20'
                : 'border-border hover:border-border-strong',
            ]"
            :title="photo.label"
            @click="pickBuiltIn(photo.url, photo.credit)"
          >
            <img :src="photo.url" :alt="photo.label" class="h-full w-full object-cover" />
          </button>
          <div
            v-if="
              props.selectedCover && !BUILT_IN_PHOTOS.some((p) => p.url === props.selectedCover)
            "
            class="flex items-center gap-2 rounded-xl border border-forest bg-mint/40 px-2.5 py-1.5"
          >
            <img
              :src="props.selectedCover"
              alt="已选本机照片"
              class="h-12 w-12 rounded-lg object-cover"
            />
            <span class="text-xs font-semibold text-forest">{{ props.selectedCoverCredit }}</span>
          </div>
        </div>
      </div>

      <UiAlert v-if="!props.generationEnabled" tone="info">
        当前未连接故事生成服务，你可以直接点击下方「示范故事」立刻开始上课。
      </UiAlert>
      <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>

      <div class="flex flex-wrap items-center gap-3 pt-1">
        <UiButton
          variant="primary"
          size="lg"
          :disabled="props.busy || props.storyText.trim().length < 5"
          @click="emit('generate')"
        >
          <UiIcon name="sparkles" :size="18" />
          <span>{{ props.busy ? '正在生成故事和词卡…' : '生成英文故事和词卡' }}</span>
        </UiButton>
        <span class="text-xs text-ink-muted"> 生成后可直接微调文字，不需要勾选清单或输口令。 </span>
      </div>
    </UiCard>

    <!-- One-click sample bookshelf -->
    <section
      id="sample-shelf"
      :class="[
        'space-y-4 rounded-2xl p-5 sm:p-6 border',
        props.highlightSamples
          ? 'border-terracotta/50 bg-terracotta-soft/35'
          : 'border-border bg-surface-subtle/60',
      ]"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 class="font-serif text-xl font-bold text-ink">示范故事书架 · 点一下立刻上课</h3>
          <p class="mt-0.5 text-sm text-ink-muted">
            4 篇伊索寓言，6 篇生活故事，还有新课《小红球去哪了？》。选一篇预览后开课。
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="sample in SAMPLE_CATALOG"
          :key="sample.id"
          type="button"
          class="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition-all hover:border-forest hover:shadow-sm cursor-pointer"
          @click="emit('openSample', sample.id)"
        >
          <img
            :src="sample.coverUrl"
            :alt="sample.title"
            class="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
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
