<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ImpactCard, ImpactRow } from '@telltale/contracts';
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
    if (!updates.some((row) => row.pre || row.post || row.delayed))
      throw new Error('请至少录入一项测评。');
    if (
      existing.value &&
      JSON.stringify(updates) !== JSON.stringify(writableRows(card.rows)) &&
      !reason.value
    )
      throw new Error('请写明更正或补录原因。');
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
  <div v-if="!ready" class="hint">
    {{
      card.rows.length
        ? '本课没有已锁定的五词版本，无法配对独立测评。'
        : '本课没有有效的学习编号。可保留小组回顾。'
    }}
  </div>
  <form v-else class="desk" autocomplete="off" @submit.prevent="save" @input="clearMessage">
    <aside class="stack sheet accented">
      <div>
        <span class="flag">五词纸卡 · {{ card.rows.length }} 人</span>
        <h2 class="book-heading">原课词序</h2>
      </div>
      <ol>
        <li v-for="w in card.words" :key="w.en">
          <strong lang="en">{{ w.en }}</strong> · {{ w.zh }}
        </li>
      </ol>
      <small>词义版本 {{ card.wordVersion }}</small>
      <p class="hint">
        1 独立答对 · 0 独立答错 · a 辅助 · m 缺测。五项均为独立作答才计总分。空白表示未录入。
      </p>
      <p class="sub">
        默认按上方词序录入。打乱题序时请填「题序=作答」。例如倒序 54321=00001 会换回原课词序 10000。
      </p>
      <details>
        <summary>批量粘贴纸表</summary>
        <div class="stack">
          <label
            >每行依次写编号、前测、后测、复测、原因
            <textarea
              v-model="paste"
              rows="4"
              maxlength="1200"
              :disabled="state.busy"
              placeholder="A01 10000 11110&#10;A02 11000 11am0 - 辅助"
            />
          </label>
          <small
            >以空格或制表符分隔。复测和原因可省略，短横线或表格空单元格保留原值。请勿粘贴姓名。</small
          >
          <button type="button" :disabled="state.busy" @click="preview">填入纸卡</button>
          <p v-if="problem" role="alert" class="warning">{{ problem }}</p>
        </div>
      </details>
    </aside>
    <div class="stack">
      <fieldset
        v-for="(row, index) in rows"
        :key="row.ref"
        class="sheet stack"
        :disabled="state.busy"
      >
        <legend>纸卡 {{ index + 1 }} · {{ row.ref }}</legend>
        <div class="twin">
          <label
            >本课角色<select v-model="row.role">
              <option value="lead">主讲</option>
              <option value="partner">协作</option>
            </select></label
          >
          <label
            >交叉观察顺序<select v-model="row.order">
              <option value="none">未开展</option>
              <option value="first">第一节</option>
              <option value="second">第二节</option>
            </select></label
          >
        </div>
        <div class="answers">
          <label v-for="(label, key) in stages" :key="key"
            >{{ label }}
            <template v-if="key !== 'delayed' || row.due">
              <input
                v-model.trim="row[key]"
                :aria-label="row.ref + ' ' + label"
                spellcheck="false"
                autocapitalize="none"
                placeholder="5 位作答"
              />
              <small>{{ scoreHint(row[key]) }}</small>
            </template>
            <span v-else class="ribbon">未到期</span>
          </label>
        </div>
        <label v-if="row.due"
          >次课复习前的复测
          <select v-model="row.followId">
            <option value="">未选课次</option>
            <option v-for="o in row.options" :key="o.sessionId" :value="o.sessionId">
              {{ o.activityId }} · {{ o.sessionId.slice(0, 8) }}
            </option>
          </select>
          <small>与原课至少相隔 24 小时。整次缺测可填 mmmmm 并注明原因。</small>
        </label>
        <label v-if="/[am]/i.test((row.pre + row.post + row.delayed).normalize('NFKC'))"
          >辅助或缺测原因
          <select v-model="row.reason" required>
            <option value="">请选择</option>
            <option v-for="v in reasons" :key="v">{{ v }}</option>
          </select>
        </label>
      </fieldset>
      <label v-if="existing"
        >测评更正或补录理由<input
          v-model.trim="reason"
          :disabled="state.busy"
          maxlength="60"
          placeholder="如补录下次课复测，请勿填写个人信息"
      /></label>
      <button class="action" :disabled="state.busy">保存独立测评</button>
      <p v-if="info" role="status" class="hint">{{ info }}</p>
    </div>
  </form>
</template>
<style scoped>
legend {
  padding-inline: 8px;
  font-weight: bold;
}
ol {
  padding-inline-start: 1.35rem;
  margin: 0;
}
li {
  padding: 6px 0;
  border-bottom: 1px dashed var(--line);
}
li::marker {
  color: var(--forest);
}
li strong {
  font: 700 1.06rem/1.4 var(--book);
}
.answers {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.answers label {
  display: grid;
  align-content: start;
  min-width: 0;
}
.answers .ribbon {
  padding: 12px;
}
@media (max-width: 550px) {
  .answers {
    grid-template-columns: 1fr;
  }
  .answers label {
    grid-template-columns: 3rem minmax(0, 1fr);
    align-items: center;
  }
  .answers small {
    grid-column: 2;
  }
}
</style>
