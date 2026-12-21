<script setup lang="ts">
import { UiAlert, UiBadge, UiIcon, type IconName } from '../ui';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  icon: IconName;
  badge?: string | number | undefined;
}

const props = withDefaults(
  defineProps<{
    navItems: WorkspaceNavItem[];
    activeNav: string;
    orgLabel?: string;
    roleLabel?: string;
    locked?: boolean;
    busy?: boolean;
    error?: string;
    notice?: string;
    showSidebar?: boolean;
  }>(),
  {
    orgLabel: '',
    roleLabel: '',
    locked: false,
    busy: false,
    error: '',
    notice: '',
    showSidebar: true,
  },
);

const emit = defineEmits<{
  select: [id: string];
  signOut: [];
}>();
</script>

<template>
  <div v-if="props.locked" class="tt-root tt-child-stage min-h-dvh bg-paper text-ink">
    <slot />
  </div>

  <div v-else-if="!props.showSidebar" class="tt-root flex min-h-dvh flex-col bg-paper text-ink">
    <header class="border-b border-border bg-surface">
      <div
        class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <RouterLink
          to="/"
          class="inline-flex min-h-11 items-center gap-2.5 no-underline text-ink"
          lang="en"
        >
          <img src="/telli.svg" width="40" height="40" alt="" class="shrink-0" />
          <span class="flex flex-col leading-none">
            <span class="font-serif text-xl font-bold tracking-tight">TellTale</span>
            <span class="font-display text-[10px] font-extrabold tracking-[0.28em] text-ink-muted">
              ENGLISH
            </span>
          </span>
        </RouterLink>
        <div class="flex items-center gap-3 text-sm font-semibold">
          <RouterLink to="/guide" class="text-ink-muted no-underline hover:text-forest">
            使用指南
          </RouterLink>
          <RouterLink to="/" class="text-ink-muted no-underline hover:text-forest">
            返回首页
          </RouterLink>
        </div>
      </div>
    </header>
    <main class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>
      <UiAlert v-else-if="props.busy || props.notice" tone="info">
        {{ props.busy ? '正在处理，请稍候…' : props.notice }}
      </UiAlert>
      <slot />
    </main>
  </div>

  <div v-else class="tt-root flex min-h-dvh flex-col bg-paper text-ink lg:flex-row">
    <aside
      class="flex shrink-0 flex-col border-b border-border bg-surface lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:border-r lg:border-b-0"
    >
      <div
        class="flex items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:items-start lg:gap-3 lg:border-b lg:border-border lg:px-5 lg:py-4"
      >
        <RouterLink
          to="/"
          class="inline-flex min-h-10 items-center gap-2 no-underline text-ink"
          lang="en"
        >
          <img src="/telli.svg" width="36" height="36" alt="" class="shrink-0" />
          <span class="flex flex-col leading-none">
            <span class="font-serif text-lg font-bold tracking-tight">TellTale</span>
            <span class="font-display text-[9px] font-extrabold tracking-[0.28em] text-ink-muted">
              WORKSPACE
            </span>
          </span>
        </RouterLink>
        <div v-if="props.orgLabel || props.roleLabel" class="flex flex-wrap items-center gap-1.5">
          <UiBadge v-if="props.orgLabel" tone="mint" dot>{{ props.orgLabel }}</UiBadge>
          <UiBadge v-if="props.roleLabel" tone="neutral">{{ props.roleLabel }}</UiBadge>
        </div>
        <button
          type="button"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer lg:hidden"
          @click="emit('signOut')"
        >
          <UiIcon name="logout" :size="15" />
          <span>退出</span>
        </button>
      </div>

      <nav
        aria-label="工作台分区"
        class="flex gap-1 overflow-x-auto px-3 pb-2.5 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:p-3"
      >
        <button
          v-for="item in props.navItems"
          :key="item.id"
          type="button"
          :disabled="props.busy"
          :aria-current="props.activeNav === item.id ? 'page' : undefined"
          :class="[
            'inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 lg:w-full',
            props.activeNav === item.id
              ? 'bg-forest text-white'
              : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
          ]"
          @click="emit('select', item.id)"
        >
          <UiIcon :name="item.icon" :size="18" />
          <span class="flex-1 text-left">{{ item.label }}</span>
          <span
            v-if="item.badge !== undefined"
            :class="[
              'rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
              props.activeNav === item.id ? 'bg-white/20 text-white' : 'bg-mint text-forest',
            ]"
          >
            {{ item.badge }}
          </span>
        </button>
      </nav>

      <div class="hidden flex-col gap-1 border-t border-border p-3 lg:flex">
        <RouterLink
          to="/guide"
          class="flex min-h-10 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-ink-muted no-underline hover:bg-surface-subtle hover:text-ink"
        >
          <UiIcon name="help" :size="17" />
          <span>使用指南</span>
        </RouterLink>
        <button
          type="button"
          class="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
          @click="emit('signOut')"
        >
          <UiIcon name="logout" :size="17" />
          <span>退出工作台</span>
        </button>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <main
        class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      >
        <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>
        <UiAlert v-else-if="props.busy || props.notice" tone="info">
          {{ props.busy ? '正在处理，请稍候…' : props.notice }}
        </UiAlert>
        <slot />
      </main>
    </div>
  </div>
</template>
