<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { OrgPlan, OrgPlanInput, OrgStep } from '@telltale/contracts';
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
  <div class="desk">
    <div class="stack">
      <form class="sheet stack" @submit.prevent="create">
        <h2>小组安排</h2>
        <div class="twin">
          <label class="wide"
            >故事主题<input
              id="theme"
              v-model.trim="input.theme"
              required
              maxlength="24"
              :disabled="desk.state.busy"
          /></label>
          <small class="wide">只写主题，请勿填写孩子的个人信息。</small>
          <label
            >年级<select v-model.number="input.grade">
              <option v-for="(grade, i) in grades" :key="grade" :value="i + 1">
                {{ grade }}年级
              </option>
            </select></label
          >
          <label
            >小组人数<select v-model.number="input.size">
              <option v-for="n in [3, 4, 5]" :key="n" :value="n">{{ n }} 人</option>
            </select></label
          >
          <label
            >英语起点<select v-model="input.level">
              <option>英语起步</option>
              <option>能读短句</option>
              <option>能讲故事</option>
            </select></label
          >
          <label
            >上课时长<select id="minutes" v-model.number="input.minutes">
              <option v-for="n in [20, 25, 30]" :key="n" :value="n">{{ n }} 分钟</option>
            </select></label
          >
        </div>
        <label class="option"
          ><input v-model="usingAi" type="checkbox" />尝试 DeepSeek 智能备课</label
        >
        <p v-if="usingAi" class="hint">
          确认后仅发送上方五项信息。未核价、额度不足或请求失败时使用预置教案。
        </p>
        <button class="action" :disabled="changed || desk.state.busy">
          {{ usingAi ? '确认并生成智能教案' : '生成预置教案' }}
        </button>
      </form>
      <section v-if="plans.length" class="sheet stack">
        <h2>已保存的教案</h2>
        <button
          v-for="p in plans"
          :key="p.planId"
          :aria-pressed="p.planId === plan?.planId"
          :disabled="changed || desk.state.busy"
          @click="choose(p)"
        >
          {{ p.theme }} · {{ p.minutes }} 分钟 · 第 {{ p.version }} 版
        </button>
      </section>
      <BudgetPanel :desk="desk" />
    </div>
    <article v-if="plan" class="sheet accented stack">
      <div>
        <div class="between">
          <h2 class="book-heading">{{ plan.theme }}</h2>
          <strong class="ribbon">{{ plan.minutes }} 分钟</strong>
        </div>
        <p class="sub">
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
      <p v-if="changed" class="hint">有未保存的修改。请先保存或放弃修改，再切换教案和开课。</p>
      <section v-for="(step, index) in draft" :key="index" class="rule">
        <div class="between">
          <h3>
            <span class="minutes">{{ step.minutes }} 分钟</span> {{ step.title }}
          </h3>
          <button
            :disabled="desk.state.busy"
            :aria-expanded="selected === index"
            @click="selected = selected === index ? -1 : index"
          >
            {{ selected === index ? '收起' : '编辑' + step.title }}
          </button>
        </div>
        <div v-if="selected === index" class="stack">
          <label v-for="(title, key) in fields" :key="key"
            >{{ title
            }}<textarea v-model="step[key]" :disabled="desk.state.busy" rows="2" maxlength="120" />
          </label>
        </div>
        <template v-else
          ><p>{{ step.action }}</p>
          <p class="sub">引导语 · {{ step.prompt }}</p>
          <p class="sub">备用提问 · {{ step.backup }}</p></template
        >
      </section>
      <div v-if="changed" class="flex">
        <button class="action" :disabled="desk.state.busy" @click="save">保存修改</button
        ><button :disabled="desk.state.busy" @click="choose(plan)">放弃修改</button>
      </div>
      <button v-else class="action" :disabled="desk.state.busy" @click="emit('prepare', plan)">
        用这份教案安排课堂
      </button>
    </article>
    <section v-else class="sheet accented stack">
      <h2 class="book-heading">把熟悉的生活讲给伙伴听</h2>
      <p>选择年级和时长，生成六个环节的教案。开课前可以修改每一段引导语和备用提问。</p>
      <p class="hint">热身 → 故事 → 词汇与故事 → 跟读 → 游戏与后测 → 作品与告别</p>
      <img src="/telli.svg" width="155" height="155" alt="" />
    </section>
  </div>
</template>
<style scoped>
.minutes {
  display: inline-block;
  min-width: 4.5em;
  color: var(--forest);
}
section img {
  margin: auto;
}
</style>
