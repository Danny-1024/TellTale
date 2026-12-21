<script setup lang="ts">
import { UiAlert, UiButton, UiCard, UiIcon } from '../../ui';
import type { Workspace } from './workspace';

const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;

function toggle() {
  const budget = state.budget;
  if (!budget) return;
  void desk.run(async () => {
    await desk.request('switch', { enabled: !budget.enabled }, budget.version);
    await desk.loadBudget();
    state.notice = budget.enabled
      ? '已停止本机构新增付费调用。'
      : '已打开本机构付费开关，仍需核价后才能调用。';
  });
}
</script>

<template>
  <UiCard variant="default" padding="md" class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-base font-bold text-ink">调用预算</h2>
      <UiButton variant="ghost" size="sm" :disabled="state.busy" @click="desk.run(desk.loadBudget)">
        <UiIcon name="refresh" :size="15" />
        <span>刷新</span>
      </UiButton>
    </div>

    <template v-if="state.budget">
      <section
        v-if="state.budget.voice"
        class="space-y-2 rounded-xl border border-border bg-paper p-3.5"
      >
        <div class="flex items-center justify-between gap-2 text-xs">
          <strong class="font-bold text-ink">今日免费语音 · 全站共用</strong>
          <span class="font-semibold text-forest tabular-nums">
            {{ state.budget.voice.used }} / {{ state.budget.voice.limit }}
          </span>
        </div>
        <progress
          aria-label="今日语音预扣"
          :value="state.budget.voice.used"
          :max="state.budget.voice.limit"
          class="h-2.5 w-full accent-forest"
        />
        <p class="text-[11px] leading-relaxed text-ink-muted">
          剩余 {{ state.budget.voice.remaining }} Neurons，北京时间 08:00
          重置。用尽后请改用文字输入和成人带读。
        </p>
      </section>

      <div class="space-y-1.5">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-xs text-ink-muted">
            {{
              state.budget.period === 'development'
                ? '开发验收累计'
                : '试点 · ' + state.budget.period.replace('pilot-', '')
            }}
          </span>
          <strong class="text-base font-bold text-ink tabular-nums">
            ¥{{ (state.budget.usedFen / 100).toFixed(2) }} / ¥{{
              (state.budget.limitFen / 100).toFixed(2)
            }}
          </strong>
        </div>
        <meter
          aria-label="预算占用"
          :value="state.budget.usedFen"
          :max="state.budget.limitFen"
          class="h-3.5 w-full"
        />
        <p class="text-[11px] text-ink-muted tabular-nums">
          已结 ¥{{ (state.budget.actualFen / 100).toFixed(2) }} · 未结估算 ¥{{
            (state.budget.pendingFen / 100).toFixed(2)
          }}
          · 在途预留 ¥{{ (state.budget.reservedFen / 100).toFixed(2) }}
        </p>
      </div>

      <UiAlert v-if="state.budget.level" :tone="state.budget.level === 100 ? 'danger' : 'warning'">
        {{
          state.budget.level === 100
            ? '已达上限，停止新增付费。'
            : state.budget.level === 90
              ? '已达 90%，暂停新增精美图。'
              : '已达 70%，请留意余额。'
        }}
      </UiAlert>

      <p class="text-xs text-ink-muted">
        本机构付费开关{{ state.budget.enabled ? '已开启' : '已关闭' }}。{{
          state.budget.configured ? '' : '教案暂未完成模型配置及核价，仅用免费教案。'
        }}
      </p>

      <UiButton
        v-if="state.member?.role === 'admin'"
        :variant="state.budget.enabled ? 'danger' : 'secondary'"
        size="sm"
        block
        :disabled="state.busy"
        @click="toggle"
      >
        {{ state.budget.enabled ? '停用本机构付费调用' : '开启本机构付费调用' }}
      </UiButton>
    </template>
  </UiCard>
</template>
