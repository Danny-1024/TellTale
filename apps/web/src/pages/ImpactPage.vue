<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { GRADE_BAND_OPTIONS, type GradeBand, type PilotImpactSummary } from '@telltale/contracts';
import SevenSteps from '../classroom/SevenSteps.vue';
import {
  fetchCapabilities,
  fetchImpactSummary,
  submitImpactMeta,
  submitImpactRecord,
} from '../course/api';
import PublicShell from '../layouts/PublicShell.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';

import { takeReport, reportNote } from '../classroom/session';
const route = useRoute();
const report = takeReport();

const emptySummary: PilotImpactSummary = {
  totals: { children: 0, classes: 0, stories: 0 },
  wordGain: { preAvg: null, postAvg: null, delta: null, measuredClasses: 0 },
  trainedVolunteers: 0,
  iterations: { count: 0, items: [] },
  records: [],
};

const summary = ref<PilotImpactSummary>(emptySummary);
const loading = ref(true);
const loadError = ref('');

// 1-minute post-class form
const initialGrade =
  typeof route.query.grade === 'string' && ['1-2', '3-4', '5-6'].includes(route.query.grade)
    ? (route.query.grade as GradeBand)
    : '1-2';
const gradeBand = ref<GradeBand>(report?.gradeBand ?? initialGrade);
const childCount = ref(report?.groupSize ?? 4);
const storyCount = ref(route.query.stories === '1' ? 1 : 1);
const preAvg = ref('');
const postAvg = ref('');
const note = ref(report ? reportNote(report) : '');
const available = ref<boolean | null>(null);
const involvement = ref('');
const combinedNote = computed(() =>
  [note.value.trim(), involvement.value].filter(Boolean).join(' · '),
);
const code = ref('');
const submitting = ref(false);
const submitSuccess = ref('');
const submitError = ref('');

// Meta update (volunteers + feedback-driven iteration)
const showMetaForm = ref(false);
const volunteersInput = ref(0);
const iterVersion = ref('');
const iterFeedback = ref('');
const iterChange = ref('');
const metaCode = ref('');
const metaBusy = ref(false);
const metaSuccess = ref('');
const metaError = ref('');

