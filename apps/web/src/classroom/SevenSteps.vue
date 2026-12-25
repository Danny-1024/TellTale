<script setup lang="ts">
import { PLAN_STEPS } from '@telltale/contracts';

defineProps<{ step: number }>();

const mobileLabels = ['年级', '故事', '生成', '听读', '测验', '绘本', '记录'];
const desktopLabels = ['选年级', '讲故事', '生成', '听读', '小测验', '存绘本', '课后记录'];
</script>

<template>
  <nav aria-label="七步课堂" class="min-w-0 flex-1">
    <ol class="grid grid-cols-7 gap-1">
      <li
        v-for="(label, i) in PLAN_STEPS"
        :key="label"
        :title="label"
        :aria-current="step === i + 1 ? 'step' : undefined"
        :class="
          step === i + 1
            ? 'bg-forest text-white'
            : step > i + 1
              ? 'bg-mint text-forest'
              : 'bg-surface-subtle/60 text-ink-muted'
        "
        class="flex items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-xs font-bold sm:text-sm"
      >
        <span
          :class="
            step === i + 1
              ? 'bg-white/20 text-white'
              : step > i + 1
                ? 'bg-forest/15 text-forest'
                : 'bg-border/60 text-ink-muted'
          "
          class="hidden h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums sm:inline-flex"
          >{{ i + 1 }}</span
        >
        <span class="sm:hidden">{{ mobileLabels[i] }}</span>
        <span class="hidden whitespace-nowrap sm:inline">{{ desktopLabels[i] }}</span>
      </li>
    </ol>
  </nav>
</template>
