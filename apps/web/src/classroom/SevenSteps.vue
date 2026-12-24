<script setup lang="ts">
import { PLAN_STEPS } from '@telltale/contracts';
defineProps<{ step: number }>();
</script>
<template>
  <nav aria-label="七步课堂" class="min-w-0 flex-1">
    <ol class="grid grid-cols-7 gap-1">
      <li
        v-for="(label, i) in PLAN_STEPS"
        :key="label"
        :aria-current="step === i + 1 ? 'step' : undefined"
        :class="
          step === i + 1
            ? 'bg-forest text-white'
            : step > i + 1
              ? 'bg-mint text-forest'
              : 'text-ink-muted'
        "
        class="flex items-center justify-center rounded-lg py-2 text-xs font-bold sm:gap-1 sm:text-sm"
      >
        <span class="hidden sm:inline">{{ i + 1 }}</span
        ><span class="sm:hidden">{{
          ['年级', '故事', '生成', '听读', '三题', '绘本', '记录'][i]
        }}</span
        ><span class="hidden sm:inline">{{ label }}</span>
      </li>
    </ol>
  </nav>
</template>
