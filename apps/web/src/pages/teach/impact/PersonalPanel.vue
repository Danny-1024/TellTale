<script setup lang="ts">
import { ref } from 'vue';
import type { ImpactCard } from '@telltale/contracts';
import { UiAlert, UiButton, UiCard, UiField, UiIcon } from '../../../ui';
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
  <UiCard variant="accented" padding="lg" class="max-w-2xl space-y-4">
    <div class="space-y-1">
      <h2 class="font-serif text-xl font-bold text-ink">学习报告与纪念页</h2>
      <p class="text-xs leading-relaxed text-ink-muted">
        每次只导出一个编号。请先保存测评。未经长期授权请选通用纪念页；仅交给相应监护人，共享设备下载后请删除本地副本。
      </p>
    </div>

    <fieldset class="space-y-4 border-0 p-0" :disabled="desk.state.busy">
      <UiField label="交付对象">
        <select
          v-model="selected"
          class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
          @change="receipt = ''"
        >
          <option value="">无编号 · 通用纪念页</option>
          <option v-for="row in card.rows" :key="row.ref" :value="row.ref">{{ row.ref }}</option>
        </select>
      </UiField>
      <UiField label="选择志愿者寄语">
        <select
          v-model="message"
          class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
        >
          <option v-for="s in notes" :key="s">{{ s }}</option>
        </select>
      </UiField>
      <UiButton variant="primary" size="lg" :loading="desk.state.busy" @click="generate">
        <UiIcon name="download" :size="18" />
        <span>{{ selected ? '下载个人报告 PDF' : '下载通用纪念页 PDF' }}</span>
      </UiButton>
      <UiAlert v-if="receipt" tone="success">{{ receipt }}</UiAlert>
    </fieldset>
  </UiCard>
</template>
