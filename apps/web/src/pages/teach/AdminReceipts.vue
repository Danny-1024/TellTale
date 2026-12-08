<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue';
import type { Workspace } from './workspace';
type EventRow = { occurredAt: number; memberId: string; event: string; subject: string | null };
type Charge = {
  receiptId: string;
  model: string;
  service: string;
  requestId: string | null;
  attempt: number;
  units: number | null;
  classId: string;
  startedAt: number;
  estimateFen: number;
  actualFen: number | null;
  state: string;
};
const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
const labels: Record<string, string> = {
  login: '登录',
  invite: '发放邀请',
  redeem: '接受邀请',
  logout: '退出',
  revoke: '撤职',
  plan: '生成教案',
  safety: '内容审核',
  story: '生成故事',
  voice: '语音',
  image: '插图',
  deluxe: '精美图',
  reserved: '在途',
  estimated: '待核对',
  uncertain: '待查账',
  cancelled: '已取消',
  settled: '已核对',
};
const events = ref<EventRow[]>([]);
const charges = ref<Charge[]>([]);
const section = ref<'audit' | 'ledger' | null>(null);
const selected = ref('');
const actual = ref('');
const checked = ref(false);
watch(
  [selected, actual],
  () => {
    checked.value = false;
  },
  { flush: 'sync' },
);
function clearReceipts() {
  selected.value = actual.value = '';
  section.value = null;
  events.value = [];
  charges.value = [];
}
onBeforeUnmount(clearReceipts);
const timestamp = (when: number) =>
  new Date(when).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
async function read(key: 'audit' | 'ledger') {
  if (state.member?.role !== 'admin') return;
  selected.value = actual.value = '';
  if (key === 'audit')
    events.value = (await desk.request<{ entries: EventRow[] }>('audit')).entries;
  else charges.value = (await desk.request<{ entries: Charge[] }>('ledger')).entries;
  section.value = key;
}
function reconcile() {
  const receiptId = selected.value;
  if (
    state.member?.role !== 'admin' ||
    !receiptId ||
    !/^[0-9]{1,8}$/.test(actual.value) ||
    !checked.value
  )
    return;
  void desk.run(async () => {
    await desk.request('reconcile', { receiptId, actualFen: Number(actual.value) });
    await read('ledger');
    await desk.loadBudget();
    state.notice = '已用实付金额替换该笔预留。';
  });
}
</script>
<template>
  <section class="sheet stack">
    <div class="between">
      <h2>本机构记录</h2>
      <div class="flex">
        <button :disabled="desk.state.busy" @click="desk.run(() => read('ledger'))">
          调用台账
        </button>
        <button :disabled="desk.state.busy" @click="desk.run(() => read('audit'))">成员日志</button>
        <button v-if="section" :disabled="state.busy" @click="clearReceipts">收起</button>
      </div>
    </div>
    <p class="sub">按北京时间倒序查看最近 100 笔。再次点选即可刷新。</p>
    <template v-if="section === 'audit'">
      <p v-if="!events.length">暂无成员操作。</p>
      <div v-for="(row, i) in events" :key="i" class="rule">
        <strong>{{ labels[row.event] ?? row.event }}</strong> · {{ timestamp(row.occurredAt) }}
        <p class="sub">
          成员 {{ row.memberId }} <span v-if="row.subject"> · 对象 {{ row.subject }}</span>
        </p>
      </div>
    </template>
    <template v-if="section === 'ledger'">
      <p v-if="!charges.length">当前阶段暂无调用费用。</p>
      <article v-for="row in charges" :key="row.receiptId" class="rule stack">
        <div class="between">
          <h3>{{ labels[row.service] ?? row.service }} · {{ row.model }}</h3>
          <span class="ribbon">{{ labels[row.state] ?? row.state }}</span>
        </div>
        <div>
          <p>
            {{ timestamp(row.startedAt) }} · 第 {{ row.attempt }} 次 · 用量
            {{ row.units ?? '待核对' }}
          </p>
          <p>
            预留 {{ row.estimateFen }} 分
            <span v-if="row.actualFen !== null">
              · 实付 {{ row.actualFen }} 分 · 差额 {{ row.actualFen - row.estimateFen }} 分</span
            >
          </p>
          <p class="sub">教案 {{ row.classId }} · 请求 {{ row.requestId ?? '未返回' }}</p>
        </div>
        <template v-if="row.actualFen === null && row.state !== 'reserved'">
          <form
            v-if="selected === row.receiptId"
            autocomplete="off"
            class="stack"
            @submit.prevent="reconcile"
          >
            <label
              >实付金额（人民币分）<input
                v-model.trim="actual"
                :disabled="state.busy"
                inputmode="numeric"
                pattern="[0-9]{1,8}"
                required
            /></label>
            <p class="hint">请仅填写已核实的账单。确认后不能再次修改，此操作不会发起支付。</p>
            <label class="option"
              ><input
                v-model="checked"
                type="checkbox"
                :disabled="state.busy"
                required
              />已核对供应商账单、请求和实付金额</label
            >
            <div class="flex">
              <button type="button" :disabled="desk.state.busy" @click="selected = actual = ''">
                取消
              </button>
              <button class="action" :disabled="desk.state.busy || !checked || !actual">
                确认登记 {{ actual }} 分
              </button>
            </div>
          </form>
          <button
            v-else
            :disabled="desk.state.busy"
            @click="
              selected = row.receiptId;
              actual = '';
            "
          >
            登记实付
          </button>
        </template>
      </article>
    </template>
  </section>
</template>
