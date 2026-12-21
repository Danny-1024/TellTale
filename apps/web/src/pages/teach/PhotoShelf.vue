<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { photoBand, photoThemes, type PhotoCard, type PhotoPixels } from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../../ui';
import type { Photo } from './library';
import { picture, samples } from './photos';
import type { Workspace } from './workspace';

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
  <UiCard variant="default" padding="md" class="space-y-4" aria-label="小组摄影资源">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <UiIcon name="camera" :size="18" class="text-forest" />
        <h3 class="text-base font-bold text-ink">
          小组图库{{ grade ? ' · ' + photoBand(grade) : '' }}
        </h3>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <select
          v-if="items"
          v-model="theme"
          aria-label="按主题筛选"
          class="min-h-9 rounded-lg border border-border-strong bg-surface px-2.5 text-xs text-ink"
        >
          <option value="">全部主题</option>
          <option v-for="item in photoThemes" :key="item">{{ item }}</option>
        </select>
        <UiButton variant="secondary" size="sm" :disabled="desk.state.busy" @click="desk.run(list)">
          {{ items ? '刷新图库' : '读取小组图库' }}
        </UiButton>
      </div>
    </div>

    <p class="text-xs leading-relaxed text-ink-muted">
      同组志愿者可以在多节课中使用、导出和撤回。仅保存登记信息与最长边 512
      像素的画面，不公开。每组最多 12 张。清理本课不会删除图库。
    </p>

    <fieldset
      v-if="photo?.metadata && !photo.photoId"
      class="space-y-2.5 rounded-xl border border-border bg-paper p-3.5"
      :disabled="desk.state.busy"
    >
      <label class="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-ink">
        <input v-model="confirmed" type="checkbox" class="mt-0.5 h-4 w-4 accent-forest" />
        <span>已核对同组跨课复用和导出授权，同意将这张图保存至全组撤回。</span>
      </label>
      <UiButton variant="primary" size="sm" :disabled="!confirmed" @click="desk.run(save)">
        保存到小组图库
      </UiButton>
    </fieldset>

    <UiAlert v-if="photo?.photoId" tone="success">
      已选用图库照片。撤下本课图片不影响其他课堂。
    </UiAlert>

    <p v-if="visible?.length === 0" class="py-4 text-center text-sm text-ink-muted">
      暂无匹配的授权照片。
    </p>

    <div v-if="visible?.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <article
        v-for="card in visible"
        :key="card.photoId"
        class="space-y-2.5 rounded-2xl border border-border bg-paper p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <strong class="text-sm font-bold text-ink">{{ card.credit }}</strong>
          <UiBadge tone="mint">{{ card.metadata.theme }}</UiBadge>
        </div>
        <p class="text-xs text-ink-muted">
          {{ card.metadata.gradeBand }} · 配套课《{{ card.metadata.lesson }}》 · 授权代号
          {{ card.metadata.permit }}
        </p>
        <div class="flex flex-wrap gap-2">
          <UiButton
            v-if="grade"
            variant="primary"
            size="sm"
            :disabled="desk.state.busy || photo?.photoId === card.photoId"
            @click="desk.run(() => choose(card.photoId))"
          >
            选用图库照片
          </UiButton>
          <UiButton
            variant="danger"
            size="sm"
            :disabled="desk.state.busy"
            @click="removing = card.photoId"
          >
            撤回全组授权
          </UiButton>
        </div>
        <div
          v-if="removing === card.photoId"
          class="space-y-2 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
        >
          <p>
            将删除画面、登记内容和所有课堂关联，仅保留防重放摘要。已下载或打印的副本需另行收回。
          </p>
          <div class="flex gap-2">
            <UiButton
              variant="danger"
              size="sm"
              :disabled="desk.state.busy"
              @click="desk.run(() => revoke(card.photoId))"
            >
              确认从全组撤回
            </UiButton>
            <UiButton variant="secondary" size="sm" @click="removing = ''">取消</UiButton>
          </div>
        </div>
      </article>
    </div>
  </UiCard>
</template>
