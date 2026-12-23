<script setup lang="ts">
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiButton, UiCard } from '../ui';

const { tr } = usePublicLanguage();
</script>

<template>
  <PublicShell
    :title="tr('关于 TellTale English', 'About TellTale English')"
    :subtitle="
      tr(
        '小而真：功能少一点、每一步真正跑通、服务真实课堂。',
        'Small and real: fewer features, working end to end for real learners.',
      )
    "
    narrow
    show-page-header
  >
    <div class="space-y-6">
      <UiCard padding="lg" class="space-y-3">
        <h2 class="font-serif text-xl font-bold text-ink">
          {{ tr('我们在做什么', 'What this is') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '说来听听英语（TellTale English）是一个由高中生发起的轻量公益英语工具。每次活动由 1 名志愿者带 3–5 名 7–12 岁孩子共用 1 台平板或手机，在 20–30 分钟内把孩子自己讲的故事变成一节双语绘本课。',
              'TellTale English is a lightweight community storytelling tool built for 1 volunteer and 3–5 kids aged 7–12 sharing a single tablet or phone for 20–30 minutes.',
            )
          }}
        </p>
      </UiCard>

      <UiCard padding="lg" class="space-y-3">
        <h2 class="font-serif text-xl font-bold text-ink">
          {{ tr('我们刻意不做什么', 'What we deliberately avoid') }}
        </h2>
        <ul class="list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
          <li>
            {{
              tr(
                '不做用户注册、登录账号、邀请码或儿童锁屏口令。',
                'No user accounts, logins, invite codes, or child-lock PINs.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '不保存孩子真实姓名、学校、联系方式或个人档案。',
                'No children’s names, schools, contact info, or personal profiles.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '不做排行榜、付费订阅、广告或商业化话术。',
                'No leaderboards, subscriptions, ads, or commercial pitch.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '不做自动发音打分，把鼓励和判断留给现场的志愿者。',
                'No automated pronunciation scoring—encouragement belongs to human volunteers.',
              )
            }}
          </li>
        </ul>
      </UiCard>

      <UiCard padding="lg" class="space-y-3">
        <h2 class="font-serif text-xl font-bold text-ink">
          {{ tr('透明公开的 4 项公益数据', '4 transparent impact metrics') }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{
            tr(
              '所有真实试点只记录匿名汇总：参与孩子人次/上课次数/故事数、前测到后测平均词汇提升、已培训志愿者人数，以及基于反馈的实际改版次数。',
              'We track only anonymous aggregates: sessions and stories, pre-to-post average word gain, trained volunteers, and feedback-driven iterations.',
            )
          }}
        </p>
        <div class="pt-1">
          <RouterLink to="/impact" class="no-underline">
            <UiButton variant="secondary">{{
              tr('查看实时公益数据 →', 'Open impact page →')
            }}</UiButton>
          </RouterLink>
        </div>
      </UiCard>
    </div>
  </PublicShell>
</template>
