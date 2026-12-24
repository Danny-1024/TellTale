<script setup lang="ts">
import { CLASSIC_STORIES, CLASSIC_STORY_IDS, classicArtwork } from '@telltale/contracts';
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiBadge, UiButton, UiCard, UiIcon } from '../ui';

const { tr, link } = usePublicLanguage();

const flowSteps = [
  { num: '1', zh: '选年级、人数和课时', en: 'Pick a grade, group and time' },
  { num: '2', zh: '讲故事，轮流出主意', en: 'Tell a story together' },
  { num: '3', zh: '生成双语绘本和五个词', en: 'Make a bilingual book' },
  { num: '4', zh: '听一遍、一起读、演一演', en: 'Listen, read, act' },
  { num: '5', zh: '合作完成 3 题测验', en: 'Solve three questions' },
  { num: '6', zh: '选封面，存绘本图', en: 'Save your book' },
  { num: '7', zh: '课后 1 分钟记录', en: 'Log in one minute' },
];
</script>

<template>
  <PublicShell>
    <div class="space-y-16 sm:space-y-20">
      <!-- 1. Hero -->
      <section class="grid grid-cols-1 items-center gap-10 pt-2 lg:grid-cols-12">
        <div class="space-y-6 lg:col-span-7">
          <UiBadge tone="warm" dot>
            {{ tr('公益英语 · 零登录 · 打开即上课', 'Community English · Zero Login') }}
          </UiBadge>
          <h1
            class="font-serif text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl"
          >
            {{ tr('把孩子的故事，', 'Turn children’s stories') }}
            <br />
            <span class="text-forest">{{
              tr('变成一节 20–30 分钟的英语绘本课', 'into a 20–30 minute English lesson')
            }}</span>
          </h1>
          <p class="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            {{
              tr(
                '说来听听英语（TellTale English）是面向 1 名志愿者与 3–5 名 7–12 岁孩子的轻量公益工具。无需注册账号、邀请码或锁屏口令——共用一台平板或手机就能完成听读、小游戏与小绘本。',
                'TellTale English helps 1 volunteer guide 3–5 kids (ages 7–12) on one shared tablet or phone. No accounts, invite codes, or lock PINs required.',
              )
            }}
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-1">
            <RouterLink to="/course" class="no-underline">
              <UiButton variant="primary" size="lg">
                <span>{{ tr('立刻开始上课', 'Start a lesson') }}</span>
                <UiIcon name="arrow-right" :size="18" />
              </UiButton>
            </RouterLink>
            <RouterLink to="/course?tab=plan" class="no-underline">
              <UiButton variant="secondary" size="lg">
                <UiIcon name="book" :size="18" />
                <span>{{ tr('志愿者备课', 'Plan a lesson') }}</span>
              </UiButton>
            </RouterLink>
            <RouterLink to="/course?demo=1" class="no-underline">
              <UiButton variant="ghost" size="lg">
                <UiIcon name="book" :size="18" />
                <span>{{ tr('示范故事', 'Sample stories') }}</span>
              </UiButton>
            </RouterLink>
          </div>
          <p class="text-xs text-ink-muted">
            {{
              tr(
                '不采集孩子姓名与联系方式 · 不做语音打分与排名 · 无网可用 24 套离线教学包',
                'No children’s personal data · No ranking or speech scoring · 24 offline packs available',
              )
            }}
          </p>
        </div>

        <div class="flex justify-center lg:col-span-5">
          <UiCard variant="elevated" padding="md" class="w-full max-w-sm space-y-4">
            <img
              src="/stories/hare-tortoise.jpg"
              :alt="tr('龟兔赛跑绘本示例插图', 'Illustration from The Hare and the Tortoise')"
              class="aspect-square w-full rounded-2xl border border-border object-cover"
            />
            <div class="space-y-1 text-center">
              <p lang="en" class="font-display text-lg font-extrabold text-forest">
                They start a race together.
              </p>
              <p class="text-sm text-ink-muted">它们一起开始赛跑。</p>
            </div>
            <RouterLink to="/course?sample=hare-tortoise" class="block no-underline">
              <UiButton variant="warm" size="sm" block>
                <UiIcon name="play" :size="15" />
                <span>{{ tr('直接体验这篇示范故事', 'Try this sample story') }}</span>
              </UiButton>
            </RouterLink>
          </UiCard>
        </div>
      </section>

      <!-- 2. How one group class works -->
      <section id="flow" class="space-y-6">
        <div class="space-y-1.5">
          <h2 class="font-serif text-2xl font-bold text-ink sm:text-3xl">
            {{ tr('七步上好一节故事课', 'From planning to picture book') }}
          </h2>
          <p class="text-sm text-ink-muted sm:text-base">
            {{
              tr(
                '去掉复杂后台与冗长审核，把时间还给孩子开口讲故事。',
                'No complex dashboards—just storytelling, reading aloud, play, and a keepsake book.',
              )
            }}
          </p>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-7">
          <UiCard v-for="step in flowSteps" :key="step.num" padding="md" class="space-y-2.5">
            <span
              class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-forest font-display text-base font-extrabold text-white"
            >
              {{ step.num }}
            </span>
            <p class="text-sm font-bold leading-relaxed text-ink">
              {{ tr(step.zh, step.en) }}
            </p>
          </UiCard>
        </div>
      </section>

      <!-- 3. Classic stories quick launch -->
      <section id="classic-stories" class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div class="space-y-1.5">
            <h2 class="font-serif text-2xl font-bold text-ink sm:text-3xl">
              {{ tr('4 篇经典伊索示范故事', '4 classic Aesop sample stories') }}
            </h2>
            <p class="text-sm text-ink-muted sm:text-base">
              {{
                tr(
                  '内置标准朗读与公共领域插图，点开就能直接带读，无需等待生成。',
                  'Pre-recorded narration and public-domain art—open and read instantly.',
                )
              }}
            </p>
          </div>
          <RouterLink
            to="/course?demo=1"
            class="text-sm font-semibold text-forest no-underline hover:underline"
          >
            {{ tr('查看全部 11 篇示范 →', 'See all 11 samples →') }}
          </RouterLink>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RouterLink
            v-for="id in CLASSIC_STORY_IDS"
            :key="id"
            :to="`/course?sample=${id}`"
            class="group block no-underline"
          >
            <UiCard
              padding="sm"
              class="h-full space-y-3 transition-all group-hover:border-forest group-hover:shadow-md"
            >
              <img
                :src="classicArtwork(id)"
                :alt="CLASSIC_STORIES[id].title"
                class="aspect-square w-full rounded-xl border border-border object-cover"
              />
              <div class="px-1 pb-1">
                <h3 class="font-serif text-lg font-bold text-ink">
                  {{ CLASSIC_STORIES[id].title }}
                </h3>
                <p lang="en" class="text-xs font-semibold text-forest">
                  {{ CLASSIC_STORIES[id].titleEn }}
                </p>
              </div>
            </UiCard>
          </RouterLink>
        </div>
      </section>

      <!-- 4. Origin & Offline Pack -->
      <section id="origin" class="grid grid-cols-1 gap-6 md:grid-cols-2">
        <UiCard padding="lg" class="space-y-3 bg-surface-subtle/60">
          <UiBadge tone="forest">{{ tr('项目缘起', 'Why we built this') }}</UiBadge>
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ tr('用真实的故事，换一次敢开口的快乐', 'Real stories, joyful speaking') }}
          </h2>
          <p class="text-sm leading-relaxed text-ink-muted">
            {{
              tr(
                '项目从高中生的社区英语志愿课堂出发：孩子往往不是不爱学英语，而是教材离自己的生活太远。把他们自己讲的小事变成双语绘本，让每一节课都简单、温暖、可落地。',
                'Born from student-led community English sessions: when lessons grow from kids’ own stories, speaking feels welcoming instead of intimidating.',
              )
            }}
          </p>
          <RouterLink
            :to="link('/about')"
            class="inline-block text-sm font-semibold text-forest no-underline hover:underline"
          >
            {{ tr('了解项目与 4 项透明数据 →', 'About & transparent metrics →') }}
          </RouterLink>
        </UiCard>

        <UiCard padding="lg" class="space-y-3 bg-mint/35">
          <UiBadge tone="warm">{{ tr('无网保底', 'Offline ready') }}</UiBadge>
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ tr('24 套离线教学包', '24 printable offline lesson kits') }}
          </h2>
          <p class="text-sm leading-relaxed text-ink-muted">
            {{
              tr(
                '如果社区活动室网络不稳定，可以直接打开或提前下载离线教学包，包含图文卡片与教学指引。',
                'For community rooms without reliable Wi-Fi, open the offline packs with story cards and volunteer guides.',
              )
            }}
          </p>
          <a
            href="/offline/"
            class="inline-block text-sm font-semibold text-forest no-underline hover:underline"
          >
            {{ tr('打开离线教学包 →', 'Open offline kits →') }}
          </a>
        </UiCard>
      </section>
      <RouterLink
        to="/impact"
        class="block text-center text-sm font-semibold text-forest underline"
        >{{ tr('志愿者课后记录与公益数据', 'Volunteer log and impact') }}</RouterLink
      >
    </div>
  </PublicShell>
</template>
