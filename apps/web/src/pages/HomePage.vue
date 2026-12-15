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
import { computed } from 'vue';
import { usePublicLanguage } from '../entry/public-language';
const { en, tr, link, toggle } = usePublicLanguage();
const steps = computed(() =>
  en.value
    ? [
        ['Tell a story', 'A child shares a memory. A volunteer writes it down in Chinese.'],
        [
          'Read together',
          'An adult checks the story and artwork. The group listens and explores five words.',
        ],
        ['Take it home', 'Play a word game, then download a bilingual book to read with family.'],
      ]
    : [
        ['讲一件小事', '孩子说起生活里的发现，志愿者用中文记下来。'],
        ['读一本小书', '成人核对故事和插图，孩子一起听英文、点词卡。'],
        ['带回自己的故事', '做完练习，下载双语绘本，回家再读给家人听。'],
      ],
);
</script>
<template>
  <div class="welcome">
    <a class="skip-link" href="#page-main">{{ tr('跳到主要内容', 'Skip to content') }}</a>
    <header>
      <div class="bound mast">
        <RouterLink :to="link('/')" class="signature" lang="en"
          ><img src="/telli.svg" width="54" height="54" alt="" /><span
            >TellTale<small>ENGLISH</small></span
          ></RouterLink
        >
        <nav :aria-label="tr('首页导航', 'Main navigation')">
          <RouterLink :to="HOME_LINKS.workspace">{{
            tr('志愿者工作台', 'Workspace (中文)')
          }}</RouterLink>
          <a href="#classic-stories">{{ tr('故事书架', 'Bookshelf') }}</a>
          <a href="#impact">{{ tr('项目进展', 'Our progress') }}</a>
          <RouterLink :to="HOME_LINKS.family" class="family">{{
            tr('家庭档案', 'Families (中文)')
          }}</RouterLink>
          <RouterLink :to="toggle" class="switch">{{ tr('English', '中文') }}</RouterLink>
        </nav>
      </div>
    </header>
    <StatusBanner />
    <main id="page-main" class="bound">
      <section class="opening" aria-labelledby="mission">
        <div>
          <p class="label">
            <span aria-hidden="true"></span
            >{{ tr('公益英语故事课堂', 'Community English lessons') }}
          </p>
          <h1 id="mission" data-title tabindex="-1">
            <template v-if="en">Every child has a <em>story</em> to tell.</template
            ><template v-else>每个孩子，<br />都有自己的<em>故事</em>。</template>
          </h1>
          <p class="english" :lang="en ? 'zh-CN' : 'en'">
            {{ tr('Every Child Has a Story to Tell.', '每个孩子，都有自己的故事。') }}
          </p>
          <p class="intro">
            {{
              tr(
                '从一句中文、一段生活小事开始。志愿者和孩子一起，把它变成能听、能读、能带回家的双语绘本。',
                'Start with a memory told in Chinese. A volunteer helps children turn it into a bilingual picture book they can listen to, read and take home.',
              )
            }}
          </p>
          <div class="actions">
            <RouterLink :to="link(HOME_LINKS.demo)" class="try">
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
              {{ tr('体验一节故事课', 'Try a story lesson') }}</RouterLink
            >
            <RouterLink :to="HOME_LINKS.teach"
              >{{ tr('志愿者开始上课', 'Start a class (中文)') }}
              <span aria-hidden="true">↗</span></RouterLink
            >
          </div>
          <a class="origin-link" href="#origin"
            >{{ tr('了解我们的故事', 'Why TellTale?') }} <span aria-hidden="true">↓</span></a
          >
        </div>
        <div class="scene">
          <img src="/valley.svg" alt="" fetchpriority="high" width="660" height="540" />
          <img
            src="/telli.svg"
            :alt="
              tr(
                '背着书包和相机的小鸟 Telli 站在翻开的绘本上',
                'Telli with a backpack and camera, standing on a book',
              )
            "
            width="320"
            height="320"
          />
        </div>
      </section>
      <ol class="steps" :aria-label="tr('课堂流程', 'A lesson in three steps')">
        <li v-for="([title, detail], i) in steps" :key="title">
          <span aria-hidden="true">0{{ i + 1 }}</span>
          <div>
            <h2>{{ title }}</h2>
            <p>{{ detail }}</p>
          </div>
        </li>
      </ol>
      <section id="origin" tabindex="-1" class="story">
        <div>
          <p class="label">{{ tr('项目缘起', 'How we started') }}</p>
          <h2>{{ tr('一堂课，从孩子的话开始', 'A lesson in a child’s own words') }}</h2>
          <p>
            {{
              tr(
                'TellTale 的起点是 Danny 的公益家教经历。孩子们每天都有想说的事。我们想让这些事成为英语课的第一句话。',
                'Danny’s volunteer tutoring inspired TellTale. Children have something to say every day. Could those moments become the opening lines of an English lesson?',
              )
            }}
          </p>
          <p>
            {{
              tr(
                '一名志愿者、一台设备，陪 3–5 名 7–12 岁的流动儿童轮流讲、一起读。孩子不必先会英语，熟悉的生活就是素材。',
                'Designed for children from migrant families, ages 7–12. One volunteer and three to five children share one device. Everyone can start in a familiar language.',
              )
            }}
          </p>
        </div>
        <figure>
          <figcaption>
            {{ tr('改编示例 · 公园的早晨', 'Sample · A morning in the park') }}
          </figcaption>
          <blockquote>
            <span lang="zh-CN">“小明和妈妈去公园。”</span><br /><span lang="en"
              >Ming and Mom go to the park.</span
            >
          </blockquote>
          <RouterLink :to="link(HOME_LINKS.demo)"
            >{{ tr('打开示范绘本', 'Open the sample book') }} →</RouterLink
          >
        </figure>
      </section>
      <section id="story-lens" class="story lens">
        <img
          src="/branch.svg"
          width="520"
          height="320"
          loading="lazy"
          :alt="tr('小鸟停在树枝上，示范插画', 'A bird on a branch, sample illustration')"
        />
        <div>
          <p class="label">Story Lens · {{ tr('示范插画', 'Sample illustration') }}</p>
          <h2>{{ tr('如果这只鸟会说话……', 'What would the bird say?') }}</h2>
          <p>
            {{
              tr(
                '不想讲自己的经历，也可以看图编故事。先看它停在哪里，再猜它准备去哪儿。',
                'Children can invent a story instead of sharing a personal memory. Where is the bird perched? Where might it fly next?',
              )
            }}
          </p>
          <a href="/offline/">{{ tr('准备离线教学包', 'Get the offline kit (中文)') }} ↗</a>
        </div>
      </section>
      <section id="classic-stories" class="classic-stories" aria-labelledby="classic-stories-title">
        <h2 id="classic-stories-title">{{ tr('经典故事书架', 'Classic stories') }}</h2>
        <p class="soft">
          {{
            tr(
              '示例绘本 · 选择一本进入临时课堂，由成人设置口令后开始听读。',
              'Pick a book to open a temporary lesson in Chinese. An adult sets the classroom code before reading.',
            )
          }}
        </p>
        <ul class="classic-story-grid">
          <li v-for="id in CLASSIC_STORY_IDS" :key="id">
            <RouterLink class="classic-story-card" :to="{ path: '/course', query: { sample: id } }">
              <img
                :src="classicArtwork(id)"
                :alt="en ? CLASSIC_STORIES[id].titleEn : CLASSIC_STORIES[id].title"
                loading="lazy"
              />
              <strong lang="zh-CN">{{ CLASSIC_STORIES[id].title }}</strong
              ><span lang="en">{{ CLASSIC_STORIES[id].titleEn }}</span></RouterLink
            >
          </li>
        </ul>
        <p class="soft small">
          {{
            tr(
              '选自《伊索寓言》，课堂版为双语改编。插图',
              'Bilingual adaptations of Aesop’s Fables. Illustrations by',
            )
          }}
          {{ AESOP_ART_CREDIT }} ·
          <a :href="AESOP_EDITION_URL">{{ tr('查看馆藏原版', 'See the original edition') }}</a>
        </p>
      </section>
      <section id="growth" class="story">
        <div>
          <p class="label">{{ tr('成长记录', 'Following progress') }}</p>
          <h2>{{ tr('下次见面，还记得哪些词？', 'Which words stay with us?') }}</h2>
          <p>
            {{
              tr(
                '孩子可以先讲、再读，最后用自己的话复述。获得授权后，志愿者会用同样的五个词记录课前、课后和下次活动的独立作答。',
                'Children can tell, read and retell a story. With consent, volunteers use the same five words before and after the lesson and at a later activity.',
              )
            }}
          </p>
        </div>
        <div>
          <p class="label">Danny</p>
          <h2>{{ tr('从家教到小组课堂', 'From tutoring to a shared classroom') }}</h2>
          <p>
            {{
              tr(
                'Danny 有公益家教经验，尚未用 TellTale 正式授课。接下来要和志愿者试讲，观察大家能否轮流讲述、听读和带走作品。',
                'Danny has volunteered as a tutor and has yet to teach a formal class using TellTale. Practice sessions will explore how children take turns, read together and keep their books.',
              )
            }}
          </p>
        </div>
      </section>
      <section id="impact" class="story" tabindex="-1">
        <div>
          <p class="label">{{ tr('项目进展', 'Our progress') }}</p>
          <h2>{{ tr('正在准备首次试点', 'Getting ready for our first pilot') }}</h2>
          <p>
            {{
              tr(
                '目前还没有正式试点数据或获准公开的儿童作品。这里展示的都是示范内容。体验课和家庭学习不计入公益成果。',
                'We have no pilot results or approved children’s work to publish yet. All books shown here are examples. Demos and family lessons are excluded from project results.',
              )
            }}
          </p>
        </div>
        <div>
          <h2>{{ tr('一起试讲一节课', 'Lead a practice lesson') }}</h2>
          <p>
            {{
              tr(
                '志愿者可以先读使用指南，再用虚构故事试讲。欢迎反馈教学建议，请勿在公开反馈中填写孩子的资料。',
                'Volunteers can start with a fictional story. We welcome ideas from educators and community partners. Never post personal information about children.',
              )
            }}
          </p>
          <RouterLink :to="link('/guide')">{{ tr('阅读指南', 'Read the guide') }}</RouterLink>
          <RouterLink :to="link('/about')">{{ tr('联系项目维护者', 'Get in touch') }} →</RouterLink>
        </div>
      </section>
    </main>
    <footer>
      <div class="bound">
        <span lang="en">TellTale English</span
        ><RouterLink :to="link('/privacy')">{{ tr('隐私说明', 'Privacy') }}</RouterLink
        ><RouterLink :to="link('/about')">{{ tr('关于与联系', 'About and contact') }}</RouterLink>
      </div>
    </footer>
  </div>
</template>
<style scoped src="./welcome.css"></style>
