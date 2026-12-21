<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { Analysis, OrgSession } from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiField, UiIcon } from '../../../ui';
import type { Workspace } from '../workspace';
import AnalyticsView from './AnalyticsView.vue';

const { desk } = defineProps<{ desk: Workspace }>();
const emit = defineEmits<{ record: [session: OrgSession] }>();
const state = desk.state;
const admin = state.member?.role === 'admin';
const reviews = { pending: '待核对', verified: '已核实', demo: '示范课', history: '历史家教' };
type Review = keyof typeof reviews;
type Item = {
  session: OrgSession;
  at: number;
  version: number;
  review: Review;
  hasNote: boolean;
  included: boolean;
  overlap: number;
  anonymous: number;
  canEdit: boolean;
  games: number;
  size: number;
};
type Response = {
  source: 'test' | 'pilot';
  generatedAt: number;
  filter: Record<string, string>;
  items: Item[];
  cancelled: number;
  report: Analysis;
  service: { trained: number; independent: number; verified: number; pending: number };
  publicSummary: { visits: number; participants: number; activities: number } | null;
};

const query = reactive({ from: '', to: '', group: '', activity: '' });
const data = ref<Response>();
const month = ref('');
const format = (time: number) =>
  new Date(time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
const editing = ref('');
const review = ref<Review>('pending');
const duplicates = ref(0);
const done = ref('');

function setMonth() {
  if (!month.value) return;
  const [y, m] = month.value.split('-').map(Number);
  query.from = month.value + '-01';
  query.to = new Date(Date.UTC(y!, m!, 0)).toISOString().slice(0, 10);
}
async function load() {
  editing.value = '';
  data.value = undefined;
  data.value = await desk.request<Response>('impact-report', { ...query });
}
function refresh() {
  done.value = '';
  void desk.run(load);
}
onMounted(refresh);

function clear() {
  month.value = query.activity = query.from = query.to = query.group = '';
  refresh();
}
function edit(row: Item) {
  editing.value = row.session.sessionId;
  duplicates.value = row.overlap;
  review.value = row.review === 'pending' ? 'verified' : row.review;
}
function verify(row: Item) {
  void desk.run(async () => {
    await desk.request(
      'impact-review',
      { sessionId: row.session.sessionId, review: review.value, overlap: duplicates.value },
      row.version,
    );
    await load();
    done.value = '已更新课次口径，汇总已重算。';
  });
}
function download() {
  if (!data.value) return;
  const { filter, source, generatedAt, report, service } = data.value;
  const a = document.createElement('a');
  const file = {
    cancelled: data.value.cancelled,
    source,
    filter,
    generatedAt: format(generatedAt),
    timezone: 'Asia/Shanghai',
    scope: '按活动去重有效编号，未编号单列。培训为机构或组内累计。仅作描述性观察。',
    report,
    service,
  };
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }),
  );
  a.download = 'TellTale-' + source + '-impact.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  done.value = '已生成内部汇总，不含学习编号和逐题作答。';
}
</script>

