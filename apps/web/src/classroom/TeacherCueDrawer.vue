<script setup lang="ts">
import { computed } from 'vue';
import type { OrgStep } from '@telltale/contracts';
import { UiBadge, UiButton, UiDrawer, UiIcon } from '../ui';

const props = withDefaults(
  defineProps<{
    open: boolean;
    steps: OrgStep[];
    currentStepIndex: number;
    seats: string[];
    turn: number;
    remaining: string;
    paused: boolean;
    busy?: boolean;
  }>(),
  {
    busy: false,
  },
);

const emit = defineEmits<{
  close: [];
  selectStep: [index: number];
  rotate: [];
  togglePause: [];
  refresh: [];
}>();

const activeStep = computed(() => props.steps[props.currentStepIndex]);
</script>

<template>
  <UiDrawer
    :open="props.open"
    title="教师手卡"
    subtitle="仅供志愿者查看环节与轮换安排，收起后不干扰孩子阅读"
    width-class="w-full max-w-lg"
    @close="emit('close')"
  >
    <div class="space-y-5">
      <!-- Timer & quick controls -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-paper p-3.5"
      >
        <div class="flex items-center gap-2">
          <UiIcon name="clock" :size="18" class="text-forest" />
          <strong class="font-display text-xl font-extrabold tabular-nums text-ink">
            {{ props.remaining }}
          </strong>
          <UiBadge :tone="props.paused ? 'warm' : 'mint'">
            {{ props.paused ? '已暂停' : '计时中' }}
          </UiBadge>
        </div>
        <div class="flex flex-wrap gap-2">
          <UiButton
            variant="secondary"
            size="sm"
            :disabled="props.busy"
            @click="emit('togglePause')"
          >
            {{ props.paused ? '继续' : '暂停' }}
          </UiButton>
          <UiButton
            variant="warm"
            size="sm"
            :disabled="props.busy || props.paused"
            @click="emit('rotate')"
          >
            轮换角色
          </UiButton>
        </div>
      </div>

      <!-- Seat rotation -->
      <section class="space-y-2.5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-ink">第 {{ props.turn + 1 }} 轮 · 座位分工</h3>
          <span class="text-xs text-ink-muted">共 {{ props.seats.length }} 人</span>
        </div>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div
            v-for="(role, i) in props.seats"
            :key="i"
            :class="[
              'rounded-xl border px-3 py-2.5 text-center',
              role === '主讲'
                ? 'border-forest bg-forest text-white'
                : 'border-border bg-surface-subtle text-ink',
            ]"
          >
            <span
              :class="['block text-[11px]', role === '主讲' ? 'text-white/80' : 'text-ink-muted']"
            >
              {{ i + 1 }} 号座位
            </span>
            <strong class="text-sm font-bold">{{ role }}</strong>
          </div>
        </div>
      </section>

      <!-- Step pills & cue -->
      <section v-if="props.steps.length" class="space-y-3">
        <h3 class="text-sm font-bold text-ink">课堂环节</h3>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="(part, i) in props.steps"
            :key="i"
            type="button"
            :aria-pressed="i === props.currentStepIndex"
            :class="[
              'inline-flex min-h-9 items-center rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer',
              i === props.currentStepIndex
                ? 'border-forest bg-forest text-white'
                : 'border-border bg-surface text-ink-muted hover:bg-mint hover:text-ink',
            ]"
            @click="emit('selectStep', i)"
          >
            {{ i + 1 }}. {{ part.title }}
          </button>
        </div>

        <article
          v-if="activeStep"
          class="space-y-3 rounded-2xl border border-border border-t-4 border-t-forest bg-surface p-4"
        >
          <div class="flex items-center justify-between gap-2">
            <UiBadge tone="warm">{{ activeStep.title }} · {{ activeStep.minutes }} 分钟</UiBadge>
          </div>
          <p class="font-serif text-lg font-bold leading-snug text-ink">
            {{ activeStep.prompt }}
          </p>
          <p class="text-sm leading-relaxed text-ink-muted">{{ activeStep.action }}</p>
          <details class="rounded-xl border border-border bg-paper px-3.5 py-2.5 text-sm">
            <summary class="cursor-pointer font-semibold text-forest">换个问题（备用提问）</summary>
            <p class="mt-2 text-ink-muted">{{ activeStep.backup }}</p>
          </details>
          <div class="flex items-center justify-between gap-2 border-t border-border pt-3">
            <UiButton
              variant="secondary"
              size="sm"
              :disabled="props.currentStepIndex <= 0"
              @click="emit('selectStep', props.currentStepIndex - 1)"
            >
              上一环节
            </UiButton>
            <UiButton
              variant="secondary"
              size="sm"
              :disabled="props.currentStepIndex + 1 >= props.steps.length"
              @click="emit('selectStep', props.currentStepIndex + 1)"
            >
              下一环节
            </UiButton>
          </div>
        </article>
      </section>
    </div>

    <template #footer>
      <div class="flex items-center justify-between gap-2">
        <UiButton variant="ghost" size="sm" :disabled="props.busy" @click="emit('refresh')">
          <UiIcon name="refresh" :size="15" />
          <span>重新读取课次</span>
        </UiButton>
        <UiButton variant="primary" size="sm" @click="emit('close')">收起手卡</UiButton>
      </div>
    </template>
  </UiDrawer>
</template>
