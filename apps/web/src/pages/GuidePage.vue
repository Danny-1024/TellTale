<script setup lang="ts">
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiButton, UiCard } from '../ui';

const { tr } = usePublicLanguage();

const steps = [
  {
    titleZh: '1. 打开「开始上课」，选年级段',
    titleEn: '1. Open Start Class and pick a grade band',
    descZh:
      '低年级（1–2 年级，每句最多 8 词）、中年级（3–4 年级）、高年级（5–6 年级），不需要注册、邀请码或口令。',
    descEn: 'Choose grades 1–2, 3–4, or 5–6 with zero registration, invite codes, or PINs.',
  },
  {
    titleZh: '2. 让孩子讲一个中文小故事',
    titleEn: '2. Tell a short story in Chinese',
    descZh:
      '可以直接打字、使用录音转文字（服务开启时自动显示），或选内置示例图 / 本机临时照片看图讲故事。也可点下方示范故事书架秒开课堂。',
    descEn:
      'Type, record voice-to-text, pick a built-in photo, choose a local photo, or open any built-in sample story.',
  },
  {
    titleZh: '3. 微调句子并开始一起读',
    titleEn: '3. Lightly edit and read aloud',
    descZh:
      '生成 3–5 句双语故事、5 张词卡和 3 个小游戏后，可直接改文字；若服务端配置了 AI 配图，也会出现「生成绘本配图」按钮。点击「开始一起读」进入全屏舞台。',
    descEn:
      'Adjust any sentence or word card, optionally generate an AI cover illustration, and tap Start Reading.',
  },
  {
    titleZh: '4. 听读 → 3 个小游戏 → 保存小绘本',
    titleEn: '4. Listen, play 3 games, and save the book',
    descZh:
      '支持常速与慢速朗读（无云端额度时自动退回浏览器朗读）。3 个无排名小游戏结束后，一键导出「我的小绘本」PNG 图片或 A4 打印版 PDF。',
    descEn:
      'Normal/slow audio automatically falls back to browser speech. Save the finished picture book as PNG or A4 PDF.',
  },
  {
    titleZh: '5. 课后 1 分钟登记（试点用）',
    titleEn: '5. Optional 1-minute post-class log',
    descZh:
      '在「公益数据」页面输入试点活动暗号，记录参与人数、故事数、可选的前后测平均掌握词数和一句话观察，支持一键导出 CSV / JSON。',
    descEn:
      'Volunteers with the shared pilot passphrase can log anonymous session totals and export CSV/JSON.',
  },
];
</script>

<template>
  <PublicShell
    :title="tr('使用指南', 'Guide')"
    :subtitle="
      tr(
        '给志愿者的一页式上手清单：20 分钟带完一节温暖的英语故事课。',
        'A one-page quickstart for leading a 20-minute story lesson.',
      )
    "
    narrow
    show-page-header
  >
    <div class="space-y-5">
      <UiCard v-for="step in steps" :key="step.titleZh" padding="md" class="space-y-1.5">
        <h2 class="font-serif text-lg font-bold text-ink">
          {{ tr(step.titleZh, step.titleEn) }}
        </h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          {{ tr(step.descZh, step.descEn) }}
        </p>
      </UiCard>

      <UiCard padding="md" class="space-y-2 bg-mint/35">
        <h2 class="font-serif text-lg font-bold text-ink">
          {{ tr('20 分钟推荐节奏', 'Suggested 20-minute pacing') }}
        </h2>
        <ul class="list-disc space-y-1 pl-5 text-sm text-ink-muted">
          <li>
            {{
              tr(
                '热身开场（3 分钟）：聊一聊今天主题或看一张图破冰。',
                'Warm-up (3 min): Chat about today’s theme or photo.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '讲故事与词卡（7 分钟）：孩子讲故事 → 生成并微调英文与 5 张词卡。',
                'Story & words (7 min): Generate and glance over 3–5 lines and 5 word cards.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '逐句听读（5 分钟）：播放跟读、分角色朗读，不打分纠音。',
                'Read aloud (5 min): Listen and read together with encouragement, no scoring.',
              )
            }}
          </li>
          <li>
            {{
              tr(
                '小游戏与小绘本（5 分钟）：3 个无排名小游戏 → 保存小绘本并完成 1 分钟登记。',
                'Games & keepsake (5 min): Play 3 mini-games, save the picture book, and log.',
              )
            }}
          </li>
        </ul>
      </UiCard>

      <div class="flex flex-wrap gap-3 pt-2">
        <RouterLink to="/course" class="no-underline">
          <UiButton variant="primary">{{ tr('立刻去上课', 'Go to classroom') }}</UiButton>
        </RouterLink>
        <RouterLink to="/course?tab=plan" class="no-underline">
          <UiButton variant="secondary">{{
            tr('生成 20 分钟教案', 'Build a lesson plan')
          }}</UiButton>
        </RouterLink>
        <a href="/offline/" class="no-underline">
          <UiButton variant="ghost">{{ tr('查看离线教学包', 'Open offline kits') }}</UiButton>
        </a>
      </div>
    </div>
  </PublicShell>
</template>
