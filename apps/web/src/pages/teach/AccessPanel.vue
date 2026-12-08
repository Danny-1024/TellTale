<script setup lang="ts">
import { ref } from 'vue';
import type { Credentials, Workspace } from './workspace';
const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
const modes = { login: '志愿者登录', redeem: '接受邀请', admin: '管理员' };
const mode = ref<keyof typeof modes>('login');
const credential = ref('');
const orgId = ref('');
const otp = ref('');
function select(next: keyof typeof modes) {
  if (desk.state.busy) return;
  mode.value = next;
  credential.value = otp.value = state.error = state.notice = '';
}
async function authenticate() {
  const data =
    mode.value === 'admin'
      ? { orgId: orgId.value, secret: credential.value, otp: otp.value }
      : mode.value === 'redeem'
        ? { inviteCode: credential.value.trim() }
        : { loginCode: credential.value.trim() };
  credential.value = otp.value = '';
  let auth: Credentials | undefined;
  await desk.run(async () => {
    auth = await desk.request<Credentials>(mode.value, data);
  });
  if (auth) desk.enter(auth);
}
</script>
<template>
  <div class="entry-grid">
    <section class="stack">
      <span class="flag">志愿者工作台</span>
      <h1>准备一节故事课</h1>
      <p>为小组准备教案，安排孩子轮流主讲。<br />没有学习编号，也能一起参与。</p>
      <div class="entry-art" aria-hidden="true">
        <img src="/valley.svg" alt="" /><img src="/telli.svg" alt="" />
      </div>
    </section>
    <section class="sheet accented stack">
      <nav class="tabs" aria-label="选择登录方式">
        <button
          v-for="(title, id) in modes"
          :key="id"
          :aria-pressed="mode === id"
          :disabled="desk.state.busy"
          @click="select(id)"
        >
          {{ title }}
        </button>
      </nav>
      <form :key="mode" class="stack" autocomplete="off" @submit.prevent="authenticate">
        <template v-if="mode === 'admin'">
          <label
            >机构代号<input
              v-model.trim="orgId"
              name="orgId"
              required
              maxlength="32"
              pattern="[A-Za-z0-9_\-]{1,32}"
              placeholder="英文、数字、短横线或下划线"
          /></label>
          <small>请核对代号。首次验证成功会创建该机构。</small>
          <label
            >管理员密钥<input
              v-model="credential"
              name="secret"
              type="password"
              autocomplete="off"
              required
          /></label>
          <label
            >动态验证码<input
              v-model.trim="otp"
              inputmode="numeric"
              name="otp"
              pattern="[0-9]{6}"
              maxlength="6"
              required
              autocomplete="one-time-code"
              placeholder="验证器中的六位数字"
          /></label>
        </template>
        <template v-else>
          <p>
            {{
              mode === 'login'
                ? '使用接受邀请后获得的个人登录码进入小组。'
                : '请向机构管理员领取一次性邀请码。成功加入后，请妥善保存个人登录码。'
            }}
          </p>
          <label
            >{{ mode === 'login' ? '个人登录码' : '一次性邀请码'
            }}<input
              v-model="credential"
              :name="mode === 'login' ? 'loginCode' : 'inviteCode'"
              type="password"
              autocomplete="off"
              required
              :placeholder="mode === 'login' ? 'TV- 开头' : 'TI- 开头'"
          /></label>
        </template>
        <button class="action" :disabled="desk.state.busy">
          {{
            desk.state.busy
              ? '正在验证…'
              : mode === 'login'
                ? '进入工作台'
                : mode === 'redeem'
                  ? '加入小组'
                  : '验证并进入'
          }}
        </button>
      </form>
      <p class="sub">共享设备请勿保存凭据。离开后需要重新登录。</p>
      <div class="rule stack">
        <strong>没有机构账号？</strong>
        <div class="flex">
          <RouterLink to="/course?mode=custom">开临时课</RouterLink
          ><RouterLink to="/demo">体验示范绘本</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