const wordGainLabel = computed(() => {
  const { preAvg: pre, postAvg: post, delta } = summary.value.wordGain;
  if (pre === null || post === null || delta === null) return '待录入前后测';
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${delta} 词`;
});

function formatDate(iso: string) {
  return iso.slice(0, 10);
}

function gradeLabel(value: GradeBand) {
  return GRADE_BAND_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

function parseOptionalScore(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 5) return NaN;
  return Math.round(num * 10) / 10;
}

async function loadSummary() {
  loading.value = true;
  loadError.value = '';
  try {
    const data = await fetchImpactSummary();
    summary.value = data;
    volunteersInput.value = data.trainedVolunteers;
  } catch (cause) {
    loadError.value =
      cause instanceof Error ? cause.message : '暂时无法连接统计服务，请稍后刷新重试。';
  } finally {
    loading.value = false;
  }
}

async function handleRecordSubmit() {
  submitSuccess.value = '';
  submitError.value = '';
  const pre = parseOptionalScore(preAvg.value);
  const post = parseOptionalScore(postAvg.value);
  if (Number.isNaN(pre) || Number.isNaN(post)) {
    submitError.value = '前测 / 后测平均掌握词数请在 0–5 之间填写，或留空。';
    return;
  }
  if (available.value === false || combinedNote.value.length > 240) return;
  if (!code.value.trim()) {
    submitError.value = '请输入试点活动暗号，以免测试提交混入正式数据。';
    return;
  }
  submitting.value = true;
  try {
    summary.value = await submitImpactRecord({
      code: code.value.trim(),
      gradeBand: gradeBand.value,
      childCount: childCount.value,
      storyCount: storyCount.value,
      preAvg: pre,
      postAvg: post,
      note: combinedNote.value,
    });
    volunteersInput.value = summary.value.trainedVolunteers;
    note.value = '';
    involvement.value = '';
    code.value = '';
    preAvg.value = '';
    postAvg.value = '';
    submitSuccess.value = '已记录本节课数据，4 项统计已实时更新。';
  } catch (cause) {
    submitError.value = cause instanceof Error ? cause.message : '提交失败，请检查暗号或网络。';
  } finally {
    submitting.value = false;
  }
}

async function handleMetaSubmit() {
  metaSuccess.value = '';
  metaError.value = '';
  if (!metaCode.value.trim()) {
    metaError.value = '请输入试点活动暗号。';
    return;
  }
  const hasIteration =
    iterVersion.value.trim() || iterFeedback.value.trim() || iterChange.value.trim();
  if (
    hasIteration &&
    (!iterVersion.value.trim() || !iterFeedback.value.trim() || !iterChange.value.trim())
  ) {
    metaError.value = '如果要新增改版记录，请把版本号、收到反馈、修改内容三项填写完整。';
    return;
  }
  metaBusy.value = true;
  try {
    summary.value = await submitImpactMeta({
      code: metaCode.value.trim(),
      trainedVolunteers: volunteersInput.value,
      ...(hasIteration
        ? {
            iteration: {
              version: iterVersion.value.trim(),
              feedback: iterFeedback.value.trim(),
              changeSummary: iterChange.value.trim(),
            },
          }
        : {}),
    });
    iterVersion.value = '';
    iterFeedback.value = '';
    iterChange.value = '';
    metaSuccess.value = '志愿者人数与改版记录已更新。';
  } catch (cause) {
    metaError.value = cause instanceof Error ? cause.message : '更新失败，请检查暗号或网络。';
  } finally {
    metaBusy.value = false;
  }
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: unknown) {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const lines = [
    '指标汇总,数值',
    ['参与孩子人次', summary.value.totals.children].map(csvCell).join(','),
    ['累计上课次数', summary.value.totals.classes].map(csvCell).join(','),
    ['生成故事数', summary.value.totals.stories].map(csvCell).join(','),
    ['前测平均词数(0-5)', summary.value.wordGain.preAvg ?? ''].map(csvCell).join(','),
    ['后测平均词数(0-5)', summary.value.wordGain.postAvg ?? ''].map(csvCell).join(','),
    ['平均词汇提升', summary.value.wordGain.delta ?? ''].map(csvCell).join(','),
    ['已测课次数', summary.value.wordGain.measuredClasses].map(csvCell).join(','),
    ['已培训志愿者人数', summary.value.trainedVolunteers].map(csvCell).join(','),
    ['反馈驱动改版次数', summary.value.iterations.count].map(csvCell).join(','),
    '',
    '课次日期,年级段,参与人数,生成故事数,前测平均,后测平均,课堂观察',
    ...summary.value.records.map((r) =>
      [
        formatDate(r.createdAt),
        r.gradeBand,
        r.childCount,
        r.storyCount,
        r.preAvg ?? '',
        r.postAvg ?? '',
        r.note,
      ]
        .map(csvCell)
        .join(','),
    ),
    '',
    '迭代日期,版本,反馈来源,改版内容',
    ...summary.value.iterations.items.map((it) =>
      [formatDate(it.createdAt), it.version, it.feedback, it.changeSummary].map(csvCell).join(','),
    ),
  ];
  downloadFile('\uFEFF' + lines.join('\n'), 'telltale-impact-data.csv', 'text/csv;charset=utf-8');
}

function exportJson() {
  downloadFile(
    JSON.stringify(summary.value, null, 2),
    'telltale-impact-data.json',
    'application/json;charset=utf-8',
  );
}

onMounted(() => {
  void fetchCapabilities()
    .then((data) => {
      available.value = data.recordProtected;
    })
    .catch(() => {
      available.value = null;
    });
  void loadSummary();
});
</script>

<template>
  <PublicShell
    title="公益数据与 1 分钟记录"
    subtitle="公开只读展示 4 项真实试点指标；课后登记仅需输入试点活动暗号，不保存任何孩子个人信息。"
    show-page-header
  >
    <div class="flex flex-col gap-6">
      <SevenSteps v-if="report" :step="7" class="order-first" />
      <UiAlert v-if="loadError" tone="warning">{{ loadError }}</UiAlert>

      <!-- 4 core application-material metrics -->
      <section
        aria-label="4 项核心公益数据"
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <UiCard padding="md" class="space-y-1.5">
          <p class="text-xs font-bold text-ink-muted">1. 服务规模</p>
          <p class="font-serif text-3xl font-bold text-forest tabular-nums">
            {{ summary.totals.children }} <span class="text-base font-normal">人次</span>
          </p>
          <p class="text-xs text-ink-muted tabular-nums">
            累计 {{ summary.totals.classes }} 节课 · 生成 {{ summary.totals.stories }} 个故事
          </p>
        </UiCard>

        <UiCard padding="md" class="space-y-1.5">
          <p class="text-xs font-bold text-ink-muted">2. 词汇掌握提升（5 词）</p>
          <p class="font-serif text-3xl font-bold text-terracotta-deep tabular-nums">
            {{ wordGainLabel }}
          </p>
          <p class="text-xs text-ink-muted tabular-nums">
            <template v-if="summary.wordGain.preAvg !== null && summary.wordGain.postAvg !== null">
              前测 {{ summary.wordGain.preAvg }} → 后测 {{ summary.wordGain.postAvg }}（{{
                summary.wordGain.measuredClasses
              }}
              节已测）
            </template>
            <template v-else>记录前测与后测平均分后自动计算</template>
          </p>
        </UiCard>

        <UiCard padding="md" class="space-y-1.5">
          <p class="text-xs font-bold text-ink-muted">3. 已培训志愿者</p>
          <p class="font-serif text-3xl font-bold text-forest tabular-nums">
            {{ summary.trainedVolunteers }} <span class="text-base font-normal">人</span>
          </p>
          <p class="text-xs text-ink-muted">能独立带完一节 20 分钟故事课的志愿者</p>
        </UiCard>

        <UiCard padding="md" class="space-y-1.5">
          <p class="text-xs font-bold text-ink-muted">4. 反馈驱动改版</p>
          <p class="font-serif text-3xl font-bold text-ink tabular-nums">
            {{ summary.iterations.count }} <span class="text-base font-normal">次</span>
          </p>
          <p class="text-xs text-ink-muted">基于孩子与志愿者反馈的迭代记录</p>
        </UiCard>
      </section>

      <!-- Export bar -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-subtle/70 px-5 py-3.5"
      >
        <p class="text-sm text-ink-muted">
          申请材料可以直接导出汇总表（不含任何姓名、学校或联系方式）。
        </p>
        <div class="flex flex-wrap gap-2.5">
          <UiButton variant="secondary" size="sm" @click="exportCsv">
            <UiIcon name="download" :size="15" />
            <span>导出申请数据 (CSV)</span>
          </UiButton>
          <UiButton variant="secondary" size="sm" @click="exportJson">
            <span>导出完整数据 (JSON)</span>
          </UiButton>
        </div>
      </div>

      <!-- 2-column workspace: 1-min form + records & iteration log -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12" :class="{ 'order-first': !!report }">
        <UiCard variant="elevated" padding="lg" class="space-y-5 lg:col-span-5">
          <div class="space-y-1">
            <UiBadge tone="warm" dot>课后 1 分钟登记</UiBadge>
            <UiAlert v-if="report && !submitSuccess" tone="info"
              >已带入人数、年级、用时、翻页和三题汇总。小组首答按全组第一次选择统计，不代表个人成绩。确认前请删除身份线索，提交后内容会公开。</UiAlert
            >
            <h2 class="font-serif text-xl font-bold text-ink">记录一节真实试点课</h2>
            <p class="text-xs text-ink-muted">上课无需暗号。记录真实课次前请核对下方数据。</p>
          </div>

          <form class="space-y-4" @submit.prevent="handleRecordSubmit">
            <UiAlert v-if="available === false" tone="info"
              >本站尚未启用试点登记。可核对并复制汇总，不会提交数据。</UiAlert
            >
            <div v-if="report" class="space-y-2 rounded-xl bg-mint/40 p-4 text-sm">
              <b
                >本节小组记录 ·
                {{ new Date().toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }) }}</b
              >
              <p>{{ combinedNote }}</p>
            </div>
            <label class="block space-y-1"
              ><span class="text-sm font-bold">参与情况（选填）</span
              ><select
                v-model="involvement"
                class="block w-full rounded-xl border border-border px-3 py-2"
              >
                <option value="">暂不填写</option>
                <option>每位伙伴都有表达</option>
                <option>部分伙伴需要引导</option>
                <option>以观察和动作参与为主</option>
              </select></label
            >
            <label class="block space-y-1">
              <span class="text-sm font-bold text-ink">年级段</span>
              <select
                v-model="gradeBand"
                class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
              >
                <option v-for="item in GRADE_BAND_OPTIONS" :key="item.value" :value="item.value">
                  {{ item.label }}
                </option>
              </select>
            </label>

            <div class="grid grid-cols-2 gap-3">
              <label class="block space-y-1">
                <span class="text-sm font-bold text-ink">参与孩子数</span>
                <input
                  v-model.number="childCount"
                  type="number"
                  min="1"
                  max="200"
                  required
                  class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
              <label class="block space-y-1">
                <span class="text-sm font-bold text-ink">生成故事数</span>
                <input
                  v-model.number="storyCount"
                  type="number"
                  min="0"
                  max="50"
                  required
                  class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <label class="block space-y-1">
                <span class="text-sm font-bold text-ink">前测平均掌握词数</span>
                <input
                  v-model="preAvg"
                  type="text"
                  inputmode="decimal"
                  placeholder="0–5，选填"
                  class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
              <label class="block space-y-1">
                <span class="text-sm font-bold text-ink">后测平均掌握词数</span>
                <input
                  v-model="postAvg"
                  type="text"
                  inputmode="decimal"
                  placeholder="0–5，选填"
                  class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
            </div>

            <label class="block space-y-1">
              <span class="text-sm font-bold text-ink">一句话课堂观察 / 改进建议（选填）</span>
              <textarea
                v-model="note"
                rows="2"
                :maxlength="involvement ? 220 : 240"
                placeholder="例如：配对游戏最受欢迎，建议慢速朗读再慢一点。（勿填孩子姓名）"
                class="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </label>

            <label class="block space-y-1">
              <span class="text-sm font-bold text-ink">试点活动暗号</span>
              <input
                v-model="code"
                type="password"
                autocomplete="off"
                placeholder="输入项目活动暗号"
                class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </label>

            <UiAlert v-if="combinedNote.length > 240" tone="warning"
              >请将观察和参与情况缩短到 240 字以内。</UiAlert
            >
            <UiAlert v-if="submitSuccess" tone="success">{{ submitSuccess }}</UiAlert>
            <UiAlert v-if="submitError" tone="danger">{{ submitError }}</UiAlert>

            <UiButton
              variant="primary"
              size="lg"
              block
              type="submit"
              :disabled="submitting || available === false || combinedNote.length > 240"
            >
              <span>{{ submitting ? '正在提交…' : '提交本节课记录' }}</span>
            </UiButton>
          </form>
        </UiCard>

        <div class="space-y-6 lg:col-span-7">
          <!-- Recent anonymous records -->
          <UiCard padding="md" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-serif text-xl font-bold text-ink">匿名课次记录</h2>
              <UiBadge tone="neutral">{{ summary.records.length }} 条</UiBadge>
            </div>

            <p v-if="loading" class="py-6 text-center text-sm text-ink-muted">正在加载统计数据…</p>
            <p v-else-if="!summary.records.length" class="py-6 text-center text-sm text-ink-muted">
              还没有正式试点记录。上完第一节课后，用左侧 1 分钟表单记下来吧。
            </p>
            <div v-else class="overflow-x-auto">
              <table class="w-full border-collapse text-left text-sm">
                <thead>
                  <tr class="border-b border-border text-xs text-ink-muted">
                    <th class="py-2 pr-3 font-bold">日期</th>
                    <th class="py-2 pr-3 font-bold">年级</th>
                    <th class="py-2 pr-3 font-bold">人数/故事</th>
                    <th class="py-2 pr-3 font-bold">前→后测</th>
                    <th class="py-2 font-bold">观察</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in summary.records"
                    :key="row.id"
                    class="border-b border-border/60 last:border-b-0"
                  >
                    <td class="whitespace-nowrap py-2.5 pr-3 tabular-nums text-xs text-ink-muted">
                      {{ formatDate(row.createdAt) }}
                    </td>
                    <td class="whitespace-nowrap py-2.5 pr-3 text-xs font-semibold text-ink">
                      {{ gradeLabel(row.gradeBand) }}
                    </td>
                    <td class="whitespace-nowrap py-2.5 pr-3 tabular-nums text-xs">
                      {{ row.childCount }} 人 / {{ row.storyCount }} 篇
                    </td>
                    <td
                      class="whitespace-nowrap py-2.5 pr-3 tabular-nums text-xs font-semibold text-forest"
                    >
                      <template v-if="row.preAvg !== null && row.postAvg !== null">
                        {{ row.preAvg }} → {{ row.postAvg }}
                      </template>
                      <template v-else>—</template>
                    </td>
                    <td class="py-2.5 text-xs text-ink-muted">{{ row.note || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </UiCard>

          <!-- Iterations & volunteer count management -->
          <UiCard padding="md" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="font-serif text-xl font-bold text-ink">反馈驱动改版日志</h2>
              <UiButton variant="secondary" size="sm" @click="showMetaForm = !showMetaForm">
                {{ showMetaForm ? '收起维护表单' : '更新志愿者数 / 新增改版' }}
              </UiButton>
            </div>

            <form
              v-if="showMetaForm"
              class="space-y-3 rounded-xl border border-border bg-surface-subtle/60 p-4"
              @submit.prevent="handleMetaSubmit"
            >
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label class="block space-y-1">
                  <span class="text-xs font-bold text-ink">已培训志愿者总人数</span>
                  <input
                    v-model.number="volunteersInput"
                    type="number"
                    min="0"
                    max="10000"
                    class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                  />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs font-bold text-ink">新增改版版本号（选填）</span>
                  <input
                    v-model="iterVersion"
                    type="text"
                    maxlength="32"
                    placeholder="例如：v2.1"
                    class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                  />
                </label>
              </div>
              <label class="block space-y-1">
                <span class="text-xs font-bold text-ink">收到的反馈（选填）</span>
                <input
                  v-model="iterFeedback"
                  type="text"
                  maxlength="200"
                  placeholder="例如：志愿者反馈口令流程太繁琐，孩子容易等急。"
                  class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
              <label class="block space-y-1">
                <span class="text-xs font-bold text-ink">实际改了什么（选填）</span>
                <input
                  v-model="iterChange"
                  type="text"
                  maxlength="240"
                  placeholder="例如：移除所有登录、邀请码和锁屏口令，实现打开即上课。"
                  class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
              <label class="block space-y-1">
                <span class="text-xs font-bold text-ink">试点活动暗号</span>
                <input
                  v-model="metaCode"
                  type="password"
                  autocomplete="off"
                  placeholder="输入项目活动暗号"
                  class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </label>
              <UiAlert v-if="metaSuccess" tone="success">{{ metaSuccess }}</UiAlert>
              <UiAlert v-if="metaError" tone="danger">{{ metaError }}</UiAlert>
              <UiButton variant="primary" size="sm" type="submit" :disabled="metaBusy">
                {{ metaBusy ? '正在保存…' : '保存更新' }}
              </UiButton>
            </form>

            <p v-if="!summary.iterations.items.length" class="py-4 text-sm text-ink-muted">
              暂无改版记录。每次根据课堂反馈修改产品后，可以在这里留下一条真实迭代日志。
            </p>
            <ul v-else class="space-y-3">
              <li
                v-for="item in summary.iterations.items"
                :key="item.id"
                class="rounded-xl border border-border bg-surface-subtle/50 p-3.5"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <UiBadge tone="forest">{{ item.version }}</UiBadge>
                  <span class="text-xs text-ink-muted tabular-nums">
                    {{ formatDate(item.createdAt) }}
                  </span>
                </div>
                <p class="mt-2 text-sm text-ink-muted">反馈：{{ item.feedback }}</p>
                <p class="mt-1 text-sm font-semibold text-ink">改动：{{ item.changeSummary }}</p>
              </li>
            </ul>
          </UiCard>
        </div>
      </div>
    </div>
  </PublicShell>
</template>
