<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { OrgMember } from '@telltale/contracts';
import BudgetPanel from './BudgetPanel.vue';
import AdminReceipts from './AdminReceipts.vue';
import type { Workspace } from './workspace';
import ImpactPanel from './impact/ImpactPanel.vue';
import ServicePanel from './impact/ServicePanel.vue';
const tabs = { manage: '志愿者与预算', impact: '公益统计', service: '志愿服务' };
const tab = ref<keyof typeof tabs>('manage');
const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
const group = ref('');
const invited = ref<{ inviteCode: string; expiresAt: number } | null>(null);
const members = ref<OrgMember[]>([]);
const selected = ref('');
async function refresh() {
  selected.value = '';
  members.value = (await desk.request<{ members: OrgMember[] }>('members')).members;
}
onMounted(() =>
  desk.run(async () => {
    await refresh();
    await desk.loadBudget();
  }),
);
function invite() {
  void desk.run(async () => {
    invited.value = await desk.request('invite', { groupId: group.value });
  });
}
function revoke() {
  void desk.run(async () => {
    await desk.request('revoke', { memberId: selected.value });
    await refresh();
    state.notice = '已撤销志愿者权限，原登录码与会话已失效。';
  });
}
</script>
<template>
  <nav class="tabs" aria-label="管理工作台">
    <button
      v-for="(label, id) in tabs"
      :key="id"
      :aria-pressed="tab === id"
      :disabled="state.busy"
      @click="
        tab = id;
        state.notice = state.error = '';
      "
    >
      {{ label }}
    </button>
  </nav>
  <ImpactPanel v-if="tab === 'impact'" :desk="desk" />
  <ServicePanel v-else-if="tab === 'service'" :desk="desk" />
  <div v-else class="desk">
    <div class="stack">
      <form class="sheet stack" autocomplete="off" @submit.prevent="invite">
        <h2>邀请志愿者</h2>
        <label
          >分配小组<input
            v-model.trim="group"
            name="groupId"
            required
            maxlength="32"
            pattern="[A-Za-z0-9_\-]{1,32}"
            placeholder="例如 spring-01"
            :disabled="state.busy || !!invited"
        /></label>
        <p class="sub">每个邀请码只能使用一次。成员只能访问所分配的小组。</p>
        <div v-if="invited" class="hint stack">
          <strong>请私下发送给受邀成人</strong>
          <code>{{ invited.inviteCode }}</code>
          <p>
            北京时间
            {{
              new Date(invited.expiresAt).toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai' })
            }}
            前有效。
          </p>
          <button type="button" @click="invited = null">已记录，隐藏邀请码</button>
        </div>
        <button v-else class="action" :disabled="state.busy">生成一次性邀请码</button>
      </form>
      <BudgetPanel :desk="desk" />
    </div>
    <div class="stack">
      <section class="sheet accented stack">
        <div class="between">
          <h2>机构成员</h2>
          <button :disabled="state.busy" @click="desk.run(refresh)">刷新成员</button>
        </div>
        <p class="sub">按成员代号核对权限。撤职后，该成员的登录码和已登录设备将同时失效。</p>
        <div v-for="person in members" :key="person.memberId" class="between rule">
          <div>
            <strong>{{ person.role === 'admin' ? '管理员' : '志愿者 · ' + person.groupId }}</strong>
            <p class="sub">{{ person.memberId }}</p>
          </div>
          <template v-if="person.role === 'volunteer'">
            <div v-if="selected === person.memberId" class="flex">
              <button :disabled="state.busy" @click="selected = ''">取消</button>
              <button class="danger" :disabled="state.busy" @click="revoke">确认撤职</button>
            </div>
            <button v-else :disabled="state.busy" @click="selected = person.memberId">
              撤销权限
            </button>
          </template>
        </div>
      </section>
      <AdminReceipts :desk="desk" />
    </div>
  </div>
</template>
