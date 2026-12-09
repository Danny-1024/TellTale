<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { photoBand, photoThemes, type PhotoCard, type PhotoPixels } from '@telltale/contracts';
import type { Workspace } from './workspace';
import type { Photo } from './library';
import { picture, samples } from './photos';
const props = defineProps<{ desk: Workspace; grade?: number; photo?: Photo | undefined }>();
const emit = defineEmits<{ select: [photo: Photo]; remove: [] }>();
const { desk } = props;
const items = ref<PhotoCard[]>();
const theme = ref('');
const confirmed = ref(false);
const removing = ref('');
const visible = computed(() =>
  items.value?.filter(
    ({ metadata: m }) =>
      (!props.grade || m.gradeBand === photoBand(props.grade)) &&
      (!theme.value || m.theme === theme.value),
  ),
);
let active = true;
let checking = false;
async function checkShelf() {
  if (checking || desk.state.busy || document.hidden || (!items.value && !props.photo?.photoId))
    return;
  const selected = props.photo?.photoId;
  checking = true;
  let current: PhotoCard[] | undefined;
  try {
    current = (await desk.request<{ items: PhotoCard[] }>('photo-list')).items;
  } catch {
    // A stale picker must not keep recommending an unverified photo.
    current = undefined;
  } finally {
    checking = false;
  }
  if (!active || desk.state.busy || selected !== props.photo?.photoId) return;
  items.value = current;
  if (selected && !current?.some((card) => card.photoId === selected)) {
    emit('remove');
    desk.state.notice = '无法确认所选图片授权，已换回基础素材。';
  }
}
const timer = window.setInterval(checkShelf, 15000);
document.addEventListener('visibilitychange', checkShelf);
onBeforeUnmount(() => {
  active = false;
  window.clearInterval(timer);
  document.removeEventListener('visibilitychange', checkShelf);
});
watch(
  () => props.photo,
  () => {
    confirmed.value = false;
  },
);
async function list() {
  items.value = undefined;
  removing.value = '';
  const data = await desk.request<{ items: PhotoCard[] }>('photo-list');
  if (active) items.value = data.items;
}
async function choose(photoId: string) {
  const result = await desk.request<PhotoCard & PhotoPixels>('photo-get', {
    photoId,
    grade: props.grade,
  });
  const url = await picture(result);
  if (!active) return URL.revokeObjectURL(url);
  emit('select', {
    url,
    photoId,
    metadata: result.metadata,
    credit: result.credit,
    question: result.metadata.question,
  });
}
async function save() {
  const photo = props.photo;
  if (!photo?.metadata || !confirmed.value || photo.photoId) return;
  const pixels = await samples(photo.url);
  if (!active || photo !== props.photo || !confirmed.value) return;
  const { photoId } = await desk.request<PhotoCard>('photo-save', {
    ...pixels,
    grade: props.grade,
    metadata: photo.metadata,
    consent: true,
  });
  if (!active) return;
  confirmed.value = false;
  theme.value = '';
  await list();
  if (active && photo === props.photo) await choose(photoId);
  desk.state.notice = '已保存到小组图库。请核对图库版本后审核本课。';
}
async function revoke(photoId: string) {
  await desk.request('photo-revoke', { photoId }, 1);
  if (props.photo?.photoId === photoId) emit('remove');
  await list();
  desk.state.notice = '已从全组图库和关联课堂撤回，请另行收回已交付的文件。';
}
</script>
<template>
  <section class="sheet stack" aria-label="小组摄影资源">
    <h3>小组图库{{ grade ? ' · ' + photoBand(grade) : '' }}</h3>
    <small
      >可选。同组志愿者可以在多节课中使用、导出和撤回。仅保存登记信息与最长边 512
      像素的画面，不公开。每组最多 12 张。清理本课不会删除图库。</small
    >
    <fieldset v-if="photo?.metadata && !photo.photoId" class="stack" :disabled="desk.state.busy">
      <label class="option"
        ><input
          v-model="confirmed"
          type="checkbox"
        />已核对同组跨课复用和导出授权，同意将这张图保存至全组撤回。</label
      >
      <button type="button" :disabled="!confirmed" @click="desk.run(save)">保存到小组图库</button>
    </fieldset>
    <p v-if="photo?.photoId" class="hint">已选用图库照片。撤下本课图片不影响其他课堂。</p>
    <div class="flex">
      <button type="button" :disabled="desk.state.busy" @click="desk.run(list)">
        {{ items ? '刷新图库' : '读取小组图库' }}
      </button>
      <label v-if="items"
        >主题<select v-model="theme">
          <option value="">全部</option>
          <option v-for="item in photoThemes" :key="item">{{ item }}</option>
        </select></label
      >
    </div>
    <p v-if="visible?.length === 0">暂无匹配的授权照片。</p>
    <article v-for="card in visible" :key="card.photoId" class="hint stack">
      <strong>{{ card.credit }}</strong>
      <small
        >{{ card.metadata.theme }} · {{ card.metadata.gradeBand }} · 配套课《{{
          card.metadata.lesson
        }}》 · 授权代号 {{ card.metadata.permit }}</small
      >
      <div class="flex">
        <button
          v-if="grade"
          type="button"
          :disabled="desk.state.busy || photo?.photoId === card.photoId"
          @click="desk.run(() => choose(card.photoId))"
        >
          选用图库照片
        </button>
        <button
          type="button"
          class="danger"
          :disabled="desk.state.busy"
          @click="removing = card.photoId"
        >
          撤回全组授权
        </button>
      </div>
      <div v-if="removing === card.photoId" class="stack">
        <p>将删除画面、登记内容和所有课堂关联，仅保留防重放摘要。已下载或打印的副本需另行收回。</p>
        <div class="flex">
          <button
            type="button"
            :disabled="desk.state.busy"
            class="danger"
            @click="desk.run(() => revoke(card.photoId))"
          >
            确认从全组撤回
          </button>
          <button type="button" :disabled="desk.state.busy" @click="removing = ''">取消</button>
        </div>
      </div>
    </article>
  </section>
</template>
