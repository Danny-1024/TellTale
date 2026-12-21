<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiBadge, UiButton, UiCard, UiField, UiIcon } from '../../../ui';
import type { Workspace } from '../workspace';

const { desk } = defineProps<{ desk: Workspace }>();
const state = desk.state;
const admin = computed(() => state.member?.role === 'admin');
type Person = { memberId: string; groupId: string };
type Lesson = {
  id: string;
  activity: string;
  owner: string;
  groupId: string;
  start: number;
  end: number;
};
const reporters = { volunteer: '志愿者', child: '孩子', partner: '合作机构' };
const practices = { absent: '未参加实操', retry: '需要再练习', passed: '实操通过' };
type Feedback = {
  id: string;
  sessionId: string;
  origin: keyof typeof reporters;
  text: string;
  analysis: string | null;
  release: string | null;
  changed: number | null;
  retest: string | null;
  result: string | null;
  version: number;
};
type Records = {
  source: 'pilot' | 'test';
  volunteers: Person[];
  lessons: Lesson[];
  training: (Person & {
    minutes: number;
    ended: number;
    practice: keyof typeof practices;
    role: string;
  })[];
  independent: { sessionId: string }[];
  feedback: Feedback[];
};

const records = ref<Records>();
const trainee = ref('');
const time = ref('');
const minutes = ref<number>();
const role = ref('');
const practice = ref('');
const attended = ref(false);
const session = ref('');
const from = ref('');
const text = ref('');
const solo = ref('');
const confirmed = ref(false);
const active = ref('');
const analysis = ref('');
const release = ref('');
const retest = ref('');
const result = ref('');

const uniqueTraining = computed(
  () => new Set(records.value?.training.filter((t) => t.minutes >= 45).map((t) => t.memberId)).size,
);
const soloLessons = computed(
  () =>
    records.value?.lessons.filter(
      (l) =>
        !records.value!.independent.some((r) => r.sessionId === l.id) &&
        records.value!.training.some(
          (t) =>
            t.memberId === l.owner &&
            t.ended <= l.start &&
            t.minutes >= 45 &&
            t.practice === 'passed',
        ),
    ) ?? [],
);

const when = (ms: number) =>
  new Date(ms).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
function label(l: Lesson) {
  return l.activity + ' · ' + l.groupId + ' 组 · ' + when(l.end);
}
function find(id: string) {
  return records.value?.lessons.find((l) => l.id === id);
}
function caption(id: string) {
  const s = find(id);
  return s ? label(s) : '课次暂不可见';
}
function candidates(f: Feedback) {
  const source = find(f.sessionId);
  return (
    records.value?.lessons.filter(
      (s) =>
        s.groupId === source?.groupId &&
        s.activity !== source.activity &&
        s.start > (f.changed ?? Infinity),
    ) ?? []
  );
}
function select(id = '') {
  active.value = id;
  analysis.value = release.value = retest.value = result.value = '';
}
async function refresh() {
  records.value = await desk.request<Records>('service-list');
  select();
}
function submit(action: string, data: object, version = 0) {
  void desk.run(async () => {
    await desk.request('service-' + action, data, version);
    if (action === 'train') {
      trainee.value = time.value = role.value = practice.value = '';
      minutes.value = undefined;
      attended.value = false;
    }
    if (action === 'feedback') session.value = from.value = text.value = '';
    if (action === 'independent') {
      solo.value = '';
      confirmed.value = false;
    }
    await refresh();
    state.notice = '已核对并更新服务记录。';
  });
}
function register() {
  if (!attended.value) return;
  submit('train', {
    memberId: trainee.value,
    ended: Date.parse(time.value + '+08:00'),
    minutes: minutes.value,
    role: role.value,
    practice: practice.value,
    attended: true,
  });
}
</script>

