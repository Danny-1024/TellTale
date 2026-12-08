<script setup lang="ts">
import { onMounted, onBeforeUnmount, watch, ref } from 'vue';
import AccessPanel from './teach/AccessPanel.vue';
import AdminPanel from './teach/AdminPanel.vue';
import VolunteerPanel from './teach/VolunteerPanel.vue';
import { createWorkspace } from './teach/workspace';
import './teach/desk.css';

const desk = createWorkspace();
const state = desk.state;
const feedback = ref<HTMLElement>();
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
watch(
  () => state.error,
  (err) => {
    if (err) feedback.value?.focus();
  },
  { flush: 'post' },
);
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
  <div class="teach-shell">
    <header>
      <div class="frame between">
        <RouterLink
          v-if="!state.locked"
          to="/"
          class="logo"
          lang="en"
          aria-label="TellTale English 返回首页"
          ><img src="/telli.svg" alt="" width="50" height="50" /><span
            >TellTale<small>ENGLISH</small></span
          ></RouterLink
        >
        <span v-else class="flag">一起讲故事</span>
        <template v-if="state.member && !state.locked">
          <span class="flag"
            >{{ state.member.orgId }} ·
            {{ state.member.role === 'admin' ? '机构管理' : state.member.groupId + ' 组' }}</span
          >
          <button @click="signOut">退出工作台</button>
        </template>
        <span v-else-if="state.locked" class="sub">课堂已锁定 · 成人验证后结课</span>
        <RouterLink v-else to="/guide">使用指南</RouterLink>
      </div>
    </header>
    <main class="frame stack">
      <p v-if="state.error" ref="feedback" role="alert" tabindex="-1" class="warning">
        {{ state.error }}
      </p>
      <p v-else-if="state.busy || state.notice" role="status" class="hint">
        {{ state.busy ? '正在处理，请稍候…' : state.notice }}
      </p>
      <AccessPanel v-if="!state.member" :desk="desk" />
      <section v-else-if="state.issued" class="sheet accented stack">
        <h1>已加入 {{ state.member.groupId }} 组</h1>
        <p>
          请在私人设备上保存以下个人登录码。离开此页后无法再次查看。不要把登录码交给孩子或其他成员。
        </p>
        <code class="hint">{{ state.issued }}</code>
        <button class="action" @click="state.issued = ''">已保存，进入工作台</button>
      </section>
      <AdminPanel v-else-if="state.member.role === 'admin'" :desk="desk" />
      <VolunteerPanel v-else :desk="desk" />
    </main>
  </div>
</template>
