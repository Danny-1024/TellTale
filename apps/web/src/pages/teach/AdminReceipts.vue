<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { UiBadge, UiButton, UiCard, UiField } from '../../ui';
import type { Workspace } from './workspace';

type EventRow = { occurredAt: number; memberId: string; event: string; subject: string | null };
type Charge = {
  receiptId: string;
  model: string;
  service: string;
  requestId: string | null;
  attempt: number;
  units: number | null;
  unit: string;
  period: string;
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
const next = ref<string>();
const previous = ref<string[]>([]);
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
  next.value = undefined;
  previous.value = [];
}
onBeforeUnmount(clearReceipts);

const timestamp = (when: number) =>
  new Date(when).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

async function read(key: 'audit' | 'ledger', cursors: string[] = []) {
  if (state.member?.role !== 'admin') return;
  selected.value = actual.value = '';
  if (key === 'audit') {
    events.value = (await desk.request<{ entries: EventRow[] }>('audit')).entries;
  } else {
    const before = cursors.at(-1);
    const page = await desk.request<{ entries: Charge[]; next?: string }>(
      'ledger',
      before ? { before } : {},
    );
    charges.value = page.entries;
    next.value = page.next;
    previous.value = cursors;
  }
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
    await read('ledger', previous.value);
    await desk.loadBudget();
    state.notice = '已用实付金额替换该笔预留。';
  });
}
</script>

<template>
  <UiCard variant="default" padding="md" class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-base font-bold text-ink">本机构记录</h2>
        <p class="text-xs text-ink-muted">按北京时间倒序显示，每页最多 100 笔。</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="state.busy"
          @click="desk.run(() => read('ledger'))"
        >
          调用台账
        </UiButton>
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="state.busy"
          @click="desk.run(() => read('audit'))"
        >
          成员日志
        </UiButton>
        <UiButton
          v-if="section"
          variant="ghost"
          size="sm"
          :disabled="state.busy"
          @click="clearReceipts"
        >
          收起
        </UiButton>
      </div>
    </div>

    <template v-if="section === 'audit'">
      <p v-if="!events.length" class="py-4 text-center text-sm text-ink-muted">暂无成员操作。</p>
      <div v-else class="divide-y divide-border text-sm">
        <div v-for="(row, i) in events" :key="i" class="py-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <strong class="font-bold text-ink">{{ labels[row.event] ?? row.event }}</strong>
            <span class="text-xs text-ink-muted">{{ timestamp(row.occurredAt) }}</span>
          </div>
          <p class="text-xs text-ink-muted font-mono">
            成员 {{ row.memberId }}
            <span v-if="row.subject"> · 对象 {{ row.subject }}</span>
          </p>
        </div>
      </div>
    </template>

    <template v-if="section === 'ledger'">
      <div v-if="previous.length || next" class="flex items-center gap-2 text-xs">
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="state.busy || !previous.length"
          @click="desk.run(() => read('ledger', previous.slice(0, -1)))"
        >
          上一页
        </UiButton>
        <span class="px-2 font-semibold text-ink-muted">第 {{ previous.length + 1 }} 页</span>
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="state.busy || !next"
          @click="desk.run(() => read('ledger', [...previous, next!]))"
        >
          下一页
        </UiButton>
      </div>

      <p v-if="!charges.length" class="py-4 text-center text-sm text-ink-muted">
        当前阶段暂无调用费用。
      </p>

      <div v-else class="divide-y divide-border">
        <article v-for="row in charges" :key="row.receiptId" class="space-y-2 py-3.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-bold text-ink">
              {{ labels[row.service] ?? row.service }} · {{ row.model }}
            </h3>
            <UiBadge tone="warm">{{ labels[row.state] ?? row.state }}</UiBadge>
          </div>
          <p class="text-ink-muted">
            {{ timestamp(row.startedAt) }} · 第 {{ row.attempt }} 笔 · 用量
            {{ row.units === null ? '待核对' : row.units + ' ' + row.unit }}
          </p>
          <p class="text-ink">
            预留 {{ row.estimateFen }} 分
            <span v-if="row.actualFen !== null">
              · 实付 {{ row.actualFen }} 分 · 差额 {{ row.actualFen - row.estimateFen }} 分
            </span>
          </p>
          <p class="font-mono text-[11px] text-ink-muted">
            {{
              row.period === 'development' ? '开发累计' : '试点 ' + row.period.replace('pilot-', '')
            }}
            · {{ row.classId }} · {{ row.receiptId }}
          </p>

          <template v-if="row.actualFen === null && row.state !== 'reserved'">
            <form
              v-if="selected === row.receiptId"
              autocomplete="off"
              class="space-y-2.5 rounded-xl border border-border bg-paper p-3"
              @submit.prevent="reconcile"
            >
              <UiField label="实付金额（人民币分）" required>
                <input
                  v-model.trim="actual"
                  :disabled="state.busy"
                  inputmode="numeric"
                  pattern="[0-9]{1,8}"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                />
              </UiField>
              <p class="text-ink-muted">
                请仅填写已核实的账单。确认后不能再次修改，此操作不会发起支付。
              </p>
              <label class="flex cursor-pointer items-center gap-2 text-ink">
                <input
                  v-model="checked"
                  type="checkbox"
                  :disabled="state.busy"
                  required
                  class="h-4 w-4 accent-forest"
                />
                <span>已核对供应商账单、请求和实付金额</span>
              </label>
              <div class="flex gap-2">
                <UiButton variant="secondary" size="sm" @click="selected = actual = ''"
                  >取消</UiButton
                >
                <UiButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  :disabled="state.busy || !checked || !actual"
                >
                  确认登记 {{ actual }} 分
                </UiButton>
              </div>
            </form>
            <UiButton
              v-else
              variant="secondary"
              size="sm"
              :disabled="state.busy"
              @click="
                selected = row.receiptId;
                actual = '';
              "
            >
              登记实付
            </UiButton>
          </template>
        </article>
      </div>
    </template>
  </UiCard>
</template>
