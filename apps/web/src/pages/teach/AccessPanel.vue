<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiBadge, UiButton, UiCard, UiField, UiIcon } from '../../ui';
import type { Credentials, Workspace } from './workspace';

const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
const adminMode = ref(false);
const credential = ref('');
const orgId = ref('');
const otp = ref('');

const isInviteCode = computed(() => /^ti-/i.test(credential.value.trim()));

function toggleMode() {
  if (state.busy) return;
  adminMode.value = !adminMode.value;
  credential.value = otp.value = state.error = state.notice = '';
}

async function authenticate() {
  const trimmed = credential.value.trim();
  const action = adminMode.value ? 'admin' : isInviteCode.value ? 'redeem' : 'login';
  const data =
    action === 'admin'
      ? { orgId: orgId.value, secret: credential.value, otp: otp.value }
      : action === 'redeem'
        ? { inviteCode: trimmed }
        : { loginCode: trimmed };
  credential.value = otp.value = '';
  let auth: Credentials | undefined;
  await desk.run(async () => {
    auth = await desk.request<Credentials>(action, data);
  });
  if (auth) desk.enter(auth);
}
</script>

<template>
  <div class="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
    <!-- Left: Organization Login -->
    <UiCard variant="accented" padding="lg" class="space-y-5 lg:col-span-7">
      <div class="space-y-2">
        <UiBadge tone="warm" dot>{{ adminMode ? '机构管理员入口' : '合作机构工作台' }}</UiBadge>
        <h1 class="font-serif text-3xl font-bold text-ink">
          {{ adminMode ? '管理员双重验证' : '进入志愿者工作台' }}
        </h1>
        <p class="text-sm text-ink-muted">
          {{
            adminMode
              ? '使用机构代号、管理员密钥与动态验证码管理成员、预算与公益核实。'
              : '输入个人登录码（TV- 开头）或一次性邀请码（TI- 开头），系统会自动识别。'
          }}
        </p>
      </div>

      <form class="space-y-4" autocomplete="off" @submit.prevent="authenticate">
        <template v-if="adminMode">
          <UiField
            label="机构代号"
            for-id="admin-org"
            hint="请核对代号。首次验证成功会创建该机构。"
            required
          >
            <input
              id="admin-org"
              v-model.trim="orgId"
              name="orgId"
              required
              maxlength="32"
              pattern="[A-Za-z0-9_\-]{1,32}"
              placeholder="英文、数字、短横线或下划线"
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
            />
          </UiField>
          <UiField label="管理员密钥" for-id="admin-secret" required>
            <input
              id="admin-secret"
              v-model="credential"
              name="secret"
              type="password"
              autocomplete="off"
              required
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
            />
          </UiField>
          <UiField label="动态验证码" for-id="admin-otp" hint="验证器中的六位数字。" required>
            <input
              id="admin-otp"
              v-model.trim="otp"
              inputmode="numeric"
              name="otp"
              pattern="[0-9]{6}"
              maxlength="6"
              required
              autocomplete="one-time-code"
              placeholder="6 位数字"
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm tracking-widest text-ink"
            />
          </UiField>
        </template>

        <template v-else>
          <UiField label="个人登录码或一次性邀请码" for-id="volunteer-code" required>
            <input
              id="volunteer-code"
              v-model="credential"
              name="credential"
              type="password"
              autocomplete="off"
              required
              placeholder="TV- 或 TI- 开头"
              class="min-h-12 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
            />
          </UiField>
          <div v-if="isInviteCode" class="pt-0.5">
            <UiBadge tone="warm" dot>检测到一次性邀请码 · 即将加入小组</UiBadge>
          </div>
        </template>

        <UiButton type="submit" variant="primary" size="lg" block :loading="state.busy">
          {{
            state.busy
              ? '正在验证…'
              : adminMode
                ? '验证并进入'
                : isInviteCode
                  ? '接受邀请并加入小组'
                  : '进入工作台'
          }}
        </UiButton>
      </form>

      <div
        class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-ink-muted"
      >
        <span>共享设备请勿保存凭据。离开后需要重新登录。</span>
        <button
          type="button"
          class="font-semibold text-forest underline underline-offset-2 hover:text-forest-hover cursor-pointer"
          @click="toggleMode"
        >
          {{ adminMode ? '返回志愿者登录' : '机构管理员双重验证登录' }}
        </button>
      </div>
    </UiCard>

    <!-- Right: No-Account Quick Start -->
    <UiCard variant="subtle" padding="lg" class="space-y-5 lg:col-span-5">
      <div class="flex items-center gap-4">
        <img src="/telli.svg" width="76" height="76" alt="" class="shrink-0" />
        <div class="space-y-1">
          <h2 class="font-serif text-xl font-bold text-ink">免注册快速开课</h2>
          <p class="text-xs leading-relaxed text-ink-muted">
            还没有机构账号？直接开一节临时课堂，或提前下载离线教学包带课。
          </p>
        </div>
      </div>

      <div class="flex flex-col gap-2.5">
        <UiButton variant="primary" size="lg" block to="/course?mode=custom">
          <UiIcon name="book" :size="18" />
          <span>开启免注册临时课堂</span>
        </UiButton>
        <UiButton variant="secondary" size="lg" block href="/offline/">
          <UiIcon name="download" :size="18" />
          <span>准备离线教学包</span>
        </UiButton>
      </div>

      <div class="border-t border-border pt-4 text-center">
        <RouterLink
          to="/demo"
          class="inline-flex items-center gap-1.5 text-sm font-semibold text-forest no-underline hover:underline"
        >
          <span>先体验三分钟示范课</span>
          <UiIcon name="arrow-right" :size="15" />
        </RouterLink>
      </div>
    </UiCard>
  </div>
</template>
