<script setup lang="ts">
import { ref } from 'vue';
import type { ImpactCard } from '@telltale/contracts';
import type { Workspace } from '../workspace';
import { keepsake, type Personal } from './personal';
const { desk, card } = defineProps<{ desk: Workspace; card: ImpactCard }>();
const selected = ref('');
const notes = [
  '愿你在下一个故事里发现新朋友。',
  '谢谢你认真听伙伴说话。',
  '带着好奇心，继续讲自己的故事。',
];
const message = ref(notes[0]!);
const receipt = ref('');
function generate() {
  receipt.value = '';
  void desk.run(async () => {
    const target = selected.value;
    const data = target
      ? await desk.request<Personal>('impact-personal', { sessionId: card.sessionId, ref: target })
      : null;
    if (target && data?.ref !== target) throw Error('请重新核对编号。');
    const pdf = await keepsake(data, message.value);
    if (!desk.state.member || target !== selected.value) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(pdf);
    a.download = target ? 'TellTale-personal.pdf' : 'TellTale-certificate.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    receipt.value = data
      ? data.story
        ? '已生成本课个人报告、故事和纪念页。'
        : '已生成个人报告和纪念页。当前没有可随附的已授权故事。'
      : '已生成无编号通用纪念页。';
  });
}
</script>
<template>
  <section class="sheet stack">
    <h2>学习报告与纪念页</h2>
    <p>
      每次只导出一个编号。请先保存测评。只有开课前另有作品保存授权、现仍有效的唯一主讲，才随附未清理的本课故事。未经长期授权请选通用纪念页，当课绘本在课堂列表单独下载。
    </p>
    <fieldset class="stack" :disabled="desk.state.busy">
      <label
        >交付对象<select v-model="selected" @change="receipt = ''">
          <option value="">无编号 · 通用纪念页</option>
          <option v-for="row in card.rows" :key="row.ref" :value="row.ref">{{ row.ref }}</option>
        </select></label
      >
      <label
        >选择志愿者寄语<select v-model="message">
          <option v-for="s in notes" :key="s">{{ s }}</option>
        </select></label
      >
      <small>仅交给相应监护人。共享设备下载后请删除本地副本。</small>
      <button class="action" @click="generate">
        {{ selected ? '下载个人报告 PDF' : '下载通用纪念页 PDF' }}
      </button>
      <p v-if="receipt" role="status">{{ receipt }}</p>
    </fieldset>
  </section>
</template>
