<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import AdultProof from '../family/AdultProof.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { AdultRecording, browserRecordingEnvironment, type RecordingState } from './recording';

const props = withDefaults(
  defineProps<{
    disabled: boolean;
    voiceEnabled?: boolean;
    classroom?: boolean;
    orgTranscribe?: ((blob: Blob, signal: AbortSignal) => Promise<string>) | undefined;
  }>(),
  {
    voiceEnabled: false,
    classroom: false,
    orgTranscribe: undefined,
  },
);

const proof = ref<InstanceType<typeof AdultProof>>();
const emit = defineEmits<{ transcribed: [text: string] }>();
const editingTranscript = ref(false);
const sending = ref(false);
const transcript = ref('');
const transcriptionError = ref('');
let controller: AbortController | undefined;

const consent = ref(false);
const state = ref<RecordingState>({
  phase: 'idle',
  url: '',
  durationMs: 0,
  bytes: 0,
  error: '',
  notice: '',
});
const preview = ref<HTMLAudioElement | null>(null);
const recorder = new AdultRecording(browserRecordingEnvironment(), (value) => {
  state.value = value;
});

const active = computed(() => ['requesting', 'recording', 'stopping'].includes(state.value.phase));
const status = computed(
  () =>
    ({
      idle: '尚未录音',
      requesting: '请在浏览器中允许麦克风，也可以取消等待。',
      recording: '正在录音',
      stopping: '正在整理音频',
      ready: '录音已准备好，可以试听。',
    })[state.value.phase],
);

async function transcribe() {
  const blob = recorder.recording();
  if (!props.voiceEnabled || !consent.value || !blob || sending.value || props.disabled) return;
  preview.value?.pause();
  const request = new AbortController();
  controller = request;
  sending.value = true;
  transcriptionError.value = '';
  try {
    const { transcribeVoice } = await import('./voice');
    request.signal.throwIfAborted();
    // 临时课堂没有家庭授权，只在成人明确确认本次发送并再次验证口令后转写。
    const code = props.classroom
      ? await proof.value?.ask(
          '仅发送本次成人录音给 Cloudflare Workers AI（Whisper） 转写，不留存原始录音。',
          true,
        )
      : undefined;
    if (props.classroom && !code) return;
    request.signal.throwIfAborted();
    const text = props.orgTranscribe
      ? await props.orgTranscribe(blob, request.signal)
      : await transcribeVoice(blob, request.signal, code);
    if (request.signal.aborted || controller !== request) return;
    recorder.clear('录音已删除，请编辑转写文字后再填入故事。');
    transcript.value = text;
    editingTranscript.value = true;
  } catch (cause) {
    if (!request.signal.aborted) {
      transcriptionError.value =
        cause instanceof Error ? cause.message : '转写暂时不可用，请重试。';
    }
  } finally {
    if (controller === request) {
      sending.value = false;
      controller = undefined;
    }
  }
}

function insertText() {
  if (!transcript.value.trim()) return;
  emit('transcribed', transcript.value.trim());
  transcript.value = '';
  editingTranscript.value = false;
  recorder.clear('已添加到故事，请检查完整文字。');
}

function clear(notice = '') {
  controller?.abort();
  proof.value?.cancel();
  controller = undefined;
  sending.value = false;
  transcriptionError.value = '';
  transcript.value = '';
  editingTranscript.value = false;
  preview.value?.pause();
  recorder.clear(notice);
}

function start() {
  preview.value?.pause();
  void recorder.start(consent.value);
}

function hide() {
  if (document.hidden) clear('页面已隐藏，录音和试听已停止，音频已删除。');
}

const pageHide = () => clear();

watch(
  () => props.voiceEnabled,
  (enabled, wasEnabled) => {
    if (wasEnabled && !enabled) clear('语音授权已变化，录音已清除。');
  },
  { flush: 'sync' },
);
watch(consent, (allowed) => {
  if (!allowed) clear('已撤回本页录音授权，音频已删除。');
});
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) clear();
  },
  { flush: 'sync' },
);

onMounted(() => {
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', pageHide);
});

