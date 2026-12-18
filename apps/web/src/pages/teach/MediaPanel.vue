<script setup lang="ts">
import { onBeforeUnmount, ref, computed } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import type { Workspace } from './workspace';
import { objectUrl, type Library } from './library';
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
const consent = ref(false),
  voice = ref(false),
  busy = ref(false),
  status = ref('');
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
    for (const index of kind === 'voice' ? props.book.lines.map((_, i) => i) : slots.value) {
      if (kind === 'voice' ? media.audio[index] : pending.value[index] || approved(index)) continue;
      status.value =
        kind === 'voice' ? '正在准备第 ' + (index + 1) + ' 句…' : '正在生成并审核插画…';
      const result = await props.desk.request<{ audio?: string; image?: string }>(
        'book-' + kind,
        { sessionId: props.sessionId, index, consent: true },
        props.version,
        task.signal,
      );
      if (task.signal.aborted) return;
      if (result.audio) media.audio[index] = objectUrl(result.audio, 'audio/mpeg');
      if (result.image) pending.value[index] = objectUrl(result.image, 'image/png');
    }
    status.value =
      kind === 'voice' ? '本课音频已准备，可重复播放。' : '请逐张核实内容和画面一致性。';
  } catch (e) {
    if (!task.signal.aborted)
      status.value = e instanceof Error ? e.message : '服务暂不可用，请继续使用基础素材。';
  } finally {
    if (kind === 'voice' && !task.signal.aborted)
      await props.desk.loadBudget().catch(() => undefined);
    busy.value = false;
    emit('pending', false);
  }
}
</script>
<template>
  <section class="sheet stack">
    <h2>{{ prepared ? '可选 · 课前准备' : '可选 · 课后精美版' }}</h2>
    <p>默认使用免费素材。音频与外部图片只保留在本次工作台，关闭或刷新会清除。</p>
    <template v-if="prepared">
      <label class="option"
        ><input v-model="voice" type="checkbox" :disabled="busy" />允许将本版英文逐句发给 Cloudflare
        Workers AI（Aura） 合成朗读</label
      >
      <button :disabled="busy || !voice" @click="prepare('voice')">准备本课朗读</button>
      <p>已准备的语音可重复播放，不再扣减。免费额度不足时可由成人带读。</p>
    </template>
    <label class="option"
      ><input
        v-model="consent"
        type="checkbox"
        @change="withdraw"
      />已取得单独授权，允许发送本版英文标题与正文给 OpenAI
      生成及审核插图。取消勾选撤下本面板插图。</label
    >
    <button :disabled="!consent || busy" @click="prepare('image')">
      {{ prepared ? '生成一张主图' : '生成同风格插图 · ' + book.lines.length + ' 张' }}
    </button>
    <button v-if="busy" @click="cancel">取消生成</button>
    <p v-if="status" class="hint" role="status">{{ status }}</p>
    <template v-for="i in slots" :key="i">
      <div v-if="pending[i] || approved(i)" class="stack">
        <strong
          >{{ i < 0 ? '主图' : '第 ' + (i + 1) + ' 页' }} ·
          {{ pending[i] ? '机器审核通过，待成人确认' : '已采用' }}</strong
        >
        <img :src="pending[i] || approved(i)" alt="候选插图" style="width: min(100%, 300px)" />
        <div v-if="pending[i]" class="flex">
          <button @click="accept(i)">确认使用</button><button @click="discard(i)">拒绝</button>
        </div>
        <button v-else @click="remove(i)">撤下插图</button>
      </div>
    </template>
  </section>
</template>
