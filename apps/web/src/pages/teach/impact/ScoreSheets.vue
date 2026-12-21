<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ImpactCard, ImpactRow } from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiField } from '../../../ui';
import type { Workspace } from '../workspace';
import { importRows, reasons, scoreHint, stages, writableRows } from './cards';

const { card, desk } = defineProps<{ card: ImpactCard; desk: Workspace }>();
const emit = defineEmits<{ saved: [card: ImpactCard]; dirty: [value: boolean] }>();
const state = desk.state;
const reason = ref('');
const paste = ref('');
const info = ref('');
const problem = ref('');
const rows = ref<ImpactRow[]>([]);
const existing = computed(() => card.rows.some((row) => row.pre || row.post || row.delayed));
const ready = computed(() => card.words.length === 5 && card.rows.length > 0);
const dirty = computed(
  () => !!paste.value || !!reason.value || JSON.stringify(rows.value) !== JSON.stringify(card.rows),
);

watch(dirty, (value) => emit('dirty', value));
watch(
  () => card.rows,
  (newRows, oldRows) => {
    if (oldRows && JSON.stringify(newRows) === JSON.stringify(oldRows)) return;
    rows.value = newRows.map((r) => ({ ...r }));
    reason.value = paste.value = '';
  },
  { immediate: true },
);

function clearMessage() {
  info.value = problem.value = '';
}
function preview() {
  clearMessage();
  try {
    rows.value = importRows(paste.value, rows.value);
    paste.value = '';
    info.value = '已填入下方纸卡。请逐人检查并保存。';
  } catch (e) {
    problem.value = (e as Error).message;
  }
}
function save() {
  clearMessage();
  if (!ready.value) return;
  void desk.run(async () => {
    if (paste.value.trim()) throw new Error('请先将批量数据填入纸卡。');
    const updates = writableRows(rows.value);
    if (!updates.some((row) => row.pre || row.post || row.delayed)) {
      throw new Error('请至少录入一项测评。');
    }
    if (
      existing.value &&
      JSON.stringify(updates) !== JSON.stringify(writableRows(card.rows)) &&
      !reason.value
    ) {
      throw new Error('请写明更正或补录原因。');
    }
    const { sessionId, wordVersion, words, version } = card;
    const next = await desk.request<ImpactCard>(
      'impact-scores',
      { sessionId, words, wordVersion, rows: updates, reason: reason.value },
      version,
    );
    rows.value = next.rows.map((r) => ({ ...r }));
    reason.value = paste.value = '';
    emit('saved', next);
    info.value =
      next.version === version ? '作答与原记录一致，没有增加记录。' : '已按本课词义保存纸卡。';
  });
}
</script>

