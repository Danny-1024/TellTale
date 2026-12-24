<script setup lang="ts">
import { PLAN_STEPS, PLAN_TIMES } from '@telltale/contracts';
const stepNames = ['Guess', 'Co-create', 'Read', 'Play', 'Act', 'Reflect'];
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiButton, UiCard } from '../ui';

const { tr } = usePublicLanguage();

const steps = [
  {
    titleZh: '1. 选年级、人数和时长',
    titleEn: '1. Open Start Class and pick a grade band',
    descZh:
      '共用一台设备，按 3–5 人选 20、25 或 30 分钟。备课时可编辑引导语，点「按此教案开课」直接进入热身。',
    descEn:
      'Choose grade, group size and duration. Edit the prompts and start directly from your plan.',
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
    titleZh: '3. 猜图、共创和共读',
    titleEn: '3. Guess, co-create and read',
    descZh:
      '看图先猜一猜，投票决定故事线索。轮读时停下来，请伙伴猜下一幕。打开带课助手查看每一环的时间与追问。',
    descEn: 'Vote on a clue and take turns reading. Open the teacher panel for prompts and timing.',
  },
  {
    titleZh: '4. 合作闯关，演出结局，保存绘本',
    titleEn: '4. Play, act and save the book',
    descZh:
      '按时长安排 3、4 或 5 轮合作游戏。交换角色表演，改写结局，选一句话带走。小绘本可下载 PNG 或 A4 PDF。',
    descEn:
      'Play 3–5 rounds, swap roles and act out a new ending. Save the finished picture book as PNG or A4 PDF.',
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
        '给志愿者的一页式上手清单：20–30 分钟带完一节温暖的英语故事课。',
        'A one-page quickstart for leading a 20–30 minute story lesson.',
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
          {{ tr('三种课堂节奏（分钟）', 'Suggested pacing in minutes') }}
        </h2>
        <div class="overflow-x-auto">
          <table class="w-full text-center text-sm">
            <thead>
              <tr>
                <th>{{ tr('全课', 'Total') }}</th>
                <th v-for="(name, i) in PLAN_STEPS" :key="name" class="p-2">
                  {{ tr(name, stepNames[i]!) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(times, minutes) in PLAN_TIMES" :key="minutes">
                <th>{{ minutes }}</th>
                <td v-for="(value, i) in times" :key="i" class="py-2">{{ value }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </UiCard>

      <div class="flex flex-wrap gap-3 pt-2">
        <RouterLink to="/course" class="no-underline">
          <UiButton variant="primary">{{ tr('立刻去上课', 'Go to classroom') }}</UiButton>
        </RouterLink>
        <RouterLink to="/course?tab=plan" class="no-underline">
          <UiButton variant="secondary">{{ tr('生成教案', 'Build a lesson plan') }}</UiButton>
        </RouterLink>
        <a href="/offline/" class="no-underline">
          <UiButton variant="ghost">{{ tr('查看离线教学包', 'Open offline kits') }}</UiButton>
        </a>
      </div>
    </div>
  </PublicShell>
</template>