onUnmounted(() => {
  // 录入页离开后不保留音轨、音频地址或待处理的权限请求结果。
  clear();
  recorder.dispose();
  document.removeEventListener('visibilitychange', hide);
  window.removeEventListener('pagehide', pageHide);
});
</script>

<template>
  <AdultProof v-if="props.classroom" ref="proof" />
  <UiCard
    variant="subtle"
    padding="sm"
    as="section"
    class="space-y-3"
    aria-labelledby="recording-title"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <UiIcon name="mic" :size="17" class="text-forest" />
        <h3 id="recording-title" class="text-sm font-bold text-ink">成人录音与试听</h3>
      </div>
      <UiBadge tone="neutral">
        {{ (state.durationMs / 1000).toFixed(1) }} / 60 秒 ·
        {{ (state.bytes / 1_000_000).toFixed(2) }} / 3 MB
      </UiBadge>
    </div>

    <p class="text-xs leading-relaxed text-ink-muted">
      <template v-if="props.voiceEnabled">
        请只由成人讲述已去除身份线索的故事。确认发送后，录音会交给 Cloudflare Workers
        AI（Whisper）转写，转写后可编辑。隐藏或离开页面会停止并清除录音。
      </template>
      <template v-else>
        音频仅在当前页面试听，不会上传或转写。请在下方输入故事文字。隐藏或离开页面会删除录音。
      </template>
    </p>

    <label class="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
      <input
        v-model="consent"
        type="checkbox"
        :disabled="props.disabled"
        class="h-4 w-4 accent-forest"
      />
      <span>我同意在本页使用麦克风录音</span>
    </label>

    <p role="status" class="text-xs font-medium text-forest">{{ status }}</p>

    <div class="flex flex-wrap items-center gap-2">
      <UiButton
        variant="secondary"
        size="sm"
        :disabled="props.disabled || !consent || active || sending || editingTranscript"
        @click="start"
      >
        <UiIcon name="mic" :size="15" />
        <span>{{ state.url ? '重新录制' : '开始录音' }}</span>
      </UiButton>
      <UiButton
        v-if="state.phase === 'recording'"
        variant="primary"
        size="sm"
        @click="recorder.stop()"
      >
        <UiIcon name="stop" :size="15" />
        <span>停止录音</span>
      </UiButton>
      <UiButton v-if="active" variant="ghost" size="sm" @click="clear('录音已取消，音频已删除。')">
        {{ state.phase === 'requesting' ? '取消等待麦克风' : '取消录音' }}
      </UiButton>
      <UiButton
        v-if="state.url && props.voiceEnabled && !sending"
        variant="primary"
        size="sm"
        :disabled="props.disabled || !consent"
        @click="transcribe"
      >
        确认发送给 Cloudflare Workers AI（Whisper） 转写
      </UiButton>
      <UiButton v-if="state.url" variant="danger" size="sm" @click="clear('录音已删除。')">
        {{ sending ? '取消转写并删除录音' : '删除录音' }}
      </UiButton>
    </div>

    <audio
      v-if="state.url"
      ref="preview"
      :src="state.url"
      controls
      preload="metadata"
      aria-label="本页录音试听"
      class="w-full"
    />

    <UiAlert v-if="sending" tone="info">正在转写，请稍候…</UiAlert>
    <UiAlert v-if="transcriptionError" tone="danger">{{ transcriptionError }}</UiAlert>

    <div
      v-if="editingTranscript"
      class="space-y-2.5 rounded-xl border border-border bg-surface p-3.5"
    >
      <label for="transcript" class="block text-sm font-semibold text-ink">
        转写文字（可编辑）
      </label>
      <textarea
        id="transcript"
        v-model="transcript"
        rows="4"
        maxlength="2000"
        class="w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
      />
      <div class="flex flex-wrap gap-2">
        <UiButton variant="primary" size="sm" :disabled="!transcript.trim()" @click="insertText">
          添加到故事，继续检查
        </UiButton>
        <UiButton variant="secondary" size="sm" @click="clear()">放弃转写文字</UiButton>
      </div>
    </div>

    <UiAlert v-if="state.error" tone="danger">{{ state.error }}</UiAlert>
    <UiAlert v-if="state.notice" tone="success">{{ state.notice }}</UiAlert>
  </UiCard>
</template>
