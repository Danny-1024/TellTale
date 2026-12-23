<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import StatusBanner from '../pages/StatusBanner.vue';
import { usePublicLanguage } from '../entry/public-language';
import { UiDrawer, UiIcon } from '../ui';

const props = withDefaults(
  defineProps<{
    title?: string | undefined;
    subtitle?: string | undefined;
    narrow?: boolean;
    showPageHeader?: boolean;
    hideFooter?: boolean;
  }>(),
  {
    title: undefined,
    subtitle: undefined,
    narrow: false,
    showPageHeader: false,
    hideFooter: false,
  },
);

const route = useRoute();
const { en, tr, link, toggle } = usePublicLanguage();
const menuOpen = ref(false);

const navItems = computed(() => [
  {
    id: 'course',
    label: tr('开始上课', 'Start Class'),
    to: '/course',
    active: route.path === '/course',
  },
  {
    id: 'impact',
    label: tr('公益数据', 'Impact'),
    to: '/impact',
    active: route.path === '/impact',
  },
  {
    id: 'guide',
    label: tr('使用指南', 'Guide'),
    to: link('/guide'),
    active: route.path === '/guide',
  },
  {
    id: 'about',
    label: tr('关于项目', 'About'),
    to: link('/about'),
    active: ['/about', '/privacy'].includes(route.path),
  },
]);
</script>

<template>
  <div class="tt-root flex min-h-dvh flex-col bg-paper text-ink">
    <a class="tt-skip-link" href="#page-main">{{ tr('跳到主要内容', 'Skip to content') }}</a>

    <header class="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div
        class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <RouterLink
          :to="link('/')"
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

        <nav
          class="hidden items-center gap-1 md:flex"
          :aria-label="tr('主导航', 'Main navigation')"
        >
          <RouterLink
            v-for="item in navItems"
            :key="item.id"
            :to="item.to"
            :aria-current="item.active ? 'page' : undefined"
            :class="[
              'inline-flex min-h-10 items-center rounded-lg px-3.5 py-2 text-sm font-semibold no-underline transition-colors',
              item.active
                ? 'bg-mint text-forest'
                : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
            ]"
          >
            {{ item.label }}
          </RouterLink>
          <span class="mx-2 h-5 w-px bg-border" aria-hidden="true" />
          <RouterLink
            :to="toggle"
            class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-forest no-underline transition-colors hover:bg-mint"
          >
            <UiIcon name="globe" :size="16" />
            <span>{{ en ? '中文' : 'English' }}</span>
          </RouterLink>
        </nav>

        <div class="flex items-center gap-2 md:hidden">
          <RouterLink
            :to="toggle"
            class="inline-flex min-h-10 items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-forest no-underline hover:bg-mint"
          >
            <UiIcon name="globe" :size="15" />
            <span>{{ en ? '中文' : 'EN' }}</span>
          </RouterLink>
          <button
            type="button"
            :aria-label="tr('打开菜单', 'Open menu')"
            class="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-subtle cursor-pointer"
            @click="menuOpen = true"
          >
            <UiIcon name="menu" :size="20" />
          </button>
        </div>
      </div>
    </header>

    <UiDrawer
      :open="menuOpen"
      :title="tr('菜单', 'Menu')"
      :subtitle="tr('TellTale English 公益英语课堂', 'Community English lessons')"
      width-class="w-full max-w-xs"
      @close="menuOpen = false"
    >
      <nav class="flex flex-col gap-1.5" :aria-label="tr('移动端导航', 'Mobile navigation')">
        <RouterLink
          v-for="item in navItems"
          :key="item.id"
          :to="item.to"
          :aria-current="item.active ? 'page' : undefined"
          :class="[
            'flex min-h-12 items-center rounded-xl px-4 text-base font-semibold no-underline transition-colors',
            item.active ? 'bg-mint text-forest' : 'text-ink hover:bg-surface-subtle',
          ]"
          @click="menuOpen = false"
        >
          {{ item.label }}
        </RouterLink>
        <div class="my-2 h-px bg-border" />
        <a
          href="/offline/"
          class="flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-ink-muted no-underline hover:bg-surface-subtle hover:text-ink"
        >
          {{ tr('离线教学包（24 套）', 'Offline lessons') }}
        </a>
        <RouterLink
          :to="link('/privacy')"
          class="flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-ink-muted no-underline hover:bg-surface-subtle hover:text-ink"
          @click="menuOpen = false"
        >
          {{ tr('隐私与儿童保护', 'Privacy & safety') }}
        </RouterLink>
      </nav>
    </UiDrawer>

    <main
      id="page-main"
      tabindex="-1"
      class="mx-auto w-full flex-1 px-4 py-8 sm:px-6 sm:py-10"
      :class="props.narrow ? 'max-w-3xl' : 'max-w-6xl'"
    >
      <StatusBanner />

      <div
        v-if="props.showPageHeader && props.title"
        class="mb-8 space-y-2 border-b border-border pb-6"
      >
        <h1 class="font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {{ props.title }}
        </h1>
        <p v-if="props.subtitle" class="max-w-2xl text-base text-ink-muted">
          {{ props.subtitle }}
        </p>
      </div>

      <slot />
    </main>

    <footer v-if="!props.hideFooter" class="mt-auto border-t border-border bg-surface-subtle/60">
      <div
        class="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <div class="space-y-1">
          <p class="font-serif text-base font-bold text-ink" lang="en">TellTale English</p>
          <p class="text-sm text-ink-muted">
            {{
              tr(
                '说来听听英语 · 零登录、零广告、不采集孩子个人信息的公益英语故事课堂。',
                'A zero-login, ad-free community English storytelling classroom.',
              )
            }}
          </p>
        </div>

        <nav
          class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-ink-muted"
          :aria-label="tr('页脚导航', 'Footer navigation')"
        >
          <RouterLink to="/course" class="no-underline hover:text-forest">
            {{ tr('开始上课', 'Start Class') }}
          </RouterLink>
          <RouterLink to="/impact" class="no-underline hover:text-forest">
            {{ tr('公益数据', 'Impact') }}
          </RouterLink>
          <a href="/offline/" class="no-underline hover:text-forest">
            {{ tr('离线教学包', 'Offline kit') }}
          </a>
          <RouterLink :to="link('/guide')" class="no-underline hover:text-forest">
            {{ tr('使用指南', 'Guide') }}
          </RouterLink>
          <RouterLink :to="link('/privacy')" class="no-underline hover:text-forest">
            {{ tr('隐私说明', 'Privacy') }}
          </RouterLink>
          <RouterLink :to="link('/about')" class="no-underline hover:text-forest">
            {{ tr('关于我们', 'About') }}
          </RouterLink>
        </nav>
      </div>
    </footer>
  </div>
</template>
