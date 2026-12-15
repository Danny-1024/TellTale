<script setup lang="ts">
import StatusBanner from './StatusBanner.vue';

import { usePublicLanguage } from '../entry/public-language';
const { tr, link, toggle } = usePublicLanguage();
defineProps<{ title: string }>();
</script>

<template>
  <div class="course-app">
    <a class="skip-link" href="#page-main">{{ tr('跳到主要内容', 'Skip to content') }}</a>
    <header class="topbar">
      <RouterLink :to="link('/')" class="brand"
        ><img src="/telli.svg" width="46" height="46" alt="" /> TellTale
        <span>English</span></RouterLink
      >
      <nav class="top-links" :aria-label="tr('页面', 'Pages')">
        <RouterLink :to="link('/demo')">{{ tr('体验故事课', 'Try the demo') }}</RouterLink>
        <RouterLink to="/teach">{{ tr('志愿者工作台', 'Volunteer workspace (中文)') }}</RouterLink>
        <RouterLink :to="link('/guide')">{{ tr('使用指南', 'Guide') }}</RouterLink>
        <RouterLink to="/family">{{ tr('家庭档案', 'Families (中文)') }}</RouterLink>
        <RouterLink :to="link('/privacy')">{{ tr('隐私说明', 'Privacy') }}</RouterLink>
        <RouterLink :to="link('/about')">{{ tr('关于', 'About') }}</RouterLink>
        <RouterLink :to="toggle">{{ tr('English', '中文') }}</RouterLink>
      </nav>
    </header>
    <StatusBanner />
    <main id="page-main" class="content">
      <h1 data-title tabindex="-1">{{ title }}</h1>
      <slot />
    </main>
    <footer class="home-footer">
      <RouterLink :to="link('/')">{{ tr('返回首页', 'Home') }}</RouterLink>
      <RouterLink :to="link('/about')">{{ tr('关于与联系', 'About and contact') }}</RouterLink>
      <p>
        {{
          tr(
            '临时课堂结束后会清理。已获授权的家庭学习记录可由成人验证查看。',
            'Temporary lessons are cleared when closed. Verified adults can access saved family records with consent.',
          )
        }}
      </p>
    </footer>
  </div>
</template>
