<script setup lang="ts">
import { ref } from 'vue';
import {
  GRADE_BAND_OPTIONS,
  type GradeBand,
  type LessonPlanResponse,
  type PlanDuration,
} from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon } from '../ui';
import { generatePlan } from './api';

const props = withDefaults(
  defineProps<{
    generationEnabled?: boolean;
  }>(),
  { generationEnabled: false },
);

const theme = ref('春天与小动物');
const gradeBand = ref<GradeBand>('1-2');
const groupSize = ref(4);
const minutes = ref<PlanDuration>(20);
const useAI = ref(props.generationEnabled);
const busy = ref(false);
const notice = ref('');
const plan = ref<LessonPlanResponse | null>(null);

function localTemplate(): LessonPlanResponse {
  const durations: Record<PlanDuration, readonly [number, number, number, number]> = {
    20: [3, 7, 5, 5],
    25: [3, 9, 6, 7],
    30: [4, 10, 8, 8],
  };
  const d = durations[minutes.value];
  const gradeLabel =
    GRADE_BAND_OPTIONS.find((item) => item.value === gradeBand.value)?.label ?? gradeBand.value;
  return {
    theme: theme.value.trim() || '我们的故事',
    gradeBand: gradeBand.value,
    groupSize: groupSize.value,
    minutes: minutes.value,
    source: 'template',
    steps: [
      {
        title: '热身开场',
        minutes: d[0],
        action: `${gradeLabel}（${groupSize.value} 人小组）：用「${theme.value}」聊天破冰。`,
        prompt: `提到「${theme.value}」，你最先想到什么？`,
        backup: '孩子害羞时，由志愿者先说一件自己喜欢的小事。',
      },
      {
        title: '讲故事与词卡',
        minutes: d[1],
        action: '让孩子轮流说 1–2 句中文故事，生成 3–5 句英文故事和 5 张词卡。',
        prompt: '今天的故事主角是谁？发生了什么好玩的事？',
        backup: '可直接点开内置经典示范故事，不卡在编故事。',
      },
      {
        title: '逐句听读',
        minutes: d[2],
        action: '点击播放逐句听读（可慢速重听），鼓励大家开口跟读，不打分纠音。',
        prompt: '哪一句听起来最有趣？我们慢速一起读两遍。',
        backup: '设备没声音时，由志愿者慢速领读并用纸卡指读。',
      },
      {
        title: '小游戏与小绘本',
        minutes: d[3],
        action: '完成 3 个小游戏（选择、配对、填空），保存「我的小绘本」并做 1 分钟课后登记。',
        prompt: '今天你最想记住哪一个词？想把绘本带给谁看？',
        backup: '时间不够时跳过填空，直接保存小绘本合影。',
      },
    ],
  };
}

async function createPlan() {
  busy.value = true;
  notice.value = '';
  try {
    const result = await generatePlan({
      theme: theme.value.trim() || '我们的故事',
      gradeBand: gradeBand.value,
      groupSize: groupSize.value,
      minutes: minutes.value,
      useAI: useAI.value,
    });
    plan.value = result;
    notice.value =
      result.source === 'ai' ? '已生成定制教学大纲，可直接修改。' : '已生成标准教学大纲模板。';
  } catch {
    plan.value = localTemplate();
    notice.value = '暂时无法联网定制，已切换为内置 20 分钟标准模板。';
  } finally {
    busy.value = false;
  }
}

async function copyPlan() {
  if (!plan.value) return;
  const text = [
    `TellTale English ${plan.value.minutes} 分钟教案 · 主题：${plan.value.theme}`,
    ...plan.value.steps.map(
      (s, i) =>
        `\n${i + 1}. ${s.title}（${s.minutes} 分钟）\n做法：${s.action}\n引导句：${s.prompt}\n备选：${s.backup}`,
    ),
  ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    notice.value = '教案已复制到剪贴板。';
  } catch {
    notice.value = '浏览器未允许自动复制，请直接手动选中复制或点击打印。';
  }
}

function printPlan() {
  window.print();
}
</script>

<template>
  <div class="space-y-6">
    <UiCard variant="elevated" padding="lg" class="space-y-5">
      <div class="space-y-1">
        <UiBadge tone="forest" dot>志愿者轻量备课</UiBadge>
        <h2 class="font-serif text-2xl font-bold text-ink">一键生成 20 分钟课堂大纲</h2>
        <p class="text-sm text-ink-muted">
          输入主题和年级段，自动拆出「热身 / 故事 / 听读 / 小游戏与绘本」4
          个环节，无网也能用标准模板。
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label class="block space-y-1.5 sm:col-span-2">
          <span class="text-sm font-bold text-ink">本节主题</span>
          <input
            v-model="theme"
            type="text"
            maxlength="40"
            placeholder="例如：春天、小动物、我的周末"
            class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
          />
        </label>

        <label class="block space-y-1.5">
          <span class="text-sm font-bold text-ink">年级段</span>
          <select
            v-model="gradeBand"
            class="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
          >
            <option v-for="item in GRADE_BAND_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </label>

        <div class="grid grid-cols-2 gap-2.5">
          <label class="block space-y-1.5">
            <span class="text-sm font-bold text-ink">人数</span>
            <input
              v-model.number="groupSize"
              type="number"
              min="1"
              max="20"
              class="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
            />
          </label>
          <label class="block space-y-1.5">
            <span class="text-sm font-bold text-ink">时长</span>
            <select
              v-model.number="minutes"
              class="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
            >
              <option :value="20">20 分钟</option>
              <option :value="25">25 分钟</option>
              <option :value="30">30 分钟</option>
            </select>
          </label>
        </div>
      </div>

      <label class="inline-flex items-center gap-2 text-sm text-ink-muted cursor-pointer">
        <input v-model="useAI" type="checkbox" class="h-4 w-4 accent-forest" />
        <span>尝试用 AI 按主题定制话术（不可用时自动秒出标准模板）</span>
      </label>

      <div class="flex flex-wrap items-center gap-3">
        <UiButton variant="primary" size="lg" :disabled="busy" @click="createPlan">
          <UiIcon name="sparkles" :size="18" />
          <span>{{ busy ? '正在生成大纲…' : `生成 ${minutes} 分钟大纲` }}</span>
        </UiButton>
        <UiButton v-if="plan" variant="secondary" @click="copyPlan">复制大纲</UiButton>
        <UiButton v-if="plan" variant="secondary" @click="printPlan">
          <UiIcon name="printer" :size="16" />
          <span>打印手卡</span>
        </UiButton>
      </div>

      <UiAlert v-if="notice" tone="success">{{ notice }}</UiAlert>
    </UiCard>

    <div v-if="plan" class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UiCard
        v-for="(step, idx) in plan.steps"
        :key="idx"
        variant="default"
        padding="md"
        class="space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span
              class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white"
            >
              {{ idx + 1 }}
            </span>
            <h3 class="font-serif text-lg font-bold text-ink">{{ step.title }}</h3>
          </div>
          <UiBadge tone="warm">{{ step.minutes }} 分钟</UiBadge>
        </div>

        <label class="block space-y-1">
          <span class="text-xs font-bold text-ink-muted">怎么做</span>
          <textarea
            v-model="step.action"
            rows="2"
            class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
          />
        </label>
        <label class="block space-y-1">
          <span class="text-xs font-bold text-ink-muted">可以这样问孩子</span>
          <input
            v-model="step.prompt"
            type="text"
            class="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-forest focus:border-forest focus:outline-none"
          />
        </label>
        <p class="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-ink-muted">
          备选方案：{{ step.backup }}
        </p>
      </UiCard>
    </div>
  </div>
</template>
