<script setup lang="ts">
import SitePage from './SitePage.vue';
import { TELLTALE_VERSION } from '@telltale/contracts';
import { usePublicLanguage } from '../entry/public-language';
const { en, link } = usePublicLanguage();
</script>

<template>
  <SitePage v-if="en" title="About TellTale English"
    ><section class="paper-card">
      <p>
        TellTale English helps children turn experiences told in Chinese into short English stories
        to read, practise and share at home. Danny’s volunteer tutoring inspired this project. The
        first formal pilot is still in preparation.
      </p>
      <p>
        Version {{ TELLTALE_VERSION }} supports graded lessons, adult review, read-along practice,
        picture books and practice reports. The
        <RouterLink :to="link('/demo')">demo</RouterLink> uses prepared stories, images and
        recordings. OpenAI synthesised the sample lesson audio and instructions.
      </p>
      <p>
        Local illustrations and some example lessons combine artwork from
        <a href="https://github.com/googlefonts/noto-emoji/tree/main/svg" rel="noreferrer"
          >Google Noto Emoji</a
        >
        under the <a href="/licenses/LICENSE-APACHE-2.0" download>Apache 2.0 licence</a>. Artwork is
        resized, placed and composited into scenes. The server uses
        <a href="https://github.com/yisibl/resvg-js" rel="noreferrer">resvg-js</a> 2.6.2 (MPL 2.0).
        The Nunito Project Authors provide the Nunito font under the
        <a href="/licenses/OFL-Nunito" download="OFL-Nunito.txt">SIL Open Font Licence 1.1</a>.
      </p>
      <p>
        See the <RouterLink :to="link('/guide')">guide</RouterLink> for family and volunteer lessons
        and the <RouterLink :to="link('/privacy')">privacy notice</RouterLink> for information about
        records.
      </p>
    </section>
    <section class="paper-card">
      <h2>Contact the maintainer</h2>
      <p>
        Share a suggestion or describe an issue, your device and browser version on
        <a href="https://github.com/Danny-1024/TellTale/issues/new" rel="noreferrer"
          >GitHub Issues (sign-in required)</a
        >. Posts are public.
      </p>
      <p>
        Never post names, contact details, family information, stories, recordings, private
        screenshots, login codes or sharing credentials. Use the
        <RouterLink to="/family">family area (中文)</RouterLink> to manage family consent or delete
        records.
      </p>
    </section></SitePage
  >
  <SitePage v-else title="关于 TellTale English">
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
        家庭成员可分别登录，为不同孩子保存课程、词语练习和作品。免登录临时课堂只记录匿名小组结果。受邀志愿者在获授权后可按机构学习编号登记测评。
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