<template>
  <UiAlert v-if="!ready" tone="info">
    {{
      card.rows.length
        ? '本课没有已锁定的五词版本，无法配对独立测评。'
        : '本课没有有效的学习编号。可保留小组回顾。'
    }}
  </UiAlert>

  <form
    v-else
    class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    autocomplete="off"
    @submit.prevent="save"
    @input="clearMessage"
  >
    <UiCard
      variant="accented"
      padding="md"
      as="aside"
      class="space-y-4 lg:sticky lg:top-6 lg:col-span-4"
    >
      <div class="space-y-1">
        <UiBadge tone="warm" dot>五词纸卡 · {{ card.rows.length }} 人</UiBadge>
        <h2 class="font-serif text-xl font-bold text-ink">原课词序</h2>
      </div>
      <ol class="list-decimal divide-y divide-border pl-5 text-sm">
        <li v-for="w in card.words" :key="w.en" class="py-1.5">
          <strong lang="en" class="font-display font-bold text-ink">{{ w.en }}</strong>
          <span class="text-ink-muted"> · {{ w.zh }}</span>
        </li>
      </ol>
      <p class="text-xs text-ink-muted">词义版本 {{ card.wordVersion }}</p>
      <p class="rounded-xl bg-mint/60 p-3 text-xs leading-relaxed text-ink-muted">
        1 独立答对 · 0 独立答错 · a 辅助 · m 缺测。空白表示未录入。打乱题序可填「54321=00001」。
      </p>

      <details class="rounded-xl border border-border bg-paper p-3 text-xs">
        <summary class="cursor-pointer font-bold text-ink">批量粘贴纸表</summary>
        <div class="mt-3 space-y-2.5">
          <textarea
            v-model="paste"
            rows="4"
            maxlength="1200"
            :disabled="state.busy"
            placeholder="A01 10000 11110&#10;A02 11000 11am0 - 辅助"
            class="w-full rounded-lg border border-border-strong bg-surface p-2.5 font-mono text-xs"
          />
          <p class="text-ink-muted">空格或制表符分隔，请勿粘贴姓名。</p>
          <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="preview">
            填入纸卡
          </UiButton>
          <UiAlert v-if="problem" tone="danger">{{ problem }}</UiAlert>
        </div>
      </details>
    </UiCard>

    <div class="space-y-4 lg:col-span-8">
      <UiCard
        v-for="(row, index) in rows"
        :key="row.ref"
        variant="default"
        padding="md"
        class="space-y-4"
      >
        <fieldset :disabled="state.busy" class="space-y-4 border-0 p-0">
          <legend class="font-serif text-lg font-bold text-ink">
            纸卡 {{ index + 1 }} · {{ row.ref }}
          </legend>
          <div class="grid grid-cols-2 gap-3">
            <UiField label="本课角色">
              <select
                v-model="row.role"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option value="lead">主讲</option>
                <option value="partner">协作</option>
              </select>
            </UiField>
            <UiField label="交叉观察顺序">
              <select
                v-model="row.order"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option value="none">未开展</option>
                <option value="first">第一节</option>
                <option value="second">第二节</option>
              </select>
            </UiField>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <UiField
              v-for="(label, key) in stages"
              :key="key"
              :label="label"
              :hint="key !== 'delayed' || row.due ? scoreHint(row[key]) : undefined"
            >
              <input
                v-if="key !== 'delayed' || row.due"
                v-model.trim="row[key]"
                :aria-label="row.ref + ' ' + label"
                spellcheck="false"
                autocapitalize="none"
                placeholder="5 位作答"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 font-mono text-sm"
              />
              <div v-else class="flex min-h-10 items-center">
                <UiBadge tone="warm">未到期</UiBadge>
              </div>
            </UiField>
          </div>

          <UiField
            v-if="row.due"
            label="次课复习前的复测"
            hint="与原课至少相隔 24 小时。整次缺测可填 mmmmm 并注明原因。"
          >
            <select
              v-model="row.followId"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option value="">未选课次</option>
              <option v-for="o in row.options" :key="o.sessionId" :value="o.sessionId">
                {{ o.activityId }} · {{ o.sessionId.slice(0, 8) }}
              </option>
            </select>
          </UiField>

          <UiField
            v-if="/[am]/i.test((row.pre + row.post + row.delayed).normalize('NFKC'))"
            label="辅助或缺测原因"
            required
          >
            <select
              v-model="row.reason"
              required
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option value="">请选择</option>
              <option v-for="v in reasons" :key="v">{{ v }}</option>
            </select>
          </UiField>
        </fieldset>
      </UiCard>

      <UiField v-if="existing" label="测评更正或补录理由">
        <input
          v-model.trim="reason"
          :disabled="state.busy"
          maxlength="60"
          placeholder="如补录下次课复测，请勿填写个人信息"
          class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
        />
      </UiField>

      <UiButton type="submit" variant="primary" size="lg" block :loading="state.busy">
        保存独立测评
      </UiButton>
      <UiAlert v-if="info" tone="success">{{ info }}</UiAlert>
    </div>
  </form>
</template>
