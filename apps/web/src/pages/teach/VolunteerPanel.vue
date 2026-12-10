<script setup lang="ts">
import { computed, onMounted, ref, onBeforeUnmount } from 'vue';
import BookStudio from './BookStudio.vue';
import { createLibrary } from './library';
const library = createLibrary();
const studio = ref<OrgSession>();
onBeforeUnmount(library.dispose);
import type { OrgConsent, OrgPlan, OrgSession } from '@telltale/contracts';
import type { Workspace } from './workspace';
import Classroom from './Classroom.vue';
import PlanBoard from './PlanBoard.vue';
import ConsentPanel from './ConsentPanel.vue';
import PhotoShelf from './PhotoShelf.vue';

const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
import ImpactPanel from './impact/ImpactPanel.vue';
import RecordPanel from './impact/RecordPanel.vue';
import ServicePanel from './impact/ServicePanel.vue';
const record = ref<OrgSession>();
const tabs = {
  prep: '准备教案',
  consent: '授权登记',
  schedule: '小组课堂',
  impact: '公益统计',
  service: '志愿服务',
  photos: '小组图库',
};
const tab = ref<keyof typeof tabs>('prep');
const ready = ref(false);
const dirty = ref(false);
const plans = ref<OrgPlan[]>([]);
const items = ref<OrgConsent[]>([]);
const sessions = ref<OrgSession[]>([]);
const active = ref<OrgSession | null>(null);
const activityId = ref('');
const pin = ref('');
const selected = ref('');
const plan = computed(() => plans.value.find((p) => p.planId === selected.value));
const roster = ref<string[]>([]);
const allowed = computed(() => items.value.filter((i) => i.purpose === 'learning' && i.granted));
const count = computed(() => Math.max(0, (plan.value?.size ?? 0) - roster.value.length));
const confirmCleanup = ref('');
function clearFields() {
  pin.value = activityId.value = selected.value = confirmCleanup.value = '';
  roster.value = [];
}
function lock(s: OrgSession) {
  state.locked = true;
  clearFields();
  plans.value = [];
  sessions.value = [];
  items.value = [];
  state.budget = null;
  state.issued = '';
  ready.value = false;
  active.value = s;
  window.scrollTo(0, 0);
}
async function reload() {
  const list = (await desk.request<{ sessions: OrgSession[] }>('sessions')).sessions;
  const running = list.find((s) => s.phase === 'learning' || s.phase === 'paused');
  if (running) {
    lock(running);
    return;
  }
  sessions.value = list;
  state.locked = false;
  active.value = null;
  const data = await desk.request<{ plans: OrgPlan[] }>('plans');
  plans.value = data.plans;
  items.value = (await desk.request<{ items: OrgConsent[] }>('consents')).items;
  clearFields();
  selected.value = plans.value[0]?.planId ?? '';
  ready.value = true;
  await desk.loadBudget();
}
onMounted(() => desk.run(reload));
function savePlan(p: OrgPlan) {
  plans.value = [p, ...plans.value.filter((v) => v.planId !== p.planId)];
  selected.value = p.planId;
  roster.value = [];
}
function updateConsent(c: OrgConsent) {
  items.value = items.value.filter((i) => i.learnerRef !== c.learnerRef || i.purpose !== c.purpose);
  if (c.granted) items.value.push(c);
  roster.value = [];
}
function go(next: typeof tab.value) {
  if (dirty.value || state.busy) return;
  tab.value = next;
  pin.value = state.notice = state.error = confirmCleanup.value = '';
  roster.value = [];
  window.scrollTo(0, 0);
}
function prepare(p: OrgPlan) {
  selected.value = p.planId;
  go('schedule');
}
function start() {
  const p = plan.value;
  if (!p) return;
  const data = {
    activityId: activityId.value,
    pin: pin.value,
    planId: p.planId,
    planVersion: p.version,
    learnerRefs: roster.value,
  };
  pin.value = '';
  void desk.run(async () => {
    const next = await desk.request<OrgSession>('start', data);
    show(next);
    state.notice = '课次已创建，核对后请由成人确认开课。';
    activityId.value = '';
    roster.value = [];
  });
}
function show(next: OrgSession) {
  if (next.phase === 'learning' || next.phase === 'paused') {
    lock(next);
    return;
  }
  sessions.value = [next, ...sessions.value.filter((s) => s.sessionId !== next.sessionId)].filter(
    (s) => s.phase !== 'cleaned',
  );
  confirmCleanup.value = '';
  if (active.value) {
    active.value = null;
    state.locked = false;
    state.notice = '已结课。请完成清理，再把设备交给下一组。';
    tab.value = 'schedule';
  }
  window.scrollTo(0, 0);
}
function advance(session: OrgSession, command: 'confirm' | 'clean') {
  void desk.run(async () => {
    const next = await desk.request<OrgSession>(
      'advance',
      { sessionId: session.sessionId, command },
      session.version,
    );
    show(next);
    if (command === 'clean') {
      library.clear(session.sessionId);
      state.notice = '课次已清理。请退出工作台后再交给下一组。';
      if (!ready.value) await reload();
    }
  });
}
</script>
<template>
  <Classroom
    v-if="active"
    :key="active.sessionId"
    :lesson="active"
    :library="library"
    :desk="desk"
    @updated="show"
  />
  <RecordPanel
    v-else-if="record"
    :key="record.sessionId"
    :lesson="record"
    :desk="desk"
    @back="
      record = undefined;
      state.notice = state.error = '';
    "
  />
  <BookStudio
    v-else-if="studio"
    :key="studio.sessionId"
    :lesson="studio"
    :desk="desk"
    :library="library"
    @back="
      studio = undefined;
      state.error = state.notice = '';
    "
  />
  <div v-else class="stack">
    <div class="between">
      <h1>
        {{
          tab === 'prep'
            ? '准备一节故事课'
            : tab === 'consent'
              ? '学习编号与授权'
              : tab === 'schedule'
                ? '安排小组课堂'
                : tabs[tab]
        }}
      </h1>
      <button :disabled="state.busy || dirty" @click="desk.run(reload)">重新读取</button>
    </div>
    <nav v-if="ready" class="tabs" aria-label="工作台">
      <button
        v-for="(label, id) in tabs"
        :key="id"
        :aria-pressed="tab === id"
        :disabled="state.busy || dirty"
        @click="go(id)"
      >
        {{ label }}
      </button>
    </nav>
    <PlanBoard
      v-if="ready && tab === 'prep'"
      :desk="desk"
      :plans="plans"
      @saved="savePlan"
      @dirty="dirty = $event"
      @prepare="prepare"
    />
    <ConsentPanel
      v-else-if="ready && tab === 'consent'"
      :desk="desk"
      :items="items"
      @updated="updateConsent"
    />
    <ImpactPanel v-else-if="ready && tab === 'impact'" :desk="desk" @record="record = $event" />
    <ServicePanel v-else-if="ready && tab === 'service'" :desk="desk" />
    <PhotoShelf v-else-if="ready && tab === 'photos'" :desk="desk" />
    <div v-else-if="tab === 'schedule'" class="desk">
      <form
        v-if="ready && plans.length"
        class="sheet stack"
        autocomplete="off"
        @submit.prevent="start"
      >
        <h2>新建小组课次</h2>
        <label
          >机构活动代号<input
            v-model.trim="activityId"
            name="activityId"
            required
            maxlength="32"
            pattern="[A-Za-z0-9_\-]{1,32}"
            placeholder="例如 winter-01"
        /></label>
        <small>使用同一场活动约定的代号，每组仅创建一次。</small>
        <label
          >本课教案<select v-model="selected" @change="roster = []">
            <option v-for="p in plans" :key="p.planId" :value="p.planId">
              {{ p.theme }} · {{ p.size }} 人 · {{ p.minutes }} 分钟 · 第 {{ p.version }} 版
            </option>
          </select></label
        >
        <fieldset v-if="allowed.length">
          <legend>本次到场的学习编号</legend>
          <label v-for="c in allowed" :key="c.learnerRef" class="option"
            ><input
              v-model="roster"
              type="checkbox"
              :value="c.learnerRef"
              :disabled="count === 0 && !roster.includes(c.learnerRef)"
            />{{ c.learnerRef }}</label
          >
        </fieldset>
        <p class="hint">
          {{ roster.length }} 人使用编号，{{ count }} 人不编号。未编号者仅计入人数。
        </p>
        <label
          >设置本课成人口令<input
            v-model="pin"
            type="password"
            name="pin"
            required
            inputmode="numeric"
            pattern="[0-9]{6}"
            maxlength="6"
            autocomplete="off"
            placeholder="六位数字"
        /></label>
        <small>请成人牢记口令，结课需要验证。不要使用生日或其他登录密码。</small>
        <button class="action" :disabled="state.busy || !plan">创建课次</button>
      </form>
      <section v-else-if="ready" class="sheet stack">
        <h2>先选一份教案</h2>
        <button @click="go('prep')">去备课</button>
      </section>
      <div :class="['stack', { wide: !ready }]">
        <p v-if="!sessions.length" class="hint">暂无需要处理的课次。</p>
        <article v-for="s in sessions" :key="s.sessionId" class="sheet stack accented">
          <div class="between">
            <h2>{{ s.activityId }} · {{ s.size }} 人</h2>
            <span class="ribbon">{{ s.phase === 'prepared' ? '待成人确认' : '已结课' }}</span>
          </div>
          <small
            >{{ s.groupId }} 组 · {{ s.minutes }} 分钟 · 教案第 {{ s.planVersion }} 版<br />课次
            {{ s.sessionId }}</small
          >
          <button
            :disabled="state.busy"
            @click="
              studio = s;
              state.notice = state.error = '';
            "
          >
            {{ s.phase === 'prepared' ? '制作本课绘本' : '绘本下载与打印' }}
          </button>
          <button v-if="s.phase === 'closed'" :disabled="state.busy" @click="record = s">
            课后与测评
          </button>
          <template v-if="s.phase === 'prepared'">
            <p>
              可先准备绘本，也可以只使用教案。确认开课后只能阅读已审核的版本，结课需验证成人口令。
            </p>
            <details>
              <summary>核对六个环节</summary>
              <div v-for="step in s.steps" :key="step.title" class="rule">
                <strong>{{ step.title }} · {{ step.minutes }} 分钟</strong>
                <p>{{ step.action }}</p>
                <p>{{ step.prompt }}</p>
                <p class="sub">{{ step.backup }}</p>
              </div>
            </details>
            <button class="action" :disabled="state.busy" @click="advance(s, 'confirm')">
              成人确认并开始上课
            </button>
          </template>
          <button
            v-if="confirmCleanup !== s.sessionId"
            :disabled="state.busy"
            @click="confirmCleanup = s.sessionId"
          >
            {{ s.phase === 'prepared' ? '取消本课' : '清理本课' }}
          </button>
          <div v-else class="hint stack">
            <p>清理后不能再打开本课。已结课的摘要仍会保留。</p>
            <div class="flex">
              <button @click="confirmCleanup = ''">返回</button
              ><button class="danger" :disabled="state.busy" @click="advance(s, 'clean')">
                确认清理
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
