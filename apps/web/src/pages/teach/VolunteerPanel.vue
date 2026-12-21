<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { OrgConsent, OrgPlan, OrgSession } from '@telltale/contracts';
import WorkspaceShell, { type WorkspaceNavItem } from '../../layouts/WorkspaceShell.vue';
import {
  UiBadge,
  UiButton,
  UiCard,
  UiEmptyState,
  UiField,
  UiIcon,
  UiStepper,
  UiTabs,
} from '../../ui';
import BookStudio from './BookStudio.vue';
import Classroom from './Classroom.vue';
import ConsentPanel from './ConsentPanel.vue';
import ImpactPanel from './impact/ImpactPanel.vue';
import RecordPanel from './impact/RecordPanel.vue';
import ServicePanel from './impact/ServicePanel.vue';
import { createLibrary } from './library';
import PhotoShelf from './PhotoShelf.vue';
import PlanBoard from './PlanBoard.vue';
import type { Workspace } from './workspace';

const { desk } = defineProps<{ desk: Workspace }>();
const emit = defineEmits<{ signOut: [] }>();
const state = desk.state;
const library = createLibrary();
onBeforeUnmount(library.dispose);

const section = ref<'today' | 'assets' | 'impact'>('today');
const assetTab = ref<'prep' | 'consent' | 'photos'>('prep');
const impactTab = ref<'stats' | 'service'>('stats');
const showCreateForm = ref(false);

const ready = ref(false);
const dirty = ref(false);
const plans = ref<OrgPlan[]>([]);
const items = ref<OrgConsent[]>([]);
const sessions = ref<OrgSession[]>([]);
const active = ref<OrgSession | null>(null);
const studio = ref<OrgSession>();
const record = ref<OrgSession>();

const activityId = ref('');
const pin = ref('');
const selected = ref('');
const roster = ref<string[]>([]);
const confirmCleanup = ref('');

const plan = computed(() => plans.value.find((p) => p.planId === selected.value));
const allowed = computed(() => items.value.filter((i) => i.purpose === 'learning' && i.granted));
const count = computed(() => Math.max(0, (plan.value?.size ?? 0) - roster.value.length));

const navItems = computed<WorkspaceNavItem[]>(() => [
  { id: 'today', label: '今日课堂', icon: 'book', badge: sessions.value.length || undefined },
  { id: 'assets', label: '教案与素材库', icon: 'folder' },
  { id: 'impact', label: '公益与服务', icon: 'chart' },
]);

const assetTabs = [
  { id: 'prep', label: '教案库' },
  { id: 'consent', label: '授权登记' },
  { id: 'photos', label: '小组图库' },
];
const impactTabs = [
  { id: 'stats', label: '本组公益统计' },
  { id: 'service', label: '志愿服务与反馈' },
];

function lessonSteps(s: OrgSession) {
  return [
    { id: 'plan', title: '备课建课', done: true },
    { id: 'book', title: '制作绘本', done: s.phase === 'closed' },
    { id: 'class', title: '锁定上课', done: s.phase === 'closed' },
    { id: 'record', title: '课后记录', done: false },
  ];
}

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
  showCreateForm.value = list.length === 0 && plans.value.length > 0;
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

function goSection(next: string) {
  if (dirty.value || state.busy) return;
  section.value = next as typeof section.value;
  studio.value = record.value = undefined;
  pin.value = state.notice = state.error = confirmCleanup.value = '';
  roster.value = [];
  window.scrollTo(0, 0);
}

