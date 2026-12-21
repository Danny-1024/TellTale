<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { UiAlert, UiButton, UiField } from '../../../ui';
import {
  band,
  localDerivative,
  owners,
  photoCredit,
  themes,
  type PhotoEntry,
  type PhotoSource,
} from './photo';

defineOptions({ name: 'StoryPhotoSource' });
const props = defineProps<{ photo?: PhotoSource | undefined; grade: number }>();
const emit = defineEmits<{ select: [photo: PhotoSource]; remove: [] }>();

function blank(): PhotoEntry {
  return {
    owner: '合成样例',
    permit: '',
    theme: '自然',
    gradeBand: band(props.grade),
    title: '',
    titleZh: '',
    words: '',
    background: '',
    lesson: '',
    question: '这张照片让你想到哪件事？',
  };
}

const info = ref(blank());
const picture = ref('');
const error = ref('');
const consent = ref(false);
const busy = ref(false);
let version = 0;

function clear() {
  version++;
  busy.value = false;
  consent.value = false;
  error.value = '';
  if (picture.value) URL.revokeObjectURL(picture.value);
  picture.value = '';
}

watch(
  () => [props.photo, props.grade],
  () => {
    clear();
    info.value = blank();
  },
);
watch(
  info,
  () => {
    consent.value = false;
  },
  { deep: true, flush: 'sync' },
);
onBeforeUnmount(clear);

async function choose(event: Event) {
  const field = event.target as HTMLInputElement;
  const file = field.files?.[0];
  field.value = '';
  if (!file) return;
  clear();
  const id = version;
  busy.value = true;
  try {
    const safe = await localDerivative(file);
    if (version === id) picture.value = URL.createObjectURL(safe);
  } catch (e) {
    if (version === id) {
      error.value =
        e instanceof Error && !(e instanceof DOMException) ? e.message : '照片无法读取，请换一张。';
    }
  } finally {
    if (version === id) busy.value = false;
  }
}

function usePhoto() {
  if (!picture.value || busy.value) return;
  try {
    const metadata = { ...info.value };
    const credit = photoCredit(metadata, props.grade, consent.value);
    const url = picture.value;
    picture.value = '';
    clear();
    emit('select', { url, credit, question: metadata.question, metadata });
    info.value = blank();
  } catch (e) {
    error.value = e instanceof Error ? e.message : '请检查登记内容。';
  }
}
</script>

<template>
  <section class="space-y-4" aria-label="看图讲故事">
    <div
      v-if="photo"
      class="grid grid-cols-1 items-center gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2"
    >
      <img
        :src="photo.url"
        :alt="photo.credit"
        class="max-h-60 w-full rounded-xl bg-mint/40 object-contain p-1"
      />
      <div class="space-y-2 text-sm">
        <p class="text-xs text-ink-muted">{{ photo.credit }}</p>
        <h3 class="text-base font-bold text-ink">{{ photo.question }}</h3>
        <p v-if="photo.metadata" class="text-xs text-ink-muted">
          {{ photo.metadata.theme }} · {{ photo.metadata.gradeBand }} · {{ photo.metadata.words }}
          <br />{{ photo.metadata.background }} · 配套课《{{ photo.metadata.lesson }}》
        </p>
        <p class="text-xs text-ink-muted">
          不想说自己的事情时，试试想象一只小鸟来到这里会看到什么。
        </p>
        <UiButton variant="danger" size="sm" @click="emit('remove')">撤下本课图片</UiButton>
      </div>
    </div>

    <details class="rounded-xl border border-border bg-surface px-4 py-3">
      <summary class="cursor-pointer text-sm font-bold text-ink">
        登记本课照片 · {{ info.gradeBand }}
      </summary>
      <div class="mt-3 space-y-3">
        <p class="text-xs text-ink-muted">
          仅使用已获授权、无人物身份和定位线索的照片。图片在本机去除元数据，仅供本课使用，退出后不保留登记。
        </p>
        <UiField label="选择照片">
          <input
            type="file"
            accept="image/jpeg,image/png"
            class="w-full rounded-lg border border-border-strong bg-paper px-3 py-2 text-xs"
            @change="choose"
          />
        </UiField>
        <p v-if="busy" role="status" class="text-xs text-ink-muted">正在处理本机照片…</p>

        <template v-if="picture">
          <img
            :src="picture"
            alt="请核对待选照片中是否存在可识别信息"
            class="max-h-60 w-full rounded-xl bg-mint/40 object-contain p-1"
          />
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <UiField label="权属">
              <select
                v-model="info.owner"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option v-for="item in owners" :key="item">{{ item }}</option>
              </select>
            </UiField>
            <UiField label="授权代号">
              <input
                v-model.trim="info.permit"
                maxlength="24"
                placeholder="如 TEST-A，原件另存"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="主题">
              <select
                v-model="info.theme"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option v-for="item in themes" :key="item">{{ item }}</option>
              </select>
            </UiField>
            <UiField label="配套课">
              <input
                v-model.trim="info.lesson"
                maxlength="60"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="中文标题">
              <input
                v-model.trim="info.titleZh"
                maxlength="24"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="英文标题">
              <input
                v-model.trim="info.title"
                maxlength="64"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="配套英文词">
              <input
                v-model.trim="info.words"
                maxlength="64"
                placeholder="bird, tree"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="照片背景">
              <input
                v-model.trim="info.background"
                maxlength="60"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
            <UiField label="观察问题" class="sm:col-span-2">
              <input
                v-model.trim="info.question"
                maxlength="60"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              />
            </UiField>
          </div>
          <label class="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-ink">
            <input v-model="consent" type="checkbox" class="mt-0.5 h-4 w-4 accent-forest" />
            <span>我已核对该图的本课使用权、适龄段和画面安全。无可识别人物、标牌或地址。</span>
          </label>
          <div class="flex gap-2">
            <UiButton variant="primary" size="sm" :disabled="!consent" @click="usePhoto">
              选用这张照片
            </UiButton>
            <UiButton variant="secondary" size="sm" @click="clear">放弃导入</UiButton>
          </div>
        </template>

        <UiAlert v-if="error" tone="danger">{{ error }}</UiAlert>
      </div>
    </details>
  </section>
</template>
