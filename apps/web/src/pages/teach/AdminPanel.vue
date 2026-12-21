<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { OrgMember } from '@telltale/contracts';
import WorkspaceShell, { type WorkspaceNavItem } from '../../layouts/WorkspaceShell.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiField, UiIcon } from '../../ui';
import AdminReceipts from './AdminReceipts.vue';
import BudgetPanel from './BudgetPanel.vue';
import ImpactPanel from './impact/ImpactPanel.vue';
import ServicePanel from './impact/ServicePanel.vue';
import type { Workspace } from './workspace';

const { desk } = defineProps<{ desk: Workspace }>();
const emit = defineEmits<{ signOut: [] }>();
const state = desk.state;

const navItems: WorkspaceNavItem[] = [
  { id: 'manage', label: '成员与预算', icon: 'shield' },
  { id: 'impact', label: '公益总览', icon: 'chart' },
  { id: 'service', label: '志愿服务', icon: 'users' },
];

const tab = ref<'manage' | 'impact' | 'service'>('manage');
const group = ref('');
const invited = ref<{ inviteCode: string; expiresAt: number } | null>(null);
const members = ref<OrgMember[]>([]);
const selected = ref('');

function selectTab(next: string) {
  tab.value = next as typeof tab.value;
  state.notice = state.error = '';
}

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
  <WorkspaceShell
    :nav-items="navItems"
    :active-nav="tab"
    :org-label="state.member?.orgId ?? ''"
    role-label="机构管理"
    :busy="state.busy"
    :error="state.error"
    :notice="state.notice"
    @select="selectTab"
    @sign-out="emit('signOut')"
  >
    <ImpactPanel v-if="tab === 'impact'" :desk="desk" />
    <ServicePanel v-else-if="tab === 'service'" :desk="desk" />

    <section v-else class="space-y-5">
      <div>
        <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">成员与预算</h1>
        <p class="mt-0.5 text-sm text-ink-muted">邀请志愿者、管理权限与机构调用额度。</p>
      </div>

      <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div class="space-y-5 lg:col-span-5">
          <UiCard variant="default" padding="md" class="space-y-4">
            <h2 class="text-base font-bold text-ink">邀请志愿者</h2>
            <form class="space-y-3" autocomplete="off" @submit.prevent="invite">
              <UiField
                label="分配小组"
                for-id="invite-group"
                hint="每个邀请码只能使用一次。成员只能访问所分配的小组。"
                required
              >
                <input
                  id="invite-group"
                  v-model.trim="group"
                  name="groupId"
                  required
                  maxlength="32"
                  pattern="[A-Za-z0-9_\-]{1,32}"
                  placeholder="例如 spring-01"
                  :disabled="state.busy || !!invited"
                  class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
                />
              </UiField>

              <UiAlert v-if="invited" tone="success">
                <p class="font-semibold">请私下发送给受邀成人</p>
                <code
                  class="my-1.5 block select-all rounded-lg bg-surface px-3 py-2 font-mono text-sm font-bold text-ink break-all"
                >
                  {{ invited.inviteCode }}
                </code>
                <p class="text-xs text-ink-muted">
                  北京时间
                  {{
                    new Date(invited.expiresAt).toLocaleTimeString('zh-CN', {
                      timeZone: 'Asia/Shanghai',
                    })
                  }}
                  前有效。
                </p>
                <template #actions>
                  <UiButton variant="secondary" size="sm" @click="invited = null">
                    已记录，隐藏邀请码
                  </UiButton>
                </template>
              </UiAlert>
              <UiButton v-else type="submit" variant="primary" block :loading="state.busy">
                生成一次性邀请码
              </UiButton>
            </form>
          </UiCard>

          <BudgetPanel :desk="desk" />
        </div>

        <div class="space-y-5 lg:col-span-7">
          <UiCard variant="accented" padding="md" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="text-base font-bold text-ink">机构成员</h2>
                <p class="text-xs text-ink-muted">撤职后，该成员的登录码和已登录设备将同时失效。</p>
              </div>
              <UiButton
                variant="secondary"
                size="sm"
                :disabled="state.busy"
                @click="desk.run(refresh)"
              >
                <UiIcon name="refresh" :size="15" />
                <span>刷新成员</span>
              </UiButton>
            </div>

            <div class="divide-y divide-border">
              <div
                v-for="person in members"
                :key="person.memberId"
                class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <div class="flex items-center gap-2">
                    <strong class="text-sm font-bold text-ink">
                      {{ person.role === 'admin' ? '管理员' : '志愿者' }}
                    </strong>
                    <UiBadge v-if="person.role === 'volunteer'" tone="mint">
                      {{ person.groupId }} 组
                    </UiBadge>
                  </div>
                  <p class="text-xs text-ink-muted font-mono">{{ person.memberId }}</p>
                </div>

                <template v-if="person.role === 'volunteer'">
                  <div v-if="selected === person.memberId" class="flex gap-2">
                    <UiButton
                      variant="secondary"
                      size="sm"
                      :disabled="state.busy"
                      @click="selected = ''"
                    >
                      取消
                    </UiButton>
                    <UiButton variant="danger" size="sm" :disabled="state.busy" @click="revoke">
                      确认撤职
                    </UiButton>
                  </div>
                  <UiButton
                    v-else
                    variant="ghost"
                    size="sm"
                    :disabled="state.busy"
                    @click="selected = person.memberId"
                  >
                    撤销权限
                  </UiButton>
                </template>
              </div>
            </div>
          </UiCard>

          <AdminReceipts :desk="desk" />
        </div>
      </div>
    </section>
  </WorkspaceShell>
</template>
