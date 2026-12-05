<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { AdultRecording, browserRecordingEnvironment, type RecordingState } from './recording';

const props = defineProps<{ disabled: boolean }>();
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
  preview.value?.pause();
  recorder.dispose();
  document.removeEventListener('visibilitychange', hide);
  window.removeEventListener('pagehide', pageHide);
});
</script>

<template>
  <section class="recording-panel" aria-labelledby="recording-title">
    <h2 id="recording-title">成人录音与试听</h2>
    <p class="small">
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
        :disabled="disabled || !consent || active"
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
        v-if="state.url"
        type="button"
        class="button outline compact"
        @click="clear('录音已删除。')"
      >
        删除录音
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
