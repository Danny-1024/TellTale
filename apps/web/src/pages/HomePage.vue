<script setup lang="ts">
import {
  AESOP_ART_CREDIT,
  AESOP_EDITION_URL,
  classicArtwork,
  CLASSIC_STORIES,
  CLASSIC_STORY_IDS,
} from '@telltale/contracts';
import StatusBanner from './StatusBanner.vue';
import { HOME_LINKS } from '../entry/routes';
const steps = [
  ['讲一件小事', '孩子说起生活里的发现，志愿者用中文记下来。'],
  ['读一本小书', '成人核对故事和插图，孩子一起听英文、点词卡。'],
  ['带回自己的故事', '做完练习，下载双语绘本，回家再读给家人听。'],
];
</script>

<template>
  <div class="welcome">
    <a class="skip-link" href="#page-main">跳到主要内容</a>
    <header>
      <div class="bound mast">
        <RouterLink to="/" class="signature" lang="en"
          ><img src="/telli.svg" width="54" height="54" alt="" /><span
            >TellTale<small>ENGLISH</small></span
          ></RouterLink
        >
        <nav aria-label="首页导航">
          <RouterLink :to="HOME_LINKS.workspace">志愿者工作台</RouterLink>
          <a href="#classic-stories">故事书架</a>
          <a href="#impact">项目进展</a>
          <RouterLink :to="HOME_LINKS.family" class="family">家庭档案</RouterLink>
        </nav>
      </div>
    </header>
    <StatusBanner />
    <main id="page-main" class="bound">
      <section class="opening" aria-labelledby="mission">
        <div>
          <p class="label"><span aria-hidden="true"></span>公益英语故事课堂</p>
          <h1 id="mission" data-title tabindex="-1">每个孩子，<br />都有自己的<em>故事</em>。</h1>
          <p class="english" lang="en">Every Child Has a Story to Tell.</p>
          <p class="intro">
            从一句中文、一段生活小事开始。志愿者和孩子一起，把它变成能听、能读、能带回家的双语绘本。
          </p>
          <div class="actions">
            <RouterLink :to="HOME_LINKS.demo" class="try">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20" />
              </svg>
              体验一节故事课</RouterLink
            >
            <RouterLink :to="HOME_LINKS.teach"
              >志愿者开始上课 <span aria-hidden="true">↗</span></RouterLink
            >
          </div>
          <a class="origin-link" href="#origin">了解我们的故事 <span aria-hidden="true">↓</span></a>
        </div>
        <div class="scene">
          <img src="/valley.svg" alt="" fetchpriority="high" width="660" height="540" />
          <img
            src="/telli.svg"
            alt="背着书包和相机的小鸟 Telli 站在翻开的绘本上"
            width="320"
            height="320"
          />
        </div>
      </section>
      <ol class="steps" aria-label="课堂流程">
        <li v-for="([title, detail], index) in steps" :key="title">
          <span aria-hidden="true">0{{ index + 1 }}</span>
          <div>
            <h2>{{ title }}</h2>
            <p>{{ detail }}</p>
          </div>
        </li>
      </ol>
      <section id="origin" tabindex="-1" class="story">
        <div>
          <p class="label">项目缘起</p>
          <h2>一堂课，从孩子的话开始</h2>
          <p>
            TellTale 的起点是 Danny
            长期参与的公益家教。孩子们每天都有想说的事。我们想让这些事成为英语课的第一句话。
          </p>
          <p>
            一名志愿者、一台设备，陪 3–5 名 7–12
            岁的孩子轮流讲、一起读。孩子不必先会英语，熟悉的生活就是素材。
          </p>
        </div>
        <figure>
          <figcaption>改编示例 · 公园的早晨</figcaption>
          <blockquote>
            “小明和妈妈去公园。”<br /><span lang="en">Ming and Mom go to the park.</span>
          </blockquote>
          <RouterLink :to="HOME_LINKS.demo">打开示范绘本 →</RouterLink>
        </figure>
      </section>
      <section id="classic-stories" class="classic-stories" aria-labelledby="classic-stories-title">
        <h2 id="classic-stories-title">经典故事书架</h2>
        <p class="soft">示例绘本 · 选择一本进入临时课堂，由成人设置口令后开始听读。</p>
        <ul class="classic-story-grid">
          <li v-for="id in CLASSIC_STORY_IDS" :key="id">
            <RouterLink class="classic-story-card" :to="{ path: '/course', query: { sample: id } }">
              <img
                :src="classicArtwork(id)"
                :alt="`《${CLASSIC_STORIES[id].title}》示例故事插图`"
                loading="lazy"
              />
              <strong>{{ CLASSIC_STORIES[id].title }}</strong>
              <span lang="en">{{ CLASSIC_STORIES[id].titleEn }}</span>
            </RouterLink>
          </li>
        </ul>
        <p class="soft small">
          选自《伊索寓言》，课堂版为双语改编。插图 {{ AESOP_ART_CREDIT }}。
          <a :href="AESOP_EDITION_URL">查看馆藏原版</a>
        </p>
      </section>

      <section id="impact" class="story" tabindex="-1">
        <div>
          <p class="label">项目进展</p>
          <h2>正在准备首次试点</h2>
          <p>
            目前还没有正式试点数据或获准公开的儿童作品。这里展示的都是示范内容。体验课和家庭学习不计入公益成果。
          </p>
        </div>
        <div>
          <h2>一起试讲一节课</h2>
          <p>
            志愿者可以先读使用指南，再用虚构故事试讲。欢迎反馈教学建议，请勿在公开反馈中填写孩子的资料。
          </p>
          <RouterLink to="/guide">阅读指南</RouterLink>
          <RouterLink to="/about">联系项目维护者 →</RouterLink>
        </div>
      </section>
    </main>
    <footer>
      <div class="bound">
        <span lang="en">TellTale English</span><RouterLink to="/privacy">隐私说明</RouterLink
        ><RouterLink to="/about">关于与联系</RouterLink>
      </div>
    </footer>
  </div>
</template>

<style scoped src="./welcome.css"></style>