function prepare(p: OrgPlan) {
  selected.value = p.planId;
  section.value = 'today';
  showCreateForm.value = true;
  pin.value = state.notice = state.error = '';
  window.scrollTo(0, 0);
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
    showCreateForm.value = false;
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
    section.value = 'today';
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
  <WorkspaceShell
    :nav-items="navItems"
    :active-nav="section"
    :org-label="state.member?.orgId ?? ''"
    :role-label="(state.member?.groupId ?? '') + ' 组'"
    :locked="state.locked"
    :busy="state.busy"
    :error="state.error"
    :notice="state.notice"
    @select="goSection"
    @sign-out="emit('signOut')"
  >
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

    <!-- Section 1: Today's Classes -->
    <section v-else-if="section === 'today'" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">今日课堂</h1>
          <p class="mt-0.5 text-sm text-ink-muted">按 4 步流水线完成备课、绘本、上课与课后记录。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="desk.run(reload)">
            <UiIcon name="refresh" :size="15" />
            <span>重新读取</span>
          </UiButton>
          <UiButton
            v-if="ready && plans.length"
            variant="primary"
            size="sm"
            @click="showCreateForm = !showCreateForm"
          >
            <UiIcon name="plus" :size="15" />
            <span>{{ showCreateForm ? '收起新建表单' : '新建小组课次' }}</span>
          </UiButton>
        </div>
      </div>

      <!-- Create Session Form -->
      <UiCard
        v-if="ready && plans.length && showCreateForm"
        variant="accented"
        padding="lg"
        as="article"
        class="space-y-4"
      >
        <h2 class="text-lg font-bold text-ink">新建小组课次</h2>
        <form class="space-y-4" autocomplete="off" @submit.prevent="start">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <UiField
              label="机构活动代号"
              for-id="activity-id"
              hint="使用同一场活动约定的代号，每组仅创建一次。"
              required
            >
              <input
                id="activity-id"
                v-model.trim="activityId"
                name="activityId"
                required
                maxlength="32"
                pattern="[A-Za-z0-9_\-]{1,32}"
                placeholder="例如 winter-01"
                class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
              />
            </UiField>
            <UiField
              label="设置本课成人口令"
              for-id="session-pin"
              hint="请牢记六位数字口令，结课需要验证。"
              required
            >
              <input
                id="session-pin"
                v-model="pin"
                type="password"
                name="pin"
                required
                inputmode="numeric"
                pattern="[0-9]{6}"
                maxlength="6"
                autocomplete="off"
                placeholder="六位数字"
                class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm tracking-widest text-ink"
              />
            </UiField>
          </div>

          <UiField label="本课教案" for-id="session-plan" required>
            <select
              id="session-plan"
              v-model="selected"
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
              @change="roster = []"
            >
              <option v-for="p in plans" :key="p.planId" :value="p.planId">
                {{ p.theme }} · {{ p.size }} 人 · {{ p.minutes }} 分钟 · 第 {{ p.version }} 版
              </option>
            </select>
          </UiField>

          <fieldset
            v-if="allowed.length"
            class="space-y-2 rounded-xl border border-border bg-paper p-3.5"
          >
            <legend class="px-1 text-xs font-bold text-ink-muted">本次到场的学习编号</legend>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="c in allowed"
                :key="c.learnerRef"
                :class="[
                  'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold',
                  roster.includes(c.learnerRef)
                    ? 'border-forest bg-mint text-ink'
                    : 'border-border bg-surface text-ink-muted',
                ]"
              >
                <input
                  v-model="roster"
                  type="checkbox"
                  :value="c.learnerRef"
                  :disabled="count === 0 && !roster.includes(c.learnerRef)"
                  class="h-3.5 w-3.5 accent-forest"
                />
                <span>{{ c.learnerRef }}</span>
              </label>
            </div>
          </fieldset>

          <p class="rounded-xl bg-mint/70 px-3.5 py-2 text-xs font-medium text-ink">
            {{ roster.length }} 人使用编号，{{ count }} 人不编号。未编号者仅计入人数。
          </p>

          <div class="flex flex-wrap justify-end gap-2.5">
            <UiButton v-if="sessions.length" variant="secondary" @click="showCreateForm = false">
              取消
            </UiButton>
            <UiButton type="submit" variant="primary" :loading="state.busy" :disabled="!plan">
              创建课次
            </UiButton>
          </div>
        </form>
      </UiCard>

      <!-- Empty State -->
      <UiEmptyState
        v-if="ready && !plans.length && !sessions.length"
        title="先准备第一份教案"
        description="进入教案库生成 20–30 分钟分环节教案，即可回到这里开班上课。"
      >
        <template #actions>
          <UiButton
            variant="primary"
            @click="
              section = 'assets';
              assetTab = 'prep';
            "
          >
            去教案库备课
          </UiButton>
        </template>
      </UiEmptyState>

      <!-- Session Cards with 4-step Pipeline -->
      <div class="space-y-4">
        <UiCard
          v-for="s in sessions"
          :key="s.sessionId"
          variant="default"
          padding="lg"
          as="article"
          class="space-y-4"
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-serif text-xl font-bold text-ink">
                  {{ s.activityId }} · {{ s.size }} 人
                </h2>
                <UiBadge :tone="s.phase === 'prepared' ? 'warm' : 'mint'" dot>
                  {{ s.phase === 'prepared' ? '待成人确认' : '已结课' }}
                </UiBadge>
              </div>
              <p class="mt-1 text-xs text-ink-muted">
                {{ s.groupId }} 组 · {{ s.minutes }} 分钟 · 教案第 {{ s.planVersion }} 版 · 课次
                {{ s.sessionId }}
              </p>
            </div>
          </div>

          <UiStepper
            :steps="lessonSteps(s)"
            :current="s.phase === 'prepared' ? 'book' : 'record'"
            aria-label="课次进度"
          />

          <div class="flex flex-wrap items-center gap-2.5">
            <template v-if="s.phase === 'prepared'">
              <UiButton
                variant="primary"
                :disabled="state.busy"
                @click="
                  studio = s;
                  state.notice = state.error = '';
                "
              >
                <UiIcon name="book" :size="16" />
                <span>制作本课绘本</span>
              </UiButton>
              <UiButton variant="warm" :disabled="state.busy" @click="advance(s, 'confirm')">
                <UiIcon name="lock" :size="16" />
                <span>成人确认并开始上课</span>
              </UiButton>
            </template>
            <template v-else>
              <UiButton variant="primary" :disabled="state.busy" @click="record = s">
                <UiIcon name="check" :size="16" />
                <span>课后与测评</span>
              </UiButton>
              <UiButton
                variant="secondary"
                :disabled="state.busy"
                @click="
                  studio = s;
                  state.notice = state.error = '';
                "
              >
                <UiIcon name="download" :size="16" />
                <span>绘本下载与打印</span>
              </UiButton>
            </template>

            <UiButton
              v-if="confirmCleanup !== s.sessionId"
              variant="ghost"
              size="sm"
              :disabled="state.busy"
              class="ml-auto"
              @click="confirmCleanup = s.sessionId"
            >
              {{ s.phase === 'prepared' ? '取消本课' : '清理本课' }}
            </UiButton>
          </div>

          <div
            v-if="confirmCleanup === s.sessionId"
            class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <span>清理后不能再打开本课。已结课的摘要仍会保留。</span>
            <div class="flex gap-2">
              <UiButton variant="secondary" size="sm" @click="confirmCleanup = ''">返回</UiButton>
              <UiButton
                variant="danger"
                size="sm"
                :disabled="state.busy"
                @click="advance(s, 'clean')"
              >
                确认清理
              </UiButton>
            </div>
          </div>

          <details
            v-if="s.phase === 'prepared'"
            class="rounded-xl border border-border bg-paper p-3.5 text-sm"
          >
            <summary class="cursor-pointer font-semibold text-forest">核对六个环节</summary>
            <div class="mt-3 space-y-3">
              <div
                v-for="step in s.steps"
                :key="step.title"
                class="border-t border-border pt-2.5 first:border-t-0 first:pt-0"
              >
                <strong class="text-ink">{{ step.title }} · {{ step.minutes }} 分钟</strong>
                <p class="mt-0.5 text-ink-muted">{{ step.action }}</p>
                <p class="text-ink">{{ step.prompt }}</p>
                <p class="text-xs text-ink-muted">备用：{{ step.backup }}</p>
              </div>
            </div>
          </details>
        </UiCard>
      </div>
    </section>

    <!-- Section 2: Plans & Assets -->
    <section v-else-if="section === 'assets'" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">教案与素材库</h1>
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="state.busy || dirty"
          @click="desk.run(reload)"
        >
          <UiIcon name="refresh" :size="15" />
          <span>重新读取</span>
        </UiButton>
      </div>
      <UiTabs
        :model-value="assetTab"
        :items="assetTabs"
        aria-label="教案与素材"
        @update:model-value="
          (id) => {
            if (!dirty && !state.busy) assetTab = id as typeof assetTab;
          }
        "
      />
      <PlanBoard
        v-if="ready && assetTab === 'prep'"
        :desk="desk"
        :plans="plans"
        @saved="savePlan"
        @dirty="dirty = $event"
        @prepare="prepare"
      />
      <ConsentPanel
        v-else-if="ready && assetTab === 'consent'"
        :desk="desk"
        :items="items"
        @updated="updateConsent"
      />
      <PhotoShelf v-else-if="ready && assetTab === 'photos'" :desk="desk" />
    </section>

    <!-- Section 3: Impact & Service -->
    <section v-else class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">公益与服务</h1>
      </div>
      <UiTabs
        :model-value="impactTab"
        :items="impactTabs"
        aria-label="公益与服务"
        @update:model-value="(id) => (impactTab = id as typeof impactTab)"
      />
      <ImpactPanel v-if="ready && impactTab === 'stats'" :desk="desk" @record="record = $event" />
      <ServicePanel v-else-if="ready && impactTab === 'service'" :desk="desk" />
    </section>
  </WorkspaceShell>
</template>
