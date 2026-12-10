<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import type { OrgSession, Analysis } from '@telltale/contracts';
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
  <div class="stack">
    <form class="sheet stack" @submit.prevent="refresh">
      <div class="between">
        <h2 class="book-heading">{{ admin ? '机构公益总览' : '本组活动与测评' }}</h2>
        <span v-if="data" class="ribbon">{{
          data.source === 'test' ? '测试数据 · 不计入试点' : '试点 · 只计已核实课次'
        }}</span>
      </div>
      <div class="filters">
        <label
          >机构活动<input v-model.trim="query.activity" placeholder="全部活动" maxlength="32"
        /></label>
        <label v-if="admin"
          >小组<input v-model.trim="query.group" placeholder="全部小组" maxlength="32"
        /></label>
        <label>按月选择<input v-model="month" type="month" @change="setMonth" /></label>
        <label>开始日期<input v-model="query.from" type="date" @input="month = ''" /></label>
        <label>结束日期<input v-model="query.to" type="date" @input="month = ''" /></label>
      </div>
      <div class="flex">
        <button class="action" :disabled="state.busy">应用筛选</button
        ><button type="button" :disabled="state.busy" @click="clear">重置</button
        ><button type="button" :disabled="!data || state.busy" @click="download">
          导出当前汇总
        </button>
      </div>
      <small v-if="data"
        >当前结果 · {{ data.filter.orgId }} / {{ data.filter.group || '全部小组' }} /
        {{ data.filter.activity || '全部活动' }} · {{ data.filter.from || '最早' }} 至
        {{ data.filter.to || '现在' }} · 上海时间</small
      >
      <p v-if="done" role="status">{{ done }}</p>
    </form>
    <template v-if="data">
      <section class="sheet stack">
        <div class="between">
          <h2>课次复核</h2>
          <span class="sub">另有 {{ data.cancelled }} 节已取消，不计参与及授课</span>
          <span class="sub">共 {{ data.items.length }} 条 · {{ format(data.generatedAt) }}</span>
        </div>
        <p v-if="!data.items.length" class="hint">
          这段时间暂无已结束的课次。可更换日期或活动代号。
        </p>
        <div v-for="row in data.items" :key="row.session.sessionId" class="stack rule">
          <div class="between">
            <div>
              <strong>{{ row.session.activityId }} · {{ row.session.groupId }} 组</strong>
              <p>{{ format(row.at) }} · {{ row.size }} 人 · 合作游戏 {{ row.games }} / 3</p>
              <small
                >{{ row.hasNote ? reviews[row.review] : '待课后记录' }} ·
                {{ row.included ? '计入当前汇总' : '暂不计入' }} · 版本 {{ row.version }}</small
              >
            </div>
            <button v-if="row.canEdit" :disabled="state.busy" @click="emit('record', row.session)">
              课后与测评
            </button>
            <button v-if="admin && row.hasNote" :disabled="state.busy" @click="edit(row)">
              核实来源
            </button>
          </div>
          <form
            v-if="editing === row.session.sessionId"
            class="hint stack"
            @submit.prevent="verify(row)"
          >
            <p>
              对照活动总表，跨组移动者只在首组计一次。有编号者按同活动去重。示范与历史记录不计入试点。
            </p>
            <div class="twin">
              <label
                >归类<select v-model="review">
                  <option v-for="(label, key) in reviews" :key="key" :value="key">
                    {{ label }}
                  </option>
                </select></label
              >
              <label
                >未编号的重复人次（最多 {{ row.anonymous }}）<input
                  v-model.number="duplicates"
                  type="number"
                  required
                  min="0"
                  :max="row.anonymous"
              /></label>
            </div>
            <button :disabled="state.busy" class="action">确认复核</button>
          </form>
        </div>
      </section>
      <AnalyticsView :report="data.report" />
      <section class="sheet stack">
        <h2>志愿者与改版</h2>
        <div class="flex">
          <b>累计培训 {{ data.service.trained }} 人</b
          ><b>独立授课 {{ data.service.independent }} 人</b
          ><b>已验证改版 {{ data.service.verified }} 项</b
          ><b>待验证 {{ data.service.pending }} 条</b>
        </div>
        <p class="sub">
          培训按机构或组内累计。其他指标按筛选课次统计。家庭学习、临时课堂和小组游戏作答不进入个人测评。
        </p>
        <template v-if="admin"
          ><h2>公开口径预览</h2>
          <p v-if="data.publicSummary">
            已核实 {{ data.publicSummary.activities }} 场，{{ data.publicSummary.visits }} 人次，{{
              data.publicSummary.participants
            }}
            名有编号参与者。
          </p>
          <p v-else>
            仅整机构试点可预览。测试数据、筛选切片和不足 5 个有效编号的样本均隐藏。
          </p></template
        >
      </section>
    </template>
  </div>
</template>
<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(175px, 100%), 1fr));
  gap: 12px;
}
</style>
