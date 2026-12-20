<script setup lang="ts">
import SitePage from './SitePage.vue';
import { TELLTALE_VERSION } from '@telltale/contracts';
</script>

<template>
  <SitePage title="关于 TellTale English">
    <section class="paper-card">
      <p>TellTale English 把一段中文经历变成可以阅读、练习和带回的英语小故事。</p>
      <p>示例课的英语句子、单词和帮助中的中文步骤由 OpenAI 合成，播放时无需现场生成。</p>
      <p>
        版本 {{ TELLTALE_VERSION }}。支持创建分级英语课堂、成人审核、听读练习、下载绘本与练习报告。
      </p>
      <p>
        自编故事的本地配图和部分示例课插图由选定的 Google Noto Emoji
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
      <p>
        英语学习页和浏览器下载的作品使用 Nunito 字体，由 The Nunito Project Authors 提供。
        <a href="/licenses/OFL-Nunito" download="OFL-Nunito.txt">下载 SIL 开放字体许可 1.1</a>。
      </p>
      <p>
        家庭成员可分别登录，为不同孩子保存课程、词语练习和作品。机构课堂只收集当课的匿名小组结果。
      </p>
      <p>
        <RouterLink to="/course?sample=park-morning">和孩子选一个故事</RouterLink
        >，或先阅读<RouterLink to="/guide">使用指南与常见问题</RouterLink>。
      </p>
    </section>
    <section class="paper-card">
      <h2>联系项目维护者</h2>
      <p>
        请通过
        <a href="https://github.com/Danny-1024/TellTale/issues/new" rel="noreferrer"
          >GitHub 公开问题反馈（需要登录）</a
        >
        说明遇到的问题、设备和浏览器版本。提交的内容对所有人可见。
      </p>
      <p>
        请勿提交姓名、联系方式、家庭资料、故事、录音、私人截图、登录码或分享凭证。管理授权和删除数据请使用<RouterLink
          to="/family"
          >家庭档案</RouterLink
        >。
      </p>
    </section>
  </SitePage>
</template>