<template>
  <div class="space-y-5">
    <UiCard variant="default" padding="md" class="space-y-4">
      <form class="space-y-4" @submit.prevent="refresh">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-serif text-xl font-bold text-ink">
            {{ admin ? '机构公益总览' : '本组活动与测评' }}
          </h2>
          <UiBadge v-if="data" :tone="data.source === 'test' ? 'warm' : 'mint'" dot>
            {{ data.source === 'test' ? '测试数据 · 不计入试点' : '试点 · 只计已核实课次' }}
          </UiBadge>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <UiField label="机构活动">
            <input
              v-model.trim="query.activity"
              placeholder="全部活动"
              maxlength="32"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField v-if="admin" label="小组">
            <input
              v-model.trim="query.group"
              placeholder="全部小组"
              maxlength="32"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
            />
          </UiField>
          <UiField label="按月选择">
            <input
              v-model="month"
              type="month"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              @change="setMonth"
            />
          </UiField>
          <UiField label="开始日期">
            <input
              v-model="query.from"
              type="date"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              @input="month = ''"
            />
          </UiField>
          <UiField label="结束日期">
            <input
              v-model="query.to"
              type="date"
              class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              @input="month = ''"
            />
          </UiField>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <UiButton type="submit" variant="primary" size="sm" :loading="state.busy">
            应用筛选
          </UiButton>
          <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="clear">
            重置
          </UiButton>
          <UiButton variant="secondary" size="sm" :disabled="!data || state.busy" @click="download">
            <UiIcon name="download" :size="15" />
            <span>导出当前汇总</span>
          </UiButton>
        </div>

        <p v-if="data" class="text-xs text-ink-muted">
          {{ data.filter.orgId }} / {{ data.filter.group || '全部小组' }} /
          {{ data.filter.activity || '全部活动' }} · {{ data.filter.from || '最早' }} 至
          {{ data.filter.to || '现在' }} · 上海时间
        </p>
        <UiAlert v-if="done" tone="success">{{ done }}</UiAlert>
      </form>
    </UiCard>

    <template v-if="data">
      <UiCard variant="default" padding="md" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-base font-bold text-ink">课次复核</h2>
          <p class="text-xs text-ink-muted">
            共 {{ data.items.length }} 条 · 另有 {{ data.cancelled }} 节已取消（不计统计） ·
            {{ format(data.generatedAt) }}
          </p>
        </div>

        <p
          v-if="!data.items.length"
          class="rounded-xl bg-surface-subtle p-4 text-center text-sm text-ink-muted"
        >
          这段时间暂无已结束的课次。可更换日期或活动代号。
        </p>

        <div class="divide-y divide-border">
          <div
            v-for="row in data.items"
            :key="row.session.sessionId"
            class="space-y-3 py-3.5 first:pt-0 last:pb-0"
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <strong class="text-sm font-bold text-ink">
                    {{ row.session.activityId }} · {{ row.session.groupId }} 组
                  </strong>
                  <UiBadge :tone="row.included ? 'mint' : 'neutral'">
                    {{ row.hasNote ? reviews[row.review] : '待课后记录' }}
                  </UiBadge>
                </div>
                <p class="mt-0.5 text-xs text-ink-muted">
                  {{ format(row.at) }} · {{ row.size }} 人 · 合作游戏 {{ row.games }} / 3 · 版本
                  {{ row.version }}
                </p>
              </div>
              <div class="flex gap-2">
                <UiButton
                  v-if="row.canEdit"
                  variant="secondary"
                  size="sm"
                  :disabled="state.busy"
                  @click="emit('record', row.session)"
                >
                  课后与测评
                </UiButton>
                <UiButton
                  v-if="admin && row.hasNote"
                  variant="warm"
                  size="sm"
                  :disabled="state.busy"
                  @click="edit(row)"
                >
                  核实来源
                </UiButton>
              </div>
            </div>

            <form
              v-if="editing === row.session.sessionId"
              class="space-y-3 rounded-xl border border-border bg-paper p-4"
              @submit.prevent="verify(row)"
            >
              <p class="text-xs text-ink-muted">
                对照活动总表，跨组移动者只在首组计一次。示范与历史记录不计入试点。
              </p>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <UiField label="归类">
                  <select
                    v-model="review"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                  >
                    <option v-for="(label, key) in reviews" :key="key" :value="key">
                      {{ label }}
                    </option>
                  </select>
                </UiField>
                <UiField :label="`未编号的重复人次（最多 ${row.anonymous}）`" required>
                  <input
                    v-model.number="duplicates"
                    type="number"
                    required
                    min="0"
                    :max="row.anonymous"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm tabular-nums"
                  />
                </UiField>
              </div>
              <div class="flex gap-2">
                <UiButton type="submit" variant="primary" size="sm" :loading="state.busy">
                  确认复核
                </UiButton>
                <UiButton variant="secondary" size="sm" @click="editing = ''">取消</UiButton>
              </div>
            </form>
          </div>
        </div>
      </UiCard>

      <AnalyticsView :report="data.report" />

      <UiCard variant="subtle" padding="md" class="space-y-3">
        <h2 class="text-base font-bold text-ink">志愿者与改版</h2>
        <div class="flex flex-wrap gap-3 text-sm font-semibold text-ink">
          <UiBadge tone="mint">累计培训 {{ data.service.trained }} 人</UiBadge>
          <UiBadge tone="mint">独立授课 {{ data.service.independent }} 人</UiBadge>
          <UiBadge tone="forest">已验证改版 {{ data.service.verified }} 项</UiBadge>
          <UiBadge tone="warm">待验证 {{ data.service.pending }} 条</UiBadge>
        </div>
        <template v-if="admin">
          <div class="border-t border-border pt-3 text-xs text-ink-muted">
            <strong class="block text-sm text-ink">公开口径预览</strong>
            <p v-if="data.publicSummary" class="mt-1">
              已核实 {{ data.publicSummary.activities }} 场，{{
                data.publicSummary.visits
              }}
              人次，{{ data.publicSummary.participants }}
              名有编号参与者。
            </p>
            <p v-else class="mt-1">
              仅整机构试点可预览。测试数据、筛选切片和不足 5 个有效编号的样本均隐藏。
            </p>
          </div>
        </template>
      </UiCard>
    </template>
  </div>
</template>
