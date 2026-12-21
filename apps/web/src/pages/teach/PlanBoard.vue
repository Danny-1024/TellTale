<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { OrgPlan, OrgPlanInput, OrgStep } from '@telltale/contracts';
import { UiAlert, UiBadge, UiButton, UiCard, UiField, UiSegmented } from '../../ui';
import BudgetPanel from './BudgetPanel.vue';
import type { Workspace } from './workspace';

const { desk, plans } = defineProps<{ desk: Workspace; plans: OrgPlan[] }>();
const state = desk.state;
const emit = defineEmits<{
  saved: [plan: OrgPlan];
  prepare: [plan: OrgPlan];
  dirty: [value: boolean];
}>();

const input = ref<OrgPlanInput>({
  theme: '过年',
  grade: 2,
  level: '英语起步',
  size: 4,
  minutes: 20,
});
const plan = ref<OrgPlan | null>(null);
const draft = ref<OrgStep[]>([]);
const changed = computed(
  () => !!plan.value && JSON.stringify(draft.value) !== JSON.stringify(plan.value.steps),
);
watch(changed, (v) => emit('dirty', v), { flush: 'sync' });
const selected = ref(-1);
const grades = ['一', '二', '三', '四', '五', '六'];
const usingAi = ref(false);
const fields = { action: '带课动作', prompt: '引导语', backup: '备用提问' };

function choose(p: OrgPlan) {
  plan.value = p;
  draft.value = p.steps.map((item) => ({ ...item }));
  selected.value = -1;
  input.value = {
    theme: p.theme,
    size: p.size,
    level: p.level,
    grade: p.grade,
    minutes: p.minutes,
  };
}
if (plans[0]) choose(plans[0]);

watch(
  () => plans,
  (list) => {
    if (changed.value) return;
    const target = list.find((item) => item.planId === plan.value?.planId) ?? list[0];
    if (target) choose(target);
    else plan.value = null;
  },
);

function save() {
  const target = plan.value;
  if (!target || !changed.value) return;
  void desk.run(async () => {
    const p = await desk.request<OrgPlan>(
      'edit',
      { planId: target.planId, steps: draft.value },
      target.version,
    );
    choose(p);
    emit('saved', p);
    state.notice = '已保存教案。已开课次保留原版本。';
  });
}

