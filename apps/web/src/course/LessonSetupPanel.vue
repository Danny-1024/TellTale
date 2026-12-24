<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import {
  GRADE_BAND_OPTIONS,
  PLAN_TIMES,
  inspectStoryInput,
  type LessonData,
  type GradeBand,
  type PlanDuration,
} from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { AdultRecording, browserRecordingEnvironment, type RecordingState } from './recording';
import { BUILT_IN_PHOTOS, SAMPLE_CATALOG, type SampleId } from './sampleCatalog';
import { transcribeVoice } from './voice';

import StoryBallot from './StoryBallot.vue';
import {
  type Poll,
  type Choice,
  prediction,
  prompts,
  teamRoles,
  drawInspiration,
  storySeed,
  combineLines,
  tally,
} from './storyIdeas';

const props = withDefaults(
  defineProps<{
    step: 1 | 2;
    preset?: LessonData | null;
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
    preset: null,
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
  step: [value: 1 | 2];
  usePreset: [note: string];
  leavePreset: [];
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
  coverNotice.value = '';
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
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    coverNotice.value = '请选择常见的图片文件（JPG / PNG / WebP）。';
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
        voiceError.value = '合并后超过 300 字。请先缩短已有文字，或删除录音并重新录制一段。';
        return;
      }
      emit('update:storyText', next);
      voiceNotice.value = '已把刚才的语音转成文字，可以直接修改后再生成。';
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

onBeforeUnmount(() => {
  recorder?.dispose();
  abortController?.abort();
});

const ways = [
  { key: 'say', label: '我来说', icon: 'mic' },
  { key: 'write', label: '我来写', icon: 'book' },
  { key: 'look', label: '看图讲故事', icon: 'camera' },
  { key: 'ideas', label: '故事灵感盒', icon: 'sparkles' },
] as const;
type Way = (typeof ways)[number]['key'];
const mode = ref<Way>('write');
const roles = computed(() => teamRoles(props.groupSize));
const inspection = computed(() => inspectStoryInput(props.storyText));
const ballots = ref<Choice[]>([]);
const presetPoll = computed(() => (props.preset ? prediction(props.preset) : undefined));
const inspiration = ref(drawInspiration());
const answers = ref(['', '', '']);
const sidekick = ref(false);
const boxPoll = computed<Poll>(() => ({
  question: '还没有结局？全组投一票。',
  choices: inspiration.value.surprise.endings,
}));
const proposed = computed(() => {
  const seed = storySeed(inspiration.value, tally(ballots.value, boxPoll.value.choices).winner);
  if (sidekick.value)
    seed[0] = inspiration.value.hero + '和一只小鸟在' + inspiration.value.place + '散步。';
  return seed;
});
const proposal = computed(() =>
  combineLines(answers.value.map((item, i) => item.trim() || proposed.value[i] || '')),
);
const confirmDraft = ref(false);
const coverNotice = ref('');
const lastCopied = ref('');
const shownPhoto = computed(() => BUILT_IN_PHOTOS.find((p) => p.url === props.selectedCover));
function newIdea() {
  inspiration.value = drawInspiration(inspiration.value);
  ballots.value = [];
  answers.value = ['', '', ''];
  sidekick.value = false;
}
watch([proposal, () => props.storyText], () => {
  confirmDraft.value = false;
});
watch([() => props.groupSize, () => props.preset], () => {
  ballots.value = [];
  confirmDraft.value = false;
  cancelAudio();
});
watch(
  () => props.step,
  (step) => {
    if (step === 1) cancelAudio();
  },
);

function useIdea() {
  if (props.storyText.trim() && props.storyText !== lastCopied.value && !confirmDraft.value) {
    confirmDraft.value = true;
    return;
  }
  emit('update:storyText', proposal.value);
  lastCopied.value = proposal.value;
  confirmDraft.value = false;
}
function cancelAudio() {
  abortController?.abort();
  abortController = null;
  transcribing.value = false;
  recorder?.clear();
  voiceNotice.value = '';
  voiceError.value = '';
}
function chooseWay(way: Way) {
  if (mode.value === 'say' && way !== 'say') cancelAudio();
  if (props.preset) emit('leavePreset');
  mode.value = way;
}
function send() {
  if (!props.busy && !transcribing.value && !inspection.value.issue && props.generationEnabled)
    emit('generate');
}
</script>
<template>
  <div class="space-y-6">
    <UiCard v-if="step === 1" variant="elevated" padding="lg" class="space-y-6">
      <h2 class="font-serif text-2xl font-bold text-ink">今天，谁来讲故事？</h2>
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

      <div class="space-y-2.5">
        <p class="text-sm font-bold">讲故事分工 · 下一轮换人</p>
        <div class="flex flex-wrap gap-2" aria-label="本轮分工">
          <span
            v-for="role in roles"
            :key="role.seat"
            class="rounded-full bg-mint/50 px-3 py-1.5 text-xs text-forest"
            ><b>{{ role.seat }} 号</b> · {{ role.task }}</span
          >
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-ink-muted">
          {{ preset ? '已选《' + preset.title + '》' : '可以自己编，也可以从书架挑选故事。' }}
        </p>
        <UiButton size="lg" variant="primary" @click="emit('step', 2)"
          >下一步 · 讲故事<UiIcon name="arrow-right" :size="18"
        /></UiButton>
      </div>
    </UiCard>
    <UiCard v-else variant="elevated" padding="lg" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <UiButton size="sm" variant="ghost" :disabled="busy" @click="emit('step', 1)"
          ><UiIcon name="chevron-left" :size="16" />调整年级和人数</UiButton
        >
        <span class="text-sm font-semibold text-forest"
          >{{ gradeBand }} 年级 · {{ groupSize }} 人 · 讲故事约
          {{ PLAN_TIMES[minutes][1] }} 分钟</span
        >
      </div>
      <div class="flex flex-wrap gap-2" aria-label="本轮分工">
        <span
          v-for="role in roles"
          :key="role.seat"
          class="rounded-full bg-mint/50 px-3 py-1.5 text-xs text-forest"
          ><b>{{ role.seat }} 号</b> · {{ role.task }}</span
        >
      </div>
      <template v-if="preset && presetPoll">
        <div class="grid items-center gap-6 md:grid-cols-2">
          <div class="rounded-2xl bg-mint/30 p-4">
            <img
              :src="selectedCover || preset.coverIllustration"
              :alt="preset.title + '封面'"
              class="mx-auto h-56 w-full object-contain"
            />
            <h2 class="mt-3 text-center font-serif text-xl font-bold">{{ preset.title }}</h2>
            <p class="mt-1 text-center text-sm text-forest">{{ preset.sentences[0]?.zh }}</p>
          </div>
          <div class="space-y-3">
            <h3 class="font-serif text-xl font-bold">先看封面，一人接一句</h3>
            <ul class="space-y-2 text-sm">
              <li v-for="(item, i) in prompts[gradeBand]" :key="i">
                <b class="mr-2 text-forest">{{ (i % groupSize) + 1 }} 号</b>{{ item }}
              </li>
            </ul>
            <StoryBallot v-model="ballots" :size="groupSize" :poll="presetPoll" />
            <p class="text-xs text-ink-muted">
              先说理由，听读时再揭晓。投票只记录全组猜想，原故事不变。
            </p>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <UiButton variant="secondary" @click="chooseWay('write')">自己编故事</UiButton>
          <UiButton
            variant="primary"
            size="lg"
            :disabled="busy"
            @click="emit('usePreset', tally(ballots, presetPoll.choices).note)"
            >第 3 步 · 生成这本绘本<UiIcon name="arrow-right" :size="18"
          /></UiButton>
        </div>
      </template>
      <template v-else>
        <div role="group" aria-label="讲故事的方式" class="grid grid-cols-2 gap-2 md:grid-cols-4">
          <button
            v-for="way in ways"
            :key="way.key"
            type="button"
            :disabled="busy"
            :aria-pressed="mode === way.key"
            class="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border p-2 text-sm font-bold"
            :class="
              mode === way.key
                ? 'border-forest bg-forest text-white'
                : 'border-border bg-surface text-ink hover:bg-mint/40'
            "
            @click="chooseWay(way.key)"
          >
            <UiIcon :name="way.icon" :size="18" />{{ way.label }}
          </button>
        </div>
        <div v-if="mode === 'ideas'" class="space-y-4 rounded-2xl bg-mint/35 p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-serif text-xl font-bold">抽三张卡，合编一个故事</h3>
            <div class="flex flex-wrap gap-2">
              <UiButton size="sm" :pressed="sidekick" @click="sidekick = !sidekick">{{
                sidekick ? '移除小鸟' : '再加一个角色'
              }}</UiButton>
              <UiButton size="sm" @click="newIdea"
                ><UiIcon name="refresh" :size="15" />换一组</UiButton
              >
            </div>
          </div>
          <div class="grid gap-3 md:grid-cols-3">
            <div
              v-for="(part, i) in [
                inspiration.hero + (sidekick ? '和一只小鸟' : ''),
                inspiration.place,
                inspiration.surprise.event,
              ]"
              :key="i"
              class="rounded-xl border border-border bg-surface px-4 py-3"
            >
              <p class="text-xs text-ink-muted">{{ ['人物', '地点', '意外'][i] }}</p>
              <p class="mt-1 text-lg font-bold text-forest">{{ part }}</p>
            </div>
          </div>
          <div class="grid gap-3 md:grid-cols-3">
            <label
              v-for="(item, i) in prompts[gradeBand]"
              :key="i"
              class="flex flex-col justify-between gap-2 text-sm"
            >
              <span
                ><b class="text-forest">{{ (i % groupSize) + 1 }} 号 · </b>{{ item }}</span
              >
              <textarea
                v-model="answers[i]"
                rows="2"
                maxlength="95"
                class="w-full rounded-xl border border-border bg-white px-3 py-2 text-base"
                :placeholder="proposed[i] || '写下结局，或在下面投票'"
              ></textarea>
            </label>
          </div>
          <StoryBallot
            v-if="!answers[2]?.trim()"
            v-model="ballots"
            :poll="boxPoll"
            :size="groupSize"
          />
          <p class="text-sm leading-relaxed" aria-live="polite">
            <b>合起来读一读 · </b>{{ proposal }}
          </p>
          <p v-if="confirmDraft" class="text-sm font-bold" role="alert">
            将替换下方已有的故事，请确认。
          </p>
          <div class="flex flex-wrap gap-2">
            <UiButton
              variant="warm"
              :disabled="busy || !proposal || proposal === storyText"
              @click="useIdea"
              >{{
                confirmDraft
                  ? '确认替换故事'
                  : proposal === storyText
                    ? '已放入下方故事'
                    : '合成可修改的故事'
              }}</UiButton
            >
            <UiButton v-if="confirmDraft" @click="confirmDraft = false">保留原文</UiButton>
          </div>
        </div>
        <div v-else class="space-y-3 rounded-2xl bg-mint/35 p-4">
          <h3 class="font-bold text-forest">
            {{
              mode === 'say'
                ? '孩子轮流口述，志愿者代写或复述录音'
                : mode === 'look'
                  ? '请一位伙伴指图，再请下一位接着讲'
                  : '一人补一句，志愿者帮忙串起来'
            }}
          </h3>
          <div class="grid gap-2 text-sm sm:grid-cols-3">
            <p v-for="(item, i) in prompts[gradeBand]" :key="i">
              <b class="mr-1 text-forest">{{ (i % groupSize) + 1 }} 号</b>{{ item }}
            </p>
          </div>
        </div>
        <!-- Picture book cover selector -->
        <div v-if="mode === 'look'" class="space-y-3 border-t border-border pt-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-sm font-bold text-ink">绘本封面配图（选填）</p>
              <p class="text-xs text-ink-muted">
                点图后可用作封面。本机照片只留在当前设备，请避开人脸和地址。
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
              accept="image/jpeg,image/png,image/webp"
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
          </div>
          <UiAlert v-if="coverNotice" tone="warning">{{ coverNotice }}</UiAlert>
          <div v-if="selectedCover" class="rounded-2xl bg-surface-subtle p-4">
            <img
              :src="selectedCover"
              :alt="shownPhoto?.label || '自选封面'"
              class="mx-auto h-56 w-full object-contain"
            />
            <p class="mt-2 text-center text-sm font-bold text-forest">
              {{ shownPhoto?.label || selectedCoverCredit }} · 哪里有你刚才没发现的细节？
            </p>
          </div>
        </div>

        <div v-if="mode === 'say'" class="space-y-3">
          <template v-if="speechEnabled">
            <p class="text-sm text-ink-muted">
              仅限成人复述虚构故事，最多录制 60 秒。请先在本机试听，点击确认后才发送给 Cloudflare
              转写。离开此方式会清除录音。
            </p>
            <audio v-if="recState.url" :src="recState.url" controls class="max-w-full"></audio>
            <div class="flex flex-wrap items-center gap-2">
              <UiButton
                :variant="recState.phase === 'recording' ? 'danger' : 'secondary'"
                :disabled="
                  busy ||
                  transcribing ||
                  recState.phase === 'requesting' ||
                  recState.phase === 'stopping'
                "
                @click="toggleRecording"
              >
                <UiIcon :name="recState.phase === 'recording' ? 'stop' : 'mic'" :size="16" />
                {{
                  transcribing
                    ? '正在转写…'
                    : recState.phase === 'recording'
                      ? '停止录音 · ' + Math.floor(recState.durationMs / 1000) + ' 秒'
                      : recState.phase === 'ready'
                        ? '确认发送并转写'
                        : recState.phase === 'requesting'
                          ? '等待麦克风权限…'
                          : recState.phase === 'stopping'
                            ? '正在停止…'
                            : '我是成人，同意录音'
                }}
              </UiButton>
              <UiButton v-if="recState.phase !== 'idle'" variant="ghost" @click="cancelAudio">{{
                recState.phase === 'requesting' ? '取消等待' : '删除录音'
              }}</UiButton>
            </div>
            <UiAlert v-if="voiceNotice" tone="success">{{ voiceNotice }}</UiAlert>
            <UiAlert v-if="voiceError" tone="warning">{{ voiceError }}</UiAlert>
          </template>
          <p v-else class="text-sm text-ink-muted">语音转写暂未开启，请志愿者在下方代写。</p>
        </div>
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label for="story-input" class="text-sm font-bold text-ink"
              >我们的中文故事 · 5–300 字</label
            >
            <span class="text-xs text-ink-muted tabular-nums">{{ inspection.count }} / 300</span>
          </div>
          <textarea
            id="story-input"
            :value="storyText"
            rows="4"
            maxlength="300"
            :disabled="busy || transcribing"
            placeholder="例如，放学路上，一只小猫躲在树下避雨。我撑开伞，它跟着我慢慢走……"
            class="w-full rounded-xl border border-border bg-surface px-4 py-3 text-base leading-relaxed text-ink focus:border-forest focus:outline-none"
            @input="emit('update:storyText', ($event.target as HTMLTextAreaElement).value)"
          ></textarea>
          <p class="text-xs text-ink-muted">
            只发送故事文字。请略去真实姓名、学校、住址和联系方式。
          </p>
          <p
            v-if="inspection.issue && storyText.trim()"
            role="alert"
            class="text-sm font-bold text-danger"
          >
            {{ inspection.issue.message }}
          </p>
        </div>
        <UiAlert v-if="!generationEnabled" tone="info"
          >故事生成暂未连接，可以先选下方示范故事。</UiAlert
        >
        <UiAlert v-if="error" tone="danger">{{ error }}</UiAlert>
        <div class="flex flex-wrap items-center gap-3">
          <UiButton
            variant="primary"
            size="lg"
            :disabled="
              busy ||
              !!inspection.issue ||
              !generationEnabled ||
              transcribing ||
              ['requesting', 'recording', 'stopping'].includes(recState.phase)
            "
            @click="send"
          >
            <UiIcon name="sparkles" :size="18" />{{
              busy ? '正在生成故事和词卡…' : '第 3 步 · 生成英文故事和词卡'
            }}
          </UiButton>
          <span class="text-xs text-ink-muted">生成后可以修改双语故事与词卡。</span>
        </div>
      </template>
    </UiCard>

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
          <h3 class="font-serif text-xl font-bold text-ink">示范故事书架</h3>
          <p class="mt-0.5 text-sm text-ink-muted">
            4 篇伊索寓言，6 篇生活故事，还有新课《小红球去哪了？》。选一篇，看封面猜故事。
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="sample in SAMPLE_CATALOG"
          :key="sample.id"
          type="button"
          class="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition-all hover:border-forest hover:shadow-sm cursor-pointer"
          :disabled="busy"
          @click="
            cancelAudio();
            emit('openSample', sample.id);
          "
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