<template>
  <UiCard variant="default" padding="lg" class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-xl font-bold text-ink">志愿者服务与改版</h2>
        <p class="mt-0.5 text-xs text-ink-muted">培训、独立授课和反馈分别登记。</p>
      </div>
      <UiButton variant="secondary" size="sm" :disabled="state.busy" @click="desk.run(refresh)">
        <UiIcon name="refresh" :size="15" />
        <span>{{ records ? '刷新服务记录' : '读取服务记录' }}</span>
      </UiButton>
    </div>

    <template v-if="records">
      <div class="flex flex-wrap gap-2">
        <UiBadge :tone="records.source === 'test' ? 'warm' : 'mint'" dot>
          {{ records.source === 'test' ? '测试环境 · 不计入试点' : '试点环境' }}
        </UiBadge>
        <UiBadge tone="neutral">45 分钟培训 {{ uniqueTraining }} 人</UiBadge>
        <UiBadge tone="mint">独立授课 {{ records.independent.length }} 节</UiBadge>
        <UiBadge tone="neutral">反馈 {{ records.feedback.length }} 条</UiBadge>
      </div>

      <details class="rounded-2xl border border-border bg-paper p-4">
        <summary class="cursor-pointer text-sm font-bold text-ink">培训签到与独立授课</summary>
        <div class="mt-4 space-y-5">
          <form v-if="admin" class="space-y-3" @submit.prevent="register">
            <UiField label="志愿者" required>
              <select
                v-model="trainee"
                required
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
              >
                <option value="">选择在组成员</option>
                <option v-for="p in records.volunteers" :key="p.memberId" :value="p.memberId">
                  {{ p.groupId }} 组 · {{ p.memberId }}
                </option>
              </select>
            </UiField>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <UiField label="培训结束时间" required>
                <input
                  v-model="time"
                  type="datetime-local"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                />
              </UiField>
              <UiField label="实际出席分钟" required>
                <input
                  v-model.number="minutes"
                  type="number"
                  min="1"
                  max="240"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                />
              </UiField>
              <UiField label="培训角色" required>
                <select
                  v-model="role"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="">请选择</option>
                  <option value="lead">主带</option>
                  <option value="assistant">协助</option>
                </select>
              </UiField>
              <UiField label="模拟实操" required>
                <select
                  v-model="practice"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="">请选择</option>
                  <option v-for="(name, key) in practices" :key="key" :value="key">
                    {{ name }}
                  </option>
                </select>
              </UiField>
            </div>
            <label class="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input v-model="attended" type="checkbox" required class="h-4 w-4 accent-forest" />
              <span>已核对签到与实操记录</span>
            </label>
            <UiButton type="submit" variant="primary" size="sm" :disabled="state.busy || !attended">
              登记培训
            </UiButton>
          </form>

          <div v-if="records.training.length" class="space-y-1.5 text-xs text-ink-muted">
            <p v-for="t in records.training" :key="t.memberId + t.ended">
              {{ t.groupId }} 组 · {{ t.memberId.slice(0, 8) }} · {{ when(t.ended) }} ·
              {{ t.minutes }} 分钟 · {{ t.role === 'lead' ? '主带' : '协助' }} ·
              {{ practices[t.practice] }}
            </p>
          </div>
          <p v-else class="text-xs text-ink-muted">暂无培训记录。</p>

          <form
            v-if="admin"
            class="space-y-3 border-t border-border pt-4"
            @submit.prevent="submit('independent', { sessionId: solo, independent: confirmed })"
          >
            <UiField label="独立授课回执" required>
              <select
                v-model="solo"
                required
                class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                @change="confirmed = false"
              >
                <option value="">
                  {{ soloLessons.length ? '选择待核对课次' : '暂无符合条件的课次' }}
                </option>
                <option v-for="l in soloLessons" :key="l.id" :value="l.id">
                  {{ label(l) }} · {{ l.owner.slice(0, 8) }}
                </option>
              </select>
            </UiField>
            <label class="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input v-model="confirmed" required type="checkbox" class="h-4 w-4 accent-forest" />
              <span>已核对授课凭证，志愿者独立完成本课</span>
            </label>
            <UiButton
              type="submit"
              variant="secondary"
              size="sm"
              :disabled="state.busy || !solo || !confirmed"
            >
              确认独立授课
            </UiButton>
          </form>

          <div v-if="records.independent.length" class="space-y-1.5">
            <p
              v-for="r in records.independent"
              :key="r.sessionId"
              class="rounded-lg bg-mint/60 px-3 py-2 text-xs text-ink"
            >
              已确认 · {{ caption(r.sessionId) }}
            </p>
          </div>
        </div>
      </details>

      <details class="rounded-2xl border border-border bg-paper p-4">
        <summary class="cursor-pointer text-sm font-bold text-ink">课堂反馈与复验</summary>
        <div class="mt-4 space-y-4">
          <form
            class="space-y-3"
            @submit.prevent="submit('feedback', { sessionId: session, from, text })"
          >
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <UiField label="反馈课次" required>
                <select
                  v-model="session"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="">
                    {{ records.lessons.length ? '请选择已结束课次' : '尚未完成课次' }}
                  </option>
                  <option v-for="l in records.lessons" :key="l.id" :value="l.id">
                    {{ label(l) }}
                  </option>
                </select>
              </UiField>
              <UiField label="反馈来源" required>
                <select
                  v-model="from"
                  required
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="">请选择</option>
                  <option v-for="(name, key) in reporters" :key="key" :value="key">
                    {{ name }}
                  </option>
                </select>
              </UiField>
            </div>
            <UiField label="反馈原意" required>
              <textarea
                v-model.trim="text"
                required
                rows="2"
                minlength="5"
                maxlength="160"
                placeholder="只记录问题，不写姓名、编号、学校或联系方式。"
                class="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
              />
            </UiField>
            <UiButton type="submit" variant="primary" size="sm" :disabled="state.busy || !session">
              登记反馈
            </UiButton>
          </form>

          <div class="divide-y divide-border">
            <article
              v-for="item in records.feedback"
              :key="item.id"
              class="space-y-2.5 py-4 text-sm first:pt-2 last:pb-0"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs text-ink-muted">
                  {{ reporters[item.origin] }} · {{ caption(item.sessionId) }}
                </span>
                <UiBadge :tone="item.result ? 'mint' : item.analysis ? 'warm' : 'neutral'">
                  {{ item.result ? '已复验' : item.analysis ? '待验证' : '待分析' }}
                </UiBadge>
              </div>
              <p class="text-ink">{{ item.text }}</p>
              <p v-if="item.analysis" class="text-xs text-ink-muted">
                {{ item.release }} · {{ item.analysis }}
              </p>
              <p v-if="item.retest" class="rounded-lg bg-mint/60 px-3 py-2 text-xs text-ink">
                {{ caption(item.retest) }}<br />{{ item.result }}
              </p>
              <template v-else-if="admin">
                <UiButton
                  v-if="active !== item.id"
                  variant="secondary"
                  size="sm"
                  :disabled="state.busy"
                  @click="select(item.id)"
                >
                  {{ item.analysis ? '填写复验' : '登记改版' }}
                </UiButton>
                <form
                  v-else-if="!item.analysis"
                  class="space-y-2.5 rounded-xl border border-border bg-surface p-3"
                  @submit.prevent="
                    submit('change', { id: item.id, analysis, release }, item.version)
                  "
                >
                  <UiField label="问题判断和实际改动" required>
                    <textarea
                      v-model.trim="analysis"
                      required
                      minlength="5"
                      maxlength="160"
                      class="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                    />
                  </UiField>
                  <UiField label="变更版本或提交号" required>
                    <input
                      v-model.trim="release"
                      required
                      minlength="2"
                      maxlength="40"
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    />
                  </UiField>
                  <div class="flex gap-2">
                    <UiButton type="submit" variant="primary" size="sm" :disabled="state.busy">
                      保存改版
                    </UiButton>
                    <UiButton variant="secondary" size="sm" @click="select()">取消</UiButton>
                  </div>
                </form>
                <form
                  v-else
                  class="space-y-2.5 rounded-xl border border-border bg-surface p-3"
                  @submit.prevent="
                    submit('verify', { id: item.id, sessionId: retest, result }, item.version)
                  "
                >
                  <UiField label="改版后同组复验课次" required>
                    <select
                      v-model="retest"
                      required
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    >
                      <option value="">
                        {{ candidates(item).length ? '选择另一场活动' : '暂无符合条件的复验课次' }}
                      </option>
                      <option v-for="l in candidates(item)" :key="l.id" :value="l.id">
                        {{ label(l) }}
                      </option>
                    </select>
                  </UiField>
                  <UiField label="观察结果与局限" required>
                    <textarea
                      v-model.trim="result"
                      required
                      minlength="5"
                      maxlength="160"
                      placeholder="未改善也如实记录。"
                      class="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                    />
                  </UiField>
                  <div class="flex gap-2">
                    <UiButton
                      type="submit"
                      variant="primary"
                      size="sm"
                      :disabled="state.busy || !retest"
                    >
                      确认复验
                    </UiButton>
                    <UiButton variant="secondary" size="sm" @click="select()">取消</UiButton>
                  </div>
                </form>
              </template>
            </article>
          </div>
        </div>
      </details>
    </template>
  </UiCard>
</template>