function create() {
  if (changed.value) return;
  const args = { ...input.value, useAI: usingAi.value };
  void desk.run(async () => {
    const p = await desk.request<OrgPlan>('generate', args);
    choose(p);
    emit('saved', p);
    state.notice =
      p.source === 'fallback'
        ? '智能备课暂不可用，已保留输入并提供可编辑的预置课。'
        : '已生成并保存本次教案。';
    if (args.useAI) await desk.loadBudget();
  });
}
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
    <div class="space-y-5 lg:col-span-5">
      <UiCard variant="default" padding="md" class="space-y-4">
        <h2 class="text-base font-bold text-ink">生成新教案</h2>
        <form class="space-y-4" @submit.prevent="create">
          <UiField
            label="故事主题"
            for-id="theme"
            hint="只写主题，请勿填写孩子的个人信息。"
            required
          >
            <input
              id="theme"
              v-model.trim="input.theme"
              required
              maxlength="24"
              :disabled="desk.state.busy"
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
            />
          </UiField>

          <div class="grid grid-cols-2 gap-3">
            <UiField label="年级">
              <select
                v-model.number="input.grade"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option v-for="(grade, i) in grades" :key="grade" :value="i + 1">
                  {{ grade }}年级
                </option>
              </select>
            </UiField>
            <UiField label="英语起点">
              <select
                v-model="input.level"
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option>英语起步</option>
                <option>能读短句</option>
                <option>能讲故事</option>
              </select>
            </UiField>
          </div>

          <div class="space-y-1.5">
            <span class="block text-xs font-semibold text-ink-muted">小组人数</span>
            <UiSegmented
              :model-value="input.size"
              :options="[
                { value: 3, label: '3 人' },
                { value: 4, label: '4 人' },
                { value: 5, label: '5 人' },
              ]"
              aria-label="小组人数"
              full-width
              @update:model-value="(v) => (input.size = Number(v) as 3 | 4 | 5)"
            />
          </div>

          <div class="space-y-1.5">
            <span class="block text-xs font-semibold text-ink-muted">上课时长</span>
            <UiSegmented
              :model-value="input.minutes"
              :options="[
                { value: 20, label: '20 分钟' },
                { value: 25, label: '25 分钟' },
                { value: 30, label: '30 分钟' },
              ]"
              aria-label="上课时长"
              full-width
              @update:model-value="(v) => (input.minutes = Number(v) as 20 | 25 | 30)"
            />
          </div>

          <label class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
            <input v-model="usingAi" type="checkbox" class="h-4 w-4 accent-forest" />
            <span>尝试 DeepSeek 智能备课</span>
          </label>
          <p v-if="usingAi" class="rounded-xl bg-mint/60 px-3 py-2 text-xs text-ink-muted">
            确认后仅发送上方五项信息。未核价、额度不足或请求失败时自动使用预置教案。
          </p>

          <UiButton
            type="submit"
            variant="primary"
            block
            :loading="desk.state.busy"
            :disabled="changed"
          >
            {{ usingAi ? '确认并生成智能教案' : '生成预置教案' }}
          </UiButton>
        </form>
      </UiCard>

      <UiCard v-if="plans.length" variant="default" padding="md" class="space-y-2.5">
        <h2 class="text-base font-bold text-ink">已保存的教案</h2>
        <div class="flex flex-col gap-2">
          <button
            v-for="p in plans"
            :key="p.planId"
            type="button"
            :aria-pressed="p.planId === plan?.planId"
            :disabled="changed || desk.state.busy"
            :class="[
              'flex min-h-11 items-center justify-between rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50',
              p.planId === plan?.planId
                ? 'border-forest bg-mint text-ink'
                : 'border-border bg-paper text-ink-muted hover:border-border-strong hover:text-ink',
            ]"
            @click="choose(p)"
          >
            <span>{{ p.theme }}</span>
            <span class="text-xs font-normal">{{ p.minutes }} 分 · v{{ p.version }}</span>
          </button>
        </div>
      </UiCard>

      <BudgetPanel :desk="desk" />
    </div>

    <UiCard
      v-if="plan"
      variant="accented"
      padding="lg"
      as="article"
      class="space-y-4 lg:col-span-7"
    >
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 class="font-serif text-2xl font-bold text-ink">{{ plan.theme }}</h2>
          <p class="mt-0.5 text-xs text-ink-muted">
            {{ grades[plan.grade - 1] }}年级 · {{ plan.size }} 人 · {{ plan.level }} ·
            {{
              plan.source === 'deepseek'
                ? 'DeepSeek'
                : plan.source === 'fallback'
                  ? '预置备用'
                  : '预置课'
            }}
            · 第 {{ plan.version }} 版
          </p>
        </div>
        <UiBadge tone="warm">{{ plan.minutes }} 分钟</UiBadge>
      </div>

      <UiAlert v-if="changed" tone="warning">
        有未保存的修改。请先保存或放弃修改，再切换教案和开课。
      </UiAlert>

      <div class="divide-y divide-border">
        <section v-for="(step, index) in draft" :key="index" class="py-3.5 first:pt-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-bold text-ink">
              <span class="mr-2 font-mono text-xs text-forest">{{ step.minutes }} 分钟</span>
              {{ step.title }}
            </h3>
            <UiButton
              variant="ghost"
              size="sm"
              :disabled="desk.state.busy"
              @click="selected = selected === index ? -1 : index"
            >
              {{ selected === index ? '收起' : '编辑' }}
            </UiButton>
          </div>
          <div v-if="selected === index" class="mt-3 space-y-2.5">
            <UiField v-for="(title, key) in fields" :key="key" :label="title">
              <textarea
                v-model="step[key]"
                :disabled="desk.state.busy"
                rows="2"
                maxlength="120"
                class="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
              />
            </UiField>
          </div>
          <div v-else class="mt-1.5 space-y-0.5 text-sm">
            <p class="text-ink">{{ step.action }}</p>
            <p class="text-xs text-ink-muted">引导语 · {{ step.prompt }}</p>
            <p class="text-xs text-ink-muted">备用提问 · {{ step.backup }}</p>
          </div>
        </section>
      </div>

      <div v-if="changed" class="flex flex-wrap gap-2.5 pt-2">
        <UiButton variant="primary" :loading="desk.state.busy" @click="save">保存修改</UiButton>
        <UiButton variant="secondary" :disabled="desk.state.busy" @click="choose(plan)">
          放弃修改
        </UiButton>
      </div>
      <UiButton
        v-else
        variant="primary"
        size="lg"
        block
        :disabled="desk.state.busy"
        @click="emit('prepare', plan)"
      >
        用这份教案安排课堂
      </UiButton>
    </UiCard>

    <UiCard v-else variant="accented" padding="lg" class="space-y-3 text-center lg:col-span-7">
      <img src="/telli.svg" width="120" height="120" alt="" class="mx-auto" />
      <h2 class="font-serif text-xl font-bold text-ink">把熟悉的生活讲给伙伴听</h2>
      <p class="mx-auto max-w-md text-sm text-ink-muted">
        选择年级和时长，生成六个环节的教案。开课前可以修改每一段引导语和备用提问。
      </p>
      <p class="rounded-xl bg-mint/60 px-4 py-2 text-xs font-semibold text-forest">
        热身 → 故事 → 词汇与故事 → 跟读 → 游戏与后测 → 作品与告别
      </p>
    </UiCard>
  </div>
</template>
