<script setup lang="ts">
import { PLAN_STEPS, PLAN_TIMES } from '@telltale/contracts';
const stepNames = ['Grade', 'Tell', 'Generate', 'Read', 'Quiz', 'Save', 'Log'];
import { usePublicLanguage } from '../entry/public-language';
import PublicShell from '../layouts/PublicShell.vue';
import { UiButton, UiCard } from '../ui';

const { tr } = usePublicLanguage();

const steps = [
  {
    titleZh: '1. 选年级、人数和时长',
    titleEn: '1. Open Start Class and pick a grade band',
    descZh:
      '共用一台设备，按 3–5 人选 20、25 或 30 分钟。备课时可编辑引导语，点「按此教案开课」直接进入讲故事。',
    descEn:
      'Choose grade, group size and duration. Edit the prompts and start directly from your plan.',
  },
  {
    titleZh: '2. 让孩子讲一个中文小故事',
    titleEn: '2. Tell a short story in Chinese',
    descZh:
      '可以直接打字、使用录音转文字（服务开启时自动显示），或选内置示例图 / 本机临时照片看图讲故事。也可用故事灵感盒抽取角色、地点和事件，或选一本示范故事，投票预测结局。',
    descEn:
      'Type, record voice-to-text, pick a built-in photo, choose a local photo, or open any built-in sample story.',
  },
  {
    titleZh: '3. 生成双语绘本',
    titleEn: '3. Generate a bilingual book',
    descZh: '低、中、高年级分别为 5–6、7–8、9–12 句。可修改双语故事和五个词，AI 封面可选。',
    descEn: 'Check the graded story, five words and optional AI cover.',
  },
  {
    titleZh: '4. 听一听、一起读、演一演',
    titleEn: '4. Listen, read and act',
    descZh: '先看图听完故事，再轮流领读、找词和回答问题。最后可以分角色演出一个新结局。',
    descEn: 'Listen all the way through, read in turns and optionally act out a new ending.',
  },
  {
    titleZh: '5. 三题测验',
    titleEn: '5. Take the three-question quiz',
    descZh: '轮流认词、配对、补全原句。可以提示、重试或跳题。自由加练不计入首次作答。',
    descEn: 'Recognize, match and complete. Extra practice is separate.',
  },
  {
    titleZh: '6. 保存绘本',
    titleEn: '6. Save the book',
    descZh: '选喜欢的封面和一句话，署小组名，保存 PNG 或 A4 PDF。',
    descEn: 'Pick a cover and a sentence. Save as PNG or A4 PDF.',
  },
  {
    titleZh: '7. 课后 1 分钟登记（试点用）',
    titleEn: '7. Optional 1-minute post-class log',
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
          {{ tr('三种课堂节奏（分钟，记录另计）', 'Suggested pacing in minutes') }}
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
                <td v-for="(value, i) in times" :key="i" class="py-2">
                  {{ i === 6 ? '+' : '' }}{{ value }}
                </td>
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
