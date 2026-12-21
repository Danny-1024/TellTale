<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import WorkspaceShell from '../layouts/WorkspaceShell.vue';
import { UiButton, UiCard } from '../ui';
import AccessPanel from './teach/AccessPanel.vue';
import AdminPanel from './teach/AdminPanel.vue';
import VolunteerPanel from './teach/VolunteerPanel.vue';
import { createWorkspace } from './teach/workspace';

const desk = createWorkspace();
const state = desk.state;
const oldTitle = document.title;

// 共享设备切换到儿童态时，让其他工作台标签立即退出。广播从不携带机构或个人信息。
const channel =
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('telltale-teach');
if (channel) channel.onmessage = () => desk.exit();

watch(
  () => state.locked,
  (locked) => {
    if (locked) channel?.postMessage('lock');
  },
);

function signOut() {
  channel?.postMessage('exit');
  desk.exit();
}

onMounted(() => {
  document.title = '志愿者工作台 · TellTale English';
  window.addEventListener('pagehide', desk.exit);
});

onBeforeUnmount(() => {
  document.title = oldTitle;
  window.removeEventListener('pagehide', desk.exit);
  channel?.close();
  desk.exit();
});
</script>

<template>
  <WorkspaceShell
    v-if="!state.member"
    :show-sidebar="false"
    :nav-items="[]"
    active-nav=""
    :busy="state.busy"
    :error="state.error"
    :notice="state.notice"
  >
    <AccessPanel :desk="desk" />
  </WorkspaceShell>

  <WorkspaceShell
    v-else-if="state.issued"
    :show-sidebar="false"
    :nav-items="[]"
    active-nav=""
    :busy="state.busy"
    :error="state.error"
    :notice="state.notice"
  >
    <UiCard variant="accented" padding="lg" class="mx-auto w-full max-w-xl space-y-4">
      <h1 class="font-serif text-2xl font-bold text-ink">已加入 {{ state.member.groupId }} 组</h1>
      <p class="text-sm text-ink-muted">
        请在私人设备上保存以下个人登录码。离开此页后无法再次查看。不要把登录码交给孩子或其他成员。
      </p>
      <code
        class="block select-all rounded-xl border border-border bg-mint px-4 py-3 font-mono text-base font-bold text-ink break-all"
      >
        {{ state.issued }}
      </code>
      <UiButton variant="primary" size="lg" @click="state.issued = ''">
        已保存，进入工作台
      </UiButton>
    </UiCard>
  </WorkspaceShell>

  <AdminPanel v-else-if="state.member.role === 'admin'" :desk="desk" @sign-out="signOut" />
  <VolunteerPanel v-else :desk="desk" @sign-out="signOut" />
</template>
