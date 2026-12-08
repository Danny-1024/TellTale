<script setup lang="ts">
import StatusBanner from './StatusBanner.vue';

defineProps<{ title: string }>();
</script>

<template>
  <div class="course-app">
    <a class="skip-link" href="#page-main">跳到主要内容</a>
    <header class="topbar">
      <RouterLink to="/" class="brand"
        ><img src="/telli.svg" width="46" height="46" alt="" /> TellTale
        <span>English</span></RouterLink
      >
      <nav class="top-links" aria-label="页面">
        <RouterLink to="/demo">体验故事课</RouterLink>
        <RouterLink to="/teach">志愿者工作台</RouterLink>
        <RouterLink to="/guide">使用指南</RouterLink>
        <RouterLink to="/family">家庭档案</RouterLink>
        <RouterLink to="/privacy">隐私说明</RouterLink>
        <RouterLink to="/about">关于</RouterLink>
      </nav>
    </header>
    <StatusBanner />
    <main id="page-main" class="content">
      <h1 data-title tabindex="-1">{{ title }}</h1>
      <slot />
    </main>
    <footer class="home-footer">
      <RouterLink to="/">返回首页</RouterLink>
      <RouterLink to="/about">关于与联系</RouterLink>
      <p>临时课堂结束后会清理。已获授权的家庭学习记录可由成人验证查看。</p>
    </footer>
  </div>
</template>
