<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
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
    if (version === id)
      error.value =
        e instanceof Error && !(e instanceof DOMException) ? e.message : '照片无法读取，请换一张。';
  } finally {
    if (version === id) busy.value = false;
  }
}
function usePhoto() {
  if (!picture.value || busy.value) return;
  try {
    const metadata = { ...info.value };
    const credit = photoCredit(metadata, props.grade, consent.value);
    // Ownership of the derivative URL moves to the active lesson until removal.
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
  <section class="stack" aria-label="看图讲故事">
    <div v-if="photo" class="twin">
      <img :src="photo.url" :alt="photo.credit" />
      <div class="stack">
        <small>{{ photo.credit }}</small>
        <h3>{{ photo.question }}</h3>
        <p v-if="photo.metadata">
          {{ photo.metadata.theme }} · {{ photo.metadata.gradeBand }} · {{ photo.metadata.words
          }}<br />{{ photo.metadata.background }}<br />配套课《{{ photo.metadata.lesson }}》
        </p>
        <p>不想说自己的事情时，试试想象一只小鸟来到这里会看到什么。</p>
        <button type="button" class="danger" @click="emit('remove')">撤下本课图片</button>
      </div>
    </div>
    <details>
      <summary>登记本课照片 · {{ info.gradeBand }}</summary>
      <div class="stack">
        <small
          >仅使用已获授权、无人物身份和定位线索的照片。图片在本机去除元数据，仅供本课使用，退出后不保留登记。</small
        >
        <label>选择照片<input type="file" accept="image/jpeg,image/png" @change="choose" /></label>
        <span v-if="busy" role="status">正在处理本机照片…</span>
        <template v-if="picture">
          <img :src="picture" alt="请核对待选照片中是否存在可识别信息" />
          <div class="twin">
            <label
              >权属<select v-model="info.owner">
                <option v-for="item in owners" :key="item">{{ item }}</option>
              </select></label
            >
            <label
              >授权代号<input
                v-model.trim="info.permit"
                maxlength="24"
                placeholder="如 TEST-A，原件另存"
            /></label>
            <label
              >主题<select v-model="info.theme">
                <option v-for="item in themes" :key="item">{{ item }}</option>
              </select></label
            >
            <label>配套课<input v-model.trim="info.lesson" maxlength="60" /></label>
            <label>中文标题<input v-model.trim="info.titleZh" maxlength="24" /></label>
            <label>英文标题<input v-model.trim="info.title" maxlength="64" /></label>
            <label
              >配套英文词<input v-model.trim="info.words" maxlength="64" placeholder="bird, tree"
            /></label>
            <label>照片背景<input v-model.trim="info.background" maxlength="60" /></label>
            <label class="wide"
              >观察问题<input v-model.trim="info.question" maxlength="60"
            /></label>
          </div>
          <label class="option"
            ><input
              v-model="consent"
              type="checkbox"
            />我已核对该图的本课使用权、适龄段和画面安全。无可识别人物、标牌或地址。</label
          >
          <div class="flex">
            <button type="button" class="action" :disabled="!consent" @click="usePhoto">
              选用这张照片
            </button>
            <button type="button" @click="clear">放弃导入</button>
          </div>
        </template>
        <p v-if="error" class="warning" role="alert">{{ error }}</p>
      </div>
    </details>
  </section>
</template>
<style scoped>
img {
  display: block;
  width: 100%;
  max-height: 310px;
  object-fit: contain;
  background: var(--mint);
  border-radius: 16px;
}
</style>
