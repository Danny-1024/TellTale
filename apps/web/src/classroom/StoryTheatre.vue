<script setup lang="ts">
import { computed, ref, onBeforeUnmount, watch, onMounted } from 'vue';
import type { LessonData, LessonSentence, PlanDuration } from '@telltale/contracts';
import { UiBadge, UiCard, UiButton, UiAlert } from '../ui';
import { groupEnding, pathOf, writtenEnding } from './storyPath';
import { adventure } from './storyScenes';
import { stageScript } from './stageScript';
import { createNarrator } from './narration';
import { classroomSfx } from './soundEffects';
import { fetchTtsAudioUrl } from '../course/api';

const props = defineProps<{
  lesson: LessonData;
  size: number;
  minutes: PlanDuration;
  paused?: boolean;
  speechEnabled?: boolean;
  resolveAudio?: (line: LessonSentence) => Promise<string | undefined>;
}>();
const emit = defineEmits<{ finish: [result: LessonData] }>();
const narrator = createNarrator();
const round = ref(0),
  translate = ref(true),
  playing = ref(-1);
const unavailable = ref(false);
const bonus = pathOf(props.lesson)?.bonus;
const options = computed(() => adventure(props.lesson).endings);
const previous = options.value.findIndex((item) => item.en === bonus?.en && item.zh === bonus?.zh);
const mode = ref<number>(bonus ? (previous < 0 ? 3 : previous + 1) : 0);
const en = ref(bonus?.en ?? ''),
  zh = ref(bonus?.zh ?? '');
const editingError = ref('');
const selected = computed(() =>
  mode.value === 3
    ? en.value.trim() && zh.value.trim()
      ? { en: en.value.trim(), zh: zh.value.trim() }
      : undefined
    : options.value[mode.value - 1],
);
const script = computed(() => stageScript(props.lesson, props.size, round.value, selected.value));
const listeners = computed(() => {
  const others = Array.from({ length: props.size }, (_, i) => i + 1).filter(
    (i) => !script.value.some((x) => x.seat === i + ' 号'),
  );
  return others.join('、');
});
let active: AbortController | undefined;
const cache = new Map<string, string>();
function stop() {
  active?.abort();
  active = undefined;
  narrator.stop();
  playing.value = -1;
}
async function play(text: LessonSentence, index: number, localOnly: boolean) {
  const repeat = playing.value === index;
  stop();
  if (repeat || props.paused) return;
  const controller = new AbortController();
  active = controller;
  unavailable.value = false;
  playing.value = index;
  let url = localOnly ? undefined : (text.audioUrl ?? cache.get(text.en));
  if (!url && props.speechEnabled && !localOnly && props.resolveAudio) {
    url = await props.resolveAudio(text);
    if (controller.signal.aborted) return;
  } else if (!url && props.speechEnabled && !localOnly) {
    const remote = await fetchTtsAudioUrl(text.en, false, controller.signal);
    if (controller.signal.aborted) {
      if (remote) URL.revokeObjectURL(remote);
      return;
    }
    if (remote) {
      cache.set(text.en, remote);
      url = remote;
    }
  }
  narrator.play(text.en, url, false, (ok) => {
    if (active === controller) {
      playing.value = -1;
      unavailable.value = !ok;
    }
  });
}
function finish() {
  stop();
  try {
    const ending =
      mode.value === 3 ? writtenEnding(en.value, zh.value, props.lesson) : selected.value;
    classroomSfx.play('celebrate');
    emit('finish', groupEnding(props.lesson, ending));
  } catch (e) {
    editingError.value = e instanceof Error ? e.message : '请检查结尾文字。';
  }
}
function rotate() {
  round.value++;
  stop();
  classroomSfx.play('step');
}
defineExpose({ extraRound: rotate });
watch([round, mode, en, zh, () => props.paused], () => {
  stop();
  editingError.value = '';
});
function visibility() {
  if (document.hidden) stop();
}
onMounted(() => document.addEventListener('visibilitychange', visibility));
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', visibility);
  stop();
  cache.forEach((url) => URL.revokeObjectURL(url));
});
</script>

