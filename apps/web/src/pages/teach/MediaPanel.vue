<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import { UiAlert, UiButton, UiCard } from '../../ui';
import { prepareImages } from './illustrations';
import { objectUrl, type Library } from './library';
import type { Workspace } from './workspace';

const props = defineProps<{
  book: StoryBook;
  sessionId: string;
  version: number;
  library: Library;
  prepared: boolean;
  desk: Workspace;
}>();
const emit = defineEmits<{ pending: [value: boolean] }>();
const media = props.library.assets(props.sessionId, props.version);
const consent = ref(false);
const voice = ref(false);
const busy = ref(false);
const status = ref('');
const pending = ref<Record<string, string>>({});
const slots = computed(() => (props.prepared ? [-1] : props.book.lines.map((_, i) => i)));
let request: AbortController | undefined;

function approved(i: number) {
  return i === -1 ? media.cover : media.pages[i];
}
function discard(i: number) {
  if (pending.value[i]) URL.revokeObjectURL(pending.value[i]!);
  delete pending.value[i];
}
function remove(i: number) {
  const src = approved(i);
  if (src) URL.revokeObjectURL(src);
  if (i === -1) media.cover = '';
  else media.pages[i] = '';
}
function accept(i: number) {
  const src = pending.value[i];
  if (!src || !consent.value) return;
  if (i === -1) media.cover = src;
  else media.pages[i] = src;
  delete pending.value[i];
}
function cancel() {
  request?.abort();
  status.value = '已停止接收。已发送的语音仍占用免费额度，外部插画可能计费，未确认的图片不会使用。';
}
function withdraw() {
  if (consent.value) return;
  cancel();
  for (const i of slots.value) {
    discard(i);
    remove(i);
  }
}

onBeforeUnmount(() => {
  request?.abort();
  for (const i of slots.value) discard(i);
});

async function prepare(kind: 'voice' | 'image') {
  if (busy.value || !(kind === 'voice' ? voice.value : consent.value)) return;
  const task = new AbortController();
  request = task;
  busy.value = true;
  emit('pending', true);
  status.value = '';
  try {
    if (kind === 'image') {
      status.value = '正在生成并审核插画…';
      const fallback = await prepareImages(
        props.desk,
        props.sessionId,
        props.version,
        slots.value.filter((i) => !pending.value[i] && !approved(i)),
        task.signal,
        (i, image) => {
          pending.value[i] = objectUrl(image, 'image/png');
        },
      );
      if (task.signal.aborted) return;
      status.value = fallback.length ? fallback.join('、') + '未采用新插图，保留基础素材。' : '';
      if (Object.keys(pending.value).length) status.value += '请逐张核实内容和画面一致性。';
      return;
    }
    for (const index of props.book.lines.keys()) {
      if (media.audio[index]) continue;
      status.value = '正在准备第 ' + (index + 1) + ' 句…';
      const result = await props.desk.request<{ audio?: string }>(
        'book-voice',
        { sessionId: props.sessionId, index, consent: true },
        props.version,
        task.signal,
      );
      if (task.signal.aborted) return;
      if (result.audio) media.audio[index] = objectUrl(result.audio, 'audio/mpeg');
    }
    status.value = '本课音频已准备，可重复播放。';
  } catch (e) {
    if (!task.signal.aborted) {
      status.value = e instanceof Error ? e.message : '服务暂不可用，请继续使用基础素材。';
    }
  } finally {
    if (!task.signal.aborted && props.desk.state.member) {
      await props.desk.loadBudget().catch(() => undefined);
    }
    busy.value = false;
    emit('pending', false);
  }
}
</script>

<template>
  <UiCard variant="default" padding="md" class="space-y-4">
    <div>
      <h2 class="text-base font-bold text-ink">
        {{ prepared ? '可选 · 课前音画准备' : '可选 · 课后精美版插图' }}
      </h2>
      <p class="mt-0.5 text-xs text-ink-muted">
        默认使用免费素材。音频与外部图片只保留在本次工作台，关闭或刷新会清除。
      </p>
    </div>

    <div v-if="prepared" class="space-y-2.5 rounded-xl border border-border bg-paper p-3.5">
      <label class="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-ink">
        <input
          v-model="voice"
          type="checkbox"
          :disabled="busy"
          class="mt-0.5 h-4 w-4 accent-forest"
        />
        <span>允许将本版英文逐句发给 Cloudflare Workers AI（Aura）合成朗读</span>
      </label>
      <UiButton variant="secondary" size="sm" :disabled="busy || !voice" @click="prepare('voice')">
        准备本课朗读
      </UiButton>
      <p class="text-[11px] text-ink-muted">
        已准备的语音可重复播放，不再扣减。额度不足可由成人带读。
      </p>
    </div>

    <div class="space-y-2.5 rounded-xl border border-border bg-paper p-3.5">
      <label class="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-ink">
        <input
          v-model="consent"
          type="checkbox"
          class="mt-0.5 h-4 w-4 accent-forest"
          @change="withdraw"
        />
        <span>
          已取得单独授权，允许发送本版英文标题与正文给 OpenAI
          生成及审核插图。取消勾选撤下本面板插图。
        </span>
      </label>
      <div class="flex flex-wrap gap-2">
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="!consent || busy"
          @click="prepare('image')"
        >
          {{ prepared ? '生成一张主图' : '生成同风格插图 · ' + book.lines.length + ' 张' }}
        </UiButton>
        <UiButton v-if="busy" variant="danger" size="sm" @click="cancel">取消生成</UiButton>
      </div>
    </div>

    <UiAlert v-if="status" tone="info">{{ status }}</UiAlert>

    <template v-for="i in slots" :key="i">
      <div
        v-if="pending[i] || approved(i)"
        class="space-y-2.5 rounded-xl border border-border bg-paper p-3.5"
      >
        <strong class="block text-xs font-bold text-ink">
          {{ i < 0 ? '主图' : '第 ' + (i + 1) + ' 页' }} ·
          {{ pending[i] ? '机器审核通过，待成人确认' : '已采用' }}
        </strong>
        <img
          :src="pending[i] || approved(i)"
          alt="候选插图"
          class="max-w-xs rounded-xl border border-border"
        />
        <div v-if="pending[i]" class="flex gap-2">
          <UiButton variant="primary" size="sm" @click="accept(i)">确认使用</UiButton>
          <UiButton variant="secondary" size="sm" @click="discard(i)">拒绝</UiButton>
        </div>
        <UiButton v-else variant="danger" size="sm" @click="remove(i)">撤下插图</UiButton>
      </div>
    </template>
  </UiCard>
</template>
