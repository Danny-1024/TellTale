<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ImpactCard, ImpactNote, OrgSession } from '@telltale/contracts';
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiField,
  UiIcon,
  UiSegmented,
  UiTabs,
} from '../../../ui';
import type { Workspace } from '../workspace';
import { choices, observed } from './cards';
import PersonalPanel from './PersonalPanel.vue';
import ScoreSheets from './ScoreSheets.vue';

const { desk, lesson } = defineProps<{ desk: Workspace; lesson: OrgSession }>();
const emit = defineEmits<{ back: [] }>();
const state = desk.state;
const card = ref<ImpactCard>();
const note = ref<ImpactNote>();
const original = ref('');
const reason = ref('');
const receipt = ref('');
const tab = ref<'note' | 'scores' | 'report'>('note');
const exit = ref<'back' | 'reload'>();
const scoresDirty = ref(false);
const dirty = computed(
  () => scoresDirty.value || (JSON.stringify(note.value) !== original.value && !!note.value),
);
const sessionId = lesson.sessionId;
let opened = 0;

const shanghai = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'short',
  timeStyle: 'short',
});

const tabs = [
  { id: 'note', label: '一分钟回顾' },
  { id: 'scores', label: '五词独立测评' },
  { id: 'report', label: '报告与纪念页' },
];

const choiceOptions = Object.entries(choices).map(([value, label]) => ({ value, label }));

function receive(data: ImpactCard) {
  card.value = data;
  note.value = data.note
    ? { ...data.note, observations: [...data.note.observations] }
    : {
        size: lesson.size,
        mode: 'standard',
        early: false,
        issue: '',
        observations: observed.map(() => 'unknown' as const),
        stories: 0,
        works: 0,
        paper: false,
        minutes: Math.min(180, Math.ceil(lesson.elapsedMs / 60000)),
      };
  original.value = JSON.stringify(note.value);
  reason.value = '';
  opened = performance.now();
}

function refresh() {
  receipt.value = '';
  exit.value = undefined;
  scoresDirty.value = false;
  card.value = undefined;
  note.value = undefined;
  void desk.run(async () => receive(await desk.request<ImpactCard>('impact-card', { sessionId })));
}

onMounted(() => {
  if (!state.busy) refresh();
  else {
    watch(
      () => state.busy,
      (busy) => {
        if (!busy) refresh();
      },
      { once: true },
    );
  }
});

function leave(action: 'back' | 'reload', discard = false) {
  if (!discard && dirty.value) {
    exit.value = action;
    return;
  }
  if (action === 'back') emit('back');
  else refresh();
}

function save() {
  const draft = note.value;
  const previous = card.value;
  if (!draft || !previous) return;
  const elapsed = performance.now() - opened;
  receipt.value = '';
  void desk.run(async () => {
    if (draft.early && !draft.issue.trim()) throw new Error('请写明提前结束的原因。');
    if (previous.note && JSON.stringify(draft) !== original.value && !reason.value.trim()) {
      throw new Error('更正前请填写理由。');
    }
    const data = await desk.request<ImpactCard>(
      'impact-note',
      { sessionId, note: draft, reason: reason.value },
      previous.version,
    );
    const time = ((performance.now() - opened) / 1000).toFixed(1);
    receive(data);
    receipt.value =
      data.version === previous.version
        ? '与已保存的回顾相同，未重复登记。'
        : previous.note
          ? '已保存更正。'
          : draft.paper
            ? '纸表补录已保存。'
            : '已保存课后回顾。预填至提交 ' +
              (elapsed / 1000).toFixed(1) +
              ' 秒，收到回执共 ' +
              time +
              ' 秒。';
  });
}

