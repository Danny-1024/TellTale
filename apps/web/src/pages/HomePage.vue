<script setup lang="ts">
import { computed } from 'vue';
import PublicShell from '../layouts/PublicShell.vue';
import { HOME_LINKS } from '../entry/routes';
import { usePublicLanguage } from '../entry/public-language';
import { UiBadge, UiButton, UiCard, UiIcon } from '../ui';

const { en, tr, link } = usePublicLanguage();

const steps = computed(() =>
  en.value
    ? [
        [
          '01',
          'Tell a story',
          'A child shares a memory in Chinese. A volunteer writes it down without personal details.',
        ],
        [
          '02',
          'Read together',
          'An adult checks the text and artwork. The group listens and explores five target words.',
        ],
        [
          '03',
          'Take it home',
          'Play cooperative word games, then download a bilingual book to read with family.',
        ],
      ]
    : [
        ['01', '讲一件小事', '孩子说起生活里的发现，志愿者去掉身份线索后用中文记下来。'],
        ['02', '读一本小书', '成人核对故事和插图，孩子一起听英文、点词卡。'],
        ['03', '带回自己的故事', '做完合作练习，下载双语绘本，回家再读给家人听。'],
      ],
);
</script>

<template>
  <PublicShell>
    <!-- ① Hero -->
    <section
      id="hero"
      aria-labelledby="mission"
      class="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 md:gap-12 md:py-16 lg:py-20"
    >
      <div class="space-y-6 md:col-span-6">
        <UiBadge tone="warm" dot>
          {{ tr('公益英语故事课堂', 'Community English lessons') }}
        </UiBadge>

        <div class="space-y-3">
          <h1
            id="mission"
            data-title
            tabindex="-1"
            class="font-serif text-4xl font-bold leading-[1.18] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]"
          >
            <template v-if="en">
              Every child has a
              <span
                class="bg-[linear-gradient(transparent_68%,#ffd9a8_68%,#ffd9a8_94%,transparent_94%)] px-1"
              >
                story
              </span>
              to tell.
            </template>
            <template v-else>
              每个孩子，<br />
              都有自己的<span
                class="bg-[linear-gradient(transparent_68%,#ffd9a8_68%,#ffd9a8_94%,transparent_94%)] px-1"
                >故事</span
              >。
            </template>
          </h1>
          <p class="font-serif text-lg italic text-forest sm:text-xl" :lang="en ? 'zh-CN' : 'en'">
            {{ tr('Every Child Has a Story to Tell.', '每个孩子，都有自己的故事。') }}
          </p>
        </div>

        <p class="max-w-lg text-base leading-relaxed text-ink-muted">
          {{
            tr(
              '从一句中文、一段生活小事开始。一名志愿者和一台设备，陪孩子把它变成能听、能读、能带回家的双语绘本。',
              'Start with a memory told in Chinese. One volunteer and one shared device help children turn it into a bilingual picture book they can listen to, read and take home.',
            )
          }}
        </p>

        <div class="flex flex-wrap items-center gap-3 pt-1">
          <UiButton variant="primary" size="lg" :to="link(HOME_LINKS.demo)">
            <UiIcon name="book" :size="20" />
            <span>{{ tr('体验一节故事课', 'Try a story lesson') }}</span>
          </UiButton>
          <UiButton variant="secondary" size="lg" :to="HOME_LINKS.workspace">
            <span>{{ tr('进入教学', 'Start teaching (中文)') }}</span>
            <UiIcon name="arrow-right" :size="18" />
          </UiButton>
        </div>

        <a
          href="#origin"
          class="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-forest no-underline hover:underline underline-offset-4"
        >
          <span>{{ tr('了解项目缘起与进展', 'Why TellTale & progress') }}</span>
          <UiIcon name="chevron-down" :size="16" />
        </a>
      </div>

      <div class="relative mx-auto w-full max-w-lg md:col-span-6">
        <img
          src="/valley.svg"
          alt=""
          fetchpriority="high"
          width="660"
          height="540"
          class="h-auto w-full select-none"
        />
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
          class="pointer-events-none absolute top-[18%] left-[28%] h-auto w-[46%] -rotate-3 select-none"
        />
      </div>
    </section>

    <!-- ② Three-Step Strip -->
    <section
      class="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 md:pb-16"
      :aria-label="tr('课堂流程', 'A lesson in three steps')"
    >
      <UiCard variant="subtle" padding="lg" class="border-border bg-mint/65">
        <ol class="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          <li v-for="[num, title, detail] in steps" :key="num" class="flex items-start gap-4">
            <span
              class="shrink-0 font-serif text-2xl font-bold italic leading-none text-terracotta-deep"
              aria-hidden="true"
            >
              {{ num }}
            </span>
            <div class="space-y-1.5">
              <h2 class="text-base font-bold text-ink">{{ title }}</h2>
              <p class="text-sm leading-relaxed text-ink-muted">{{ detail }}</p>
            </div>
          </li>
        </ol>
      </UiCard>
    </section>

    <!-- ③ Story & Story Lens Preview -->
    <section
      id="story-lens"
      class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 pb-12 sm:px-6 md:grid-cols-2 md:pb-16"
    >
      <UiCard variant="default" padding="lg" class="flex flex-col justify-between gap-6">
        <div class="space-y-4">
          <UiBadge tone="mint">
            {{ tr('改编示例 · 公园的早晨', 'Sample · A morning in the park') }}
          </UiBadge>
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ tr('把生活小事变成双语绘本', 'Turn everyday moments into books') }}
          </h2>
          <blockquote
            class="rounded-2xl border-l-4 border-terracotta bg-terracotta-soft px-5 py-4 text-ink"
          >
            <p class="font-serif text-lg font-bold" lang="zh-CN">“小明和妈妈去公园。”</p>
            <p class="mt-1 font-display text-base font-bold text-forest" lang="en">
              Ming and Mom go to the park.
            </p>
          </blockquote>
          <p class="text-sm leading-relaxed text-ink-muted">
            {{
              tr(
                '不用先背单词表。从熟悉的画面和动作开始，每节课学习五个目标词并完成三道合作练习。',
                'No rote word lists first. Start from familiar scenes and actions, explore five target words, and play three cooperative games.',
              )
            }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <UiButton variant="primary" :to="link(HOME_LINKS.demo)">
            <UiIcon name="play" :size="16" />
            <span>{{ tr('打开互动示范', 'Open interactive demo') }}</span>
          </UiButton>
          <UiButton
            variant="ghost"
            :to="{
              path: '/demo',
              query: en ? { lang: 'en', tab: 'classics' } : { tab: 'classics' },
            }"
          >
            <span>{{ tr('浏览经典故事书架', 'Browse classic stories') }}</span>
            <UiIcon name="arrow-right" :size="16" />
          </UiButton>
        </div>
      </UiCard>

      <UiCard variant="default" padding="lg" class="flex flex-col justify-between gap-6">
        <div class="space-y-4">
          <UiBadge tone="neutral">Story Lens · {{ tr('看图讲故事', 'Picture stories') }}</UiBadge>
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ tr('如果这只鸟会说话……', 'What would the bird say?') }}
          </h2>
          <div class="overflow-hidden rounded-2xl border border-border bg-mint/45 p-3">
            <img
              src="/branch.svg"
              width="520"
              height="320"
              loading="lazy"
              :alt="tr('小鸟停在树枝上，示范插画', 'A bird on a branch, sample illustration')"
              class="mx-auto h-40 w-full object-contain"
            />
          </div>
          <p class="text-sm leading-relaxed text-ink-muted">
            {{
              tr(
                '不想讲自己的经历，也可以看图编故事。先看它停在哪里，再猜它准备去哪儿。断网时也能用离线教学包继续带课。',
                'Children can invent a story instead of sharing a personal memory. Where is the bird perched? Where might it fly next? Offline kits keep lessons running without internet.',
              )
            }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <UiButton variant="secondary" href="/offline/">
            <UiIcon name="download" :size="16" />
            <span>{{ tr('准备离线教学包', 'Get the offline kit (中文)') }}</span>
          </UiButton>
        </div>
      </UiCard>
    </section>

    <!-- ④ Origin & Transparent Pilot Progress -->
    <section
      class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 pb-16 sm:px-6 md:grid-cols-2 md:pb-20"
    >
      <UiCard id="origin" tabindex="-1" variant="subtle" padding="lg" class="space-y-3">
        <p class="text-xs font-bold tracking-widest text-forest uppercase">
          {{ tr('项目缘起', 'How we started') }}
        </p>
        <h2 class="font-serif text-2xl font-bold text-ink">
          {{ tr('从家教到小组故事课堂', 'From tutoring to a shared classroom') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              'TellTale 的起点是 Danny 的公益家教经历。孩子们每天都有想说的事，我们希望熟悉的生活成为英语课的第一句话。',
              'Danny’s volunteer tutoring inspired TellTale. Children have something to say every day—we turn those moments into the opening lines of an English lesson.',
            )
          }}
        </p>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '专为 7–12 岁流动儿童设计：1 名志愿者、1 台设备，带 3–5 名孩子轮流主讲。获得授权后，用同样的五个词跟踪课前、课后与延迟复测的变化。',
              'Designed for children from migrant families, ages 7–12. One volunteer and three to five children share one device. With consent, five target words track progress before, after, and at a later session.',
            )
          }}
        </p>
      </UiCard>

      <UiCard
        id="impact"
        tabindex="-1"
        variant="accented"
        padding="lg"
        class="flex flex-col justify-between gap-5"
      >
        <div class="space-y-3">
          <p class="text-xs font-bold tracking-widest text-terracotta-deep uppercase">
            {{ tr('项目进展', 'Our progress') }}
          </p>
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ tr('正在准备首次试点', 'Getting ready for our first pilot') }}
          </h2>
          <p class="text-sm leading-relaxed text-ink-muted">
            {{
              tr(
                '目前还没有正式试点数据或获准公开的儿童作品。站内展示均为示范内容；体验课与家庭学习不计入公益成果。欢迎老师与志愿者用虚构故事试讲并提出改进建议。',
                'We have no pilot results or approved children’s work to publish yet. All books shown here are examples. Demos and family lessons are excluded from project results.',
              )
            }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <UiButton variant="secondary" :to="link('/guide')">
            <span>{{ tr('阅读使用指南', 'Read the guide') }}</span>
          </UiButton>
          <UiButton variant="ghost" :to="link('/about')">
            <span>{{ tr('联系项目维护者', 'Get in touch') }}</span>
            <UiIcon name="arrow-right" :size="16" />
          </UiButton>
        </div>
      </UiCard>
    </section>
  </PublicShell>
</template>
