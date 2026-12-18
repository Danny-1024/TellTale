<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import AdultProof from '../family/AdultProof.vue';
import { AdultRecording, browserRecordingEnvironment, type RecordingState } from './recording';

const props = defineProps<{
  disabled: boolean;
  voiceEnabled?: boolean;
  classroom?: boolean;
  orgTranscribe?: (blob: Blob, signal: AbortSignal) => Promise<string>;
}>();
const proof = ref<InstanceType<typeof AdultProof>>();
const emit = defineEmits<{ transcribed: [text: string] }>();
const editingTranscript = ref(false);
const sending = ref(false),
  transcript = ref(''),
  transcriptionError = ref('');
let controller: AbortController | undefined;
async function transcribe() {
  const blob = recorder.recording();
  if (!props.voiceEnabled || !consent.value || !blob || sending.value || props.disabled) return; // 只发送已确认的本次录音。
  preview.value?.pause();
  const request = new AbortController();
  controller = request;
  sending.value = true;
  transcriptionError.value = '';
  try {
    const { transcribeVoice } = await import('./voice');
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
    if (!request.signal.aborted)
      transcriptionError.value =
        cause instanceof Error ? cause.message : '转写暂时不可用，请重试。';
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
function clear(notice = '') {
  controller?.abort();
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
  <AdultProof v-if="classroom" ref="proof" />
  <section class="recording-panel" aria-labelledby="recording-title">
    <h2 id="recording-title">成人录音与试听</h2>
    <p v-if="voiceEnabled" class="small">
      请只由成人讲述已去除身份线索的故事。确认发送后，录音会交给 Cloudflare Workers AI（Whisper）
      转写，转写后可编辑。隐藏或离开页面会停止并清除录音。
    </p>
    <p v-else class="small">
      音频仅在当前页面试听，不会上传或转写。请在下方输入故事文字。隐藏或离开页面会删除录音。
    </p>
    <label class="consent"
      ><input
        v-model="consent"
        type="checkbox"
        :disabled="disabled"
      />我同意在本页使用麦克风录音</label
    >
    <p role="status">{{ status }}</p>
    <p aria-live="off">
      {{ (state.durationMs / 1000).toFixed(1) }} / 60 秒 ·
      {{ (state.bytes / 1_000_000).toFixed(2) }} / 3 MB
    </p>
    <div class="recording-actions">
      <button
        type="button"
        class="button outline compact"
        :disabled="disabled || !consent || active || sending || editingTranscript"
        @click="start"
      >
        {{ state.url ? '重新录制' : '开始录音' }}
      </button>
      <button
        v-if="state.phase === 'recording'"
        type="button"
        class="button primary compact"
        @click="recorder.stop()"
      >
        停止录音
      </button>
      <button
        v-if="active"
        type="button"
        class="button outline compact"
        @click="clear('录音已取消，音频已删除。')"
      >
        {{ state.phase === 'requesting' ? '取消等待麦克风' : '取消录音' }}
      </button>
      <button
        v-if="state.url && voiceEnabled && !sending"
        type="button"
        class="button primary compact"
        :disabled="disabled || !consent"
        @click="transcribe"
      >
        确认发送给 Cloudflare Workers AI（Whisper） 转写
      </button>
      <button
        v-if="state.url"
        type="button"
        class="button outline compact"
        @click="clear('录音已删除。')"
      >
        {{ sending ? '取消转写并删除录音' : '删除录音' }}
      </button>
    </div>
    <audio
      v-if="state.url"
      ref="preview"
      :src="state.url"
      controls
      preload="metadata"
      aria-label="本页录音试听"
    />
    <p v-if="sending" role="status">正在转写，请稍候。</p>
    <p v-if="transcriptionError" role="alert">{{ transcriptionError }}</p>
    <div v-if="editingTranscript" class="recording-actions">
      <label for="transcript">转写文字（可编辑）</label>
      <textarea id="transcript" v-model="transcript" rows="4" maxlength="2000" />
      <button
        type="button"
        class="button primary compact"
        :disabled="!transcript.trim()"
        @click="insertText"
      >
        添加到故事，继续检查
      </button>
      <button type="button" class="button outline compact" @click="clear()">放弃转写文字</button>
    </div>
    <p v-if="state.error" role="alert">{{ state.error }}</p>
    <p v-if="state.notice" role="status">{{ state.notice }}</p>
  </section>
</template>

<style scoped>
.recording-panel {
  border: 1px solid var(--control-border);
  border-radius: 16px;
  padding: 1rem;
  margin-block: 1rem;
  display: grid;
  gap: 0.75rem;
}
.recording-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.consent {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}
audio {
  width: 100%;
}
</style>
