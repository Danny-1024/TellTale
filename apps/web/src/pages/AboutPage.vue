<script setup lang="ts">
import SitePage from './SitePage.vue';
import { TELLTALE_VERSION } from '@telltale/contracts';
</script>

<template>
  <SitePage title="关于 TellTale English">
    <section class="paper-card">
      <p>TellTale English 把一段中文经历变成可以阅读、练习和带回的英语小故事。</p>
      <p>
        版本 {{ TELLTALE_VERSION }}。支持创建分级英语课堂、成人审核、听读练习、下载绘本与练习报告。
      </p>
      <p>
        自编故事的本地配图由选定的 Google Noto Emoji
        插画组合而成，经过缩放、排版和背景合成，由成人核对后使用。
      </p>
      <p>
        <a href="https://github.com/googlefonts/noto-emoji/tree/main/svg" rel="noreferrer"
          >Google Noto Emoji</a
        >
        · <a href="/licenses/LICENSE-APACHE-2.0" download>Apache 2.0 许可</a>。服务端使用
        <a href="https://github.com/yisibl/resvg-js" rel="noreferrer">resvg-js</a> 2.6.2（MPL
        2.0）绘制。
      </p>
    </section>
  </SitePage>
</template>