function receivedScores(next: ImpactCard) {
  card.value = next;
  scoresDirty.value = false;
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <UiBadge tone="warm" dot>{{ lesson.activityId }} · {{ lesson.groupId }} 组</UiBadge>
        <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">课后记录</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="leave('reload')">
          <UiIcon name="refresh" :size="15" />
          <span>重新读取</span>
        </UiButton>
        <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="leave('back')">
          <UiIcon name="chevron-left" :size="15" />
          <span>返回课堂列表</span>
        </UiButton>
      </div>
    </div>

    <UiAlert v-if="exit" tone="warning">
      有未保存的内容，离开后将丢失。
      <template #actions>
        <UiButton variant="secondary" size="sm" @click="exit = undefined">继续填写</UiButton>
        <UiButton variant="danger" size="sm" @click="leave(exit, true)">放弃未保存的内容</UiButton>
      </template>
    </UiAlert>

    <template v-if="card && note">
      <UiTabs
        :model-value="tab"
        :items="tabs"
        aria-label="课后记录"
        @update:model-value="
          (id) => {
            if (id === 'report' && dirty) return;
            tab = id as typeof tab;
          }
        "
      />

      <PersonalPanel v-if="tab === 'report'" :card="card" :desk="desk" />

      <div v-show="tab === 'note'" class="space-y-5">
        <!-- Quick KPI Strip -->
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-2xl border border-border bg-mint/60 px-4 py-3 text-center">
            <span class="block text-xs text-ink-muted">开课人数</span>
            <strong class="font-serif text-2xl font-bold text-ink tabular-nums">{{
              lesson.size
            }}</strong>
          </div>
          <div class="rounded-2xl border border-border bg-mint/60 px-4 py-3 text-center">
            <span class="block text-xs text-ink-muted">有效编号</span>
            <strong class="font-serif text-2xl font-bold text-ink tabular-nums">{{
              card.rows.length
            }}</strong>
          </div>
          <div class="rounded-2xl border border-border bg-terracotta-soft px-4 py-3 text-center">
            <span class="block text-xs text-ink-muted">合作游戏</span>
            <strong class="font-serif text-2xl font-bold text-terracotta-deep tabular-nums">
              {{ card.games }}<span class="text-xs font-semibold"> 题</span>
            </strong>
          </div>
        </div>

        <UiCard variant="accented" padding="lg">
          <form class="space-y-5" autocomplete="off" @submit.prevent="save" @input="receipt = ''">
            <fieldset class="space-y-5 border-0 p-0" :disabled="state.busy">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <legend class="font-serif text-xl font-bold text-ink">30 秒快点回顾</legend>
                <UiBadge :tone="card.source === 'test' ? 'warm' : 'mint'">
                  {{ card.source === 'test' ? '测试课 · 不计入试点' : '试点课' }}
                </UiBadge>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <UiField label="实到人数" required>
                  <input
                    v-model.number="note.size"
                    type="number"
                    :min="Math.max(1, card.rows.length)"
                    max="5"
                    required
                    class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm tabular-nums"
                  />
                </UiField>
                <UiField label="服务分钟数" required>
                  <input
                    v-model.number="note.minutes"
                    type="number"
                    min="0"
                    max="180"
                    required
                    class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm tabular-nums"
                  />
                </UiField>
              </div>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <span class="block text-xs font-semibold text-ink-muted">课程类型</span>
                  <UiSegmented
                    :model-value="note.mode"
                    :options="[
                      { value: 'standard', label: '普通课' },
                      { value: 'personal', label: '个人故事课' },
                    ]"
                    aria-label="课程类型"
                    full-width
                    @update:model-value="(v) => (note!.mode = v as 'standard' | 'personal')"
                  />
                </div>
                <div class="space-y-1.5">
                  <span class="block text-xs font-semibold text-ink-muted">结束情况</span>
                  <UiSegmented
                    :model-value="note.early"
                    :options="[
                      { value: false, label: '正常结束' },
                      { value: true, label: '提前结束' },
                    ]"
                    aria-label="结束情况"
                    full-width
                    @update:model-value="(v) => (note!.early = Boolean(v))"
                  />
                </div>
              </div>

              <!-- Quick observation chips -->
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div v-for="(name, i) in observed" :key="name" class="space-y-1.5">
                  <span class="block text-xs font-semibold text-ink-muted">{{ name }}</span>
                  <UiSegmented
                    :model-value="note.observations[i] ?? 'unknown'"
                    :options="choiceOptions"
                    :aria-label="name"
                    full-width
                    @update:model-value="
                      (v) => (note!.observations[i] = v as ImpactNote['observations'][number])
                    "
                  />
                </div>
              </div>

              <!-- Creation toggle chips -->
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  :class="[
                    'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 text-sm font-semibold transition-colors',
                    note.stories === 1
                      ? 'border-forest bg-mint text-ink'
                      : 'border-border bg-paper text-ink-muted',
                  ]"
                >
                  <input
                    v-model="note.stories"
                    type="checkbox"
                    :true-value="1"
                    :false-value="0"
                    class="h-4 w-4 accent-forest"
                  />
                  <span>本课成功创作新故事</span>
                </label>
                <label
                  :class="[
                    'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 text-sm font-semibold transition-colors',
                    note.works === 1
                      ? 'border-forest bg-mint text-ink'
                      : 'border-border bg-paper text-ink-muted',
                  ]"
                >
                  <input
                    v-model="note.works"
                    type="checkbox"
                    :true-value="1"
                    :false-value="0"
                    class="h-4 w-4 accent-forest"
                  />
                  <span>本课完成新绘本</span>
                </label>
              </div>

              <UiField v-if="note.early" label="提前结束原因" required>
                <input
                  v-model.trim="note.issue"
                  placeholder="如设备断电，请勿填写个人信息"
                  maxlength="60"
                  required
                  class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
                />
              </UiField>

              <UiField v-if="card.note" label="回顾更正理由">
                <input
                  v-model.trim="reason"
                  maxlength="60"
                  placeholder="只填写更正原因"
                  class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
                />
              </UiField>

              <details class="rounded-xl border border-border bg-paper px-4 py-3 text-sm">
                <summary class="cursor-pointer font-semibold text-ink-muted">
                  异常备注与纸表补录（可选）
                </summary>
                <div class="mt-3 space-y-3">
                  <UiField v-if="!note.early" label="异常情况（选填）">
                    <input
                      v-model.trim="note.issue"
                      placeholder="如设备断电，请勿填写个人信息"
                      maxlength="60"
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    />
                  </UiField>
                  <label
                    class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink"
                  >
                    <input v-model="note.paper" type="checkbox" class="h-4 w-4 accent-forest" />
                    <span>本次回顾为纸表补录</span>
                  </label>
                </div>
              </details>

              <UiButton type="submit" variant="primary" size="lg" block :loading="state.busy">
                {{ card.note ? '保存回顾更正' : '保存课后回顾' }}
              </UiButton>

              <UiAlert v-if="receipt" tone="success">{{ receipt }}</UiAlert>
            </fieldset>
          </form>
        </UiCard>
      </div>

      <ScoreSheets
        v-show="tab === 'scores'"
        :card="card"
        :desk="desk"
        @saved="receivedScores"
        @dirty="scoresDirty = $event"
      />

      <details
        v-if="card.history.length"
        class="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-ink-muted"
      >
        <summary class="cursor-pointer font-semibold text-ink">
          登记与更正记录 · 第 {{ card.version }} 版
        </summary>
        <div class="mt-2 space-y-1">
          <p v-for="h in card.history" :key="h.version">
            第 {{ h.version }} 版 · {{ shanghai.format(h.at) }} · {{ h.reason || '首次登记' }}
          </p>
        </div>
      </details>
    </template>
  </section>
</template>
