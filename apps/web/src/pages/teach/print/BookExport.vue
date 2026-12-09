<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import { renderBook } from './book';

const props = defineProps<{
  book: StoryBook;
  artwork: string;
  credit: string;
  pages?: string[];
  verify?: () => Promise<boolean>;
}>();
const names = ['小松果', '云朵', '蓝鲸', '小橘子', '星光', '萤火虫', '彩虹小队', '月亮小队'];
const alias = ref('');
const confirmed = ref(false);
const preparing = ref(false);
const message = ref('');
let version = 0;
function expire() {
  version++;
  confirmed.value = false;
  alias.value = '';
  message.value = '';
}
watch(() => [props.book, props.artwork, props.pages, props.credit], expire, {
  deep: true,
  flush: 'sync',
});
onBeforeUnmount(expire);
async function download(format: 'png' | 'pdf') {
  if (!confirmed.value || preparing.value) return;
  const seen = version;
  preparing.value = true;
  message.value = '正在排版…';
  try {
    const result = await renderBook(props, alias.value, format);
    if (seen !== version) return;
    if (props.verify && !(await props.verify())) {
      throw new Error('expired');
    }
    if (seen !== version || !confirmed.value) return;
    const link = document.createElement('a');
    link.download = 'TellTale-storybook.' + format;
    const url = URL.createObjectURL(result);
    link.href = url;
    try {
      link.click();
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }
    message.value = '请在下载记录中核对文件，交付后删除共享设备上的副本。';
  } catch {
    if (seen === version) {
      confirmed.value = false;
      message.value = '未能下载。请重新核对本课授权、文字和插图后再试。';
    }
  } finally {
    preparing.value = false;
  }
}
</script>

<template>
  <section class="sheet stack" aria-label="绘本下载">
    <div>
      <span class="flag">把故事带回家</span>
      <h2 class="book-heading">《{{ book.titleZh }}》</h2>
    </div>
    <label
      >匿名笔名（可选）
      <select
        v-model="alias"
        :disabled="preparing"
        @change="
          confirmed = false;
          message = '';
        "
      >
        <option value="">不署名</option>
        <option v-for="name in names" :key="name" :value="name">{{ name }}</option>
      </select>
    </label>
    <label class="option">
      <input v-model="confirmed" type="checkbox" :disabled="preparing" />
      我是带课成人，已核对接收人、本版作品保存授权和插图使用许可。
    </label>
    <div class="flex">
      <button
        class="action"
        type="button"
        :disabled="!confirmed || preparing"
        @click="download('png')"
      >
        下载绘本 PNG
      </button>
      <button type="button" :disabled="!confirmed || preparing" @click="download('pdf')">
        下载 A4 打印版 PDF
      </button>
    </div>
    <small role="status">{{
      message || '文件可离线阅读。仅限交付给获准的接收人，请勿公开转发。'
    }}</small>
  </section>
</template>
