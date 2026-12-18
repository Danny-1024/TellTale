<script setup lang="ts">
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
  <section class="sheet stack">
    <div class="between">
      <h2>调用预算</h2>
      <button :disabled="state.busy" @click="desk.run(desk.loadBudget)">刷新预算</button>
    </div>
    <template v-if="state.budget">
      <section v-if="state.budget.voice" class="stack">
        <h3>今日免费语音 · 全站共用</h3>
        <p>
          已预扣 {{ state.budget.voice.used }} / {{ state.budget.voice.limit }} Neurons · 剩余
          {{ state.budget.voice.remaining }}
        </p>
        <progress
          aria-label="今日语音预扣"
          :value="state.budget.voice.used"
          :max="state.budget.voice.limit"
        ></progress>
        <p>
          北京时间 08:00
          重置。这里显示本站保守估算，账号的其他应用也可能消耗免费额度。用尽后请改用文字输入和成人带读。
        </p>
      </section>
      <p class="sub">
        {{
          state.budget.period === 'development'
            ? '开发验收累计'
            : '试点 · ' + state.budget.period.replace('pilot-', '')
        }}，各机构共用额度。含预留和未结费用。
      </p>
      <strong
        >已占用 ¥{{ (state.budget.usedFen / 100).toFixed(2) }} / ¥{{
          (state.budget.limitFen / 100).toFixed(2)
        }}</strong
      >
      <meter
        aria-label="预算占用"
        :value="state.budget.usedFen"
        :max="state.budget.limitFen"
      ></meter>
      <p class="sub">
        已结 ¥{{ (state.budget.actualFen / 100).toFixed(2) }} · 未结估算 ¥{{
          (state.budget.pendingFen / 100).toFixed(2)
        }}
        · 在途预留 ¥{{ (state.budget.reservedFen / 100).toFixed(2) }}
      </p>
      <p v-if="state.budget.level" class="warning">
        {{
          state.budget.level === 100
            ? '已达上限，停止新增付费。'
            : state.budget.level === 90
              ? '已达 90%，暂停新增精美图。'
              : '已达 70%，请留意余额。'
        }}
      </p>
      <p class="sub">
        本机构付费开关{{ state.budget.enabled ? '已开启' : '已关闭' }}。{{
          state.budget.configured ? '' : '教案暂未完成模型配置及核价，仅用免费教案。'
        }}
        {{
          state.budget.voice ? '语音只用免费额度，不占用付费预算。' : '故事、语音和插图分别核价。'
        }}
      </p>
      <button v-if="state.member?.role === 'admin'" :disabled="state.busy" @click="toggle">
        {{ state.budget.enabled ? '停用本机构付费调用' : '开启本机构付费调用' }}
      </button>
    </template>
  </section>
</template>
<style scoped>
meter {
  width: 100%;
  height: 16px;
}
</style>