<template>
  <UiCard variant="elevated" class="mx-auto max-w-4xl space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <UiBadge tone="warm">第 {{ round + 1 }} 轮 · {{ lesson.title }}</UiBadge>
        <h2 class="mt-2 text-2xl font-serif font-bold">小小剧场</h2>
      </div>
      <div class="flex flex-wrap gap-2">
        <UiButton :pressed="translate" @click="translate = !translate">{{
          translate ? '隐藏中文' : '显示中文'
        }}</UiButton>
        <UiButton :disabled="paused" @click="rotate">{{
          size > 5 ? '换组表演' : '轮换角色'
        }}</UiButton>
      </div>
    </div>
    <p class="text-ink-muted text-sm">
      {{
        minutes === 20
          ? '时间紧时，只演开头和最后两句。'
          : minutes === 25
            ? '先演原版，再换角色，用新结局演一次。'
            : '试演两种不同结局，请观众找出让结果改变的线索。'
      }}
      害羞时可以做动作，请伙伴帮忙读。
    </p>
    <p v-if="listeners" class="rounded-xl bg-mint px-4 py-2 text-sm">
      {{ listeners }} 号担任动作导演，听见关键词就做动作，下一轮换人。
    </p>
    <div class="space-y-2">
      <div
        v-for="(item, i) in script"
        :key="i"
        class="flex flex-wrap items-center gap-3 rounded-2xl p-3"
        :class="playing === i ? 'bg-mint' : item.final ? 'bg-terracotta-soft' : 'bg-surface-subtle'"
      >
        <div class="w-14 text-center text-sm">
          <b>{{ item.seat }}</b
          ><br />{{ item.name }}
        </div>
        <div class="min-w-32 flex-1">
          <span v-if="item.final" class="text-xs font-bold">我们续写</span>
          <p class="break-words font-serif text-xl font-bold" lang="en">{{ item.text.en }}</p>
          <p v-if="translate" class="break-words text-sm text-ink-muted">{{ item.text.zh }}</p>
        </div>
        <UiButton
          :aria-label="(playing === i ? '停止' : '听') + '第 ' + (i + 1) + ' 句'"
          :disabled="paused"
          @click="play(item.text, i, item.final && mode === 3)"
          >{{ playing === i ? '停止' : '听台词' }}</UiButton
        >
      </div>
    </div>
    <UiAlert v-if="unavailable" tone="warning"
      >这台设备暂时不能播放这句，请老师领读，大家接着演。</UiAlert
    >
    <div class="space-y-3 rounded-2xl border border-border p-4">
      <h3 class="text-lg font-bold">如果换个结局呢？</h3>
      <p class="text-sm text-ink-muted">
        先演原故事。选一句续写或自己写一句，把它演给伙伴看，绘本末页会单独标注小组续写。
      </p>
      <div class="flex flex-wrap gap-2">
        <UiButton
          v-for="(name, i) in ['保留原结局', '续写 A', '续写 B', '自己写一句']"
          :key="i"
          :pressed="mode === i"
          :disabled="paused"
          @click="mode = i"
          >{{ name }}</UiButton
        >
      </div>
      <template v-if="mode === 3">
        <p class="text-sm text-ink-muted">
          使用虚构情节，不填真实姓名、学校或联系方式。手写结尾在剧场只用本机朗读。
        </p>
        <label class="block text-sm"
          >英文结尾<input
            v-model="en"
            maxlength="120"
            class="mt-1 block w-full rounded-xl border border-border bg-surface p-3"
            :placeholder="options[0].en"
        /></label>
        <label class="block text-sm"
          >中文意思<input
            v-model="zh"
            maxlength="50"
            class="mt-1 block w-full rounded-xl border border-border bg-surface p-3"
            :placeholder="options[0].zh"
        /></label>
        <UiAlert v-if="editingError" tone="warning">{{ editingError }}</UiAlert>
      </template>
      <div v-else-if="selected" aria-live="polite">
        <b lang="en">{{ selected.en }}</b>
        <p v-if="translate">{{ selected.zh }}</p>
      </div>
    </div>
    <UiButton variant="primary" size="child" block :disabled="paused" @click="finish">{{
      mode ? '保留续写，进入三题测验' : '进入三题测验'
    }}</UiButton>
  </UiCard>
</template>
