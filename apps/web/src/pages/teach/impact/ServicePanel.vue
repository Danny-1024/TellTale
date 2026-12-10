<script setup lang="ts">
import { computed, ref } from 'vue';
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
const trainee = ref(''),
  time = ref(''),
  minutes = ref<number>(),
  role = ref(''),
  practice = ref(''),
  attended = ref(false);
const session = ref(''),
  from = ref(''),
  text = ref(''),
  solo = ref(''),
  confirmed = ref(false);
const active = ref(''),
  analysis = ref(''),
  release = ref(''),
  retest = ref(''),
  result = ref('');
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
    if (action === 'feedback') {
      session.value = from.value = text.value = '';
    }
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
  <section class="sheet stack">
    <div class="between">
      <h2>志愿者服务与改版</h2>
      <button type="button" :disabled="state.busy" @click="desk.run(refresh)">
        {{ records ? '刷新服务记录' : '读取服务记录' }}
      </button>
    </div>
    <p v-if="!records" class="sub">培训、独立授课和反馈分别登记。仅在成人工作台查看。</p>
    <template v-else>
      <div class="hint">
        {{ records.source === 'test' ? '测试环境 · 不计入试点' : '试点环境' }} ·
        {{ admin ? '机构范围' : '本人记录' }}<br />完成 45 分钟培训 {{ uniqueTraining }} 人 ·
        已核对独立授课 {{ records.independent.length }} 节 · 反馈 {{ records.feedback.length }} 条
      </div>
      <details class="rule">
        <summary>培训签到与独立授课</summary>
        <div class="stack">
          <form v-if="admin" class="stack" @submit.prevent="register">
            <p>按上海时间登记现场回执。培训达到 45 分钟且实操通过，后续课次才可单独核实。</p>
            <label
              >志愿者<select v-model="trainee" required>
                <option value="">选择在组成员</option>
                <option v-for="p in records.volunteers" :key="p.memberId" :value="p.memberId">
                  {{ p.groupId }} 组 · {{ p.memberId }}
                </option>
              </select></label
            >
            <div class="twin">
              <label>培训结束时间<input v-model="time" type="datetime-local" required /></label>
              <label
                >实际出席分钟<input
                  v-model.number="minutes"
                  type="number"
                  min="1"
                  max="240"
                  required
              /></label>
              <label
                >培训角色<select v-model="role" required>
                  <option value="">请选择</option>
                  <option value="lead">主带</option>
                  <option value="assistant">协助</option>
                </select></label
              >
              <label
                >模拟实操<select v-model="practice" required>
                  <option value="">请选择</option>
                  <option v-for="(name, key) in practices" :key="key" :value="key">
                    {{ name }}
                  </option>
                </select></label
              >
            </div>
            <label class="option"
              ><input v-model="attended" type="checkbox" required />已核对签到与实操记录</label
            >
            <button class="action" :disabled="state.busy || !attended">登记培训</button>
          </form>
          <p v-for="t in records.training" :key="t.memberId + t.ended" class="sub">
            {{ t.groupId }} 组 · {{ t.memberId.slice(0, 8) }} · {{ when(t.ended) }} ·
            {{ t.minutes }} 分钟 · {{ t.role === 'lead' ? '主带' : '协助' }} ·
            {{ practices[t.practice] }}
          </p>
          <form
            v-if="admin"
            class="stack rule"
            @submit.prevent="submit('independent', { sessionId: solo, independent: confirmed })"
          >
            <label
              >独立授课回执<select v-model="solo" required @change="confirmed = false">
                <option value="">
                  {{ soloLessons.length ? '选择待核对课次' : '暂无符合条件的课次' }}
                </option>
                <option v-for="l in soloLessons" :key="l.id" :value="l.id">
                  {{ label(l) }} · {{ l.owner.slice(0, 8) }}
                </option>
              </select></label
            >
            <label class="option"
              ><input
                v-model="confirmed"
                required
                type="checkbox"
              />已核对授课凭证，志愿者独立完成本课</label
            >
            <button :disabled="state.busy || !solo || !confirmed">确认独立授课</button>
          </form>
          <p v-for="r in records.independent" :key="r.sessionId" class="hint">
            已确认 · {{ caption(r.sessionId) }}
          </p>
          <p v-if="!records.training.length" class="sub">暂无培训记录。</p>
        </div>
      </details>
      <details class="rule">
        <summary>课堂反馈与复验</summary>
        <form
          class="stack"
          @submit.prevent="submit('feedback', { sessionId: session, from, text })"
        >
          <label
            >反馈课次<select v-model="session" required>
              <option value="">
                {{ records.lessons.length ? '请选择已结束课次' : '尚未完成课次' }}
              </option>
              <option v-for="l in records.lessons" :key="l.id" :value="l.id">{{ label(l) }}</option>
            </select></label
          >
          <label
            >反馈来源<select v-model="from" required>
              <option value="">请选择</option>
              <option v-for="(name, key) in reporters" :key="key" :value="key">{{ name }}</option>
            </select></label
          >
          <label
            >反馈原意<textarea
              v-model.trim="text"
              required
              rows="2"
              minlength="5"
              maxlength="160"
              placeholder="只记录问题，不写姓名、编号、学校或联系方式。"
            />
          </label>
          <button class="action" :disabled="state.busy || !session">登记反馈</button>
        </form>
        <article v-for="item in records.feedback" :key="item.id" class="stack rule record">
          <div class="between">
            <span>{{ reporters[item.origin] }} · {{ caption(item.sessionId) }}</span
            ><strong class="ribbon">{{
              item.result ? '已复验' : item.analysis ? '待验证' : '待分析'
            }}</strong>
          </div>
          <p>{{ item.text }}</p>
          <p v-if="item.analysis">{{ item.release }} · {{ item.analysis }}</p>
          <p v-if="item.retest" class="hint">{{ caption(item.retest) }}<br />{{ item.result }}</p>
          <template v-else-if="admin">
            <button v-if="active !== item.id" :disabled="state.busy" @click="select(item.id)">
              {{ item.analysis ? '填写复验' : '登记改版' }}
            </button>
            <form
              v-else-if="!item.analysis"
              class="stack"
              @submit.prevent="submit('change', { id: item.id, analysis, release }, item.version)"
            >
              <label
                >问题判断和实际改动<textarea
                  v-model.trim="analysis"
                  required
                  minlength="5"
                  maxlength="160"
                />
              </label>
              <label
                >变更版本或提交号<input
                  v-model.trim="release"
                  required
                  minlength="2"
                  maxlength="40"
              /></label>
              <div class="flex">
                <button class="action" :disabled="state.busy">保存改版</button
                ><button type="button" @click="select()">取消</button>
              </div>
            </form>
            <form
              v-else
              class="stack"
              @submit.prevent="
                submit('verify', { id: item.id, sessionId: retest, result }, item.version)
              "
            >
              <label
                >改版后同组复验课次<select v-model="retest" required>
                  <option value="">
                    {{ candidates(item).length ? '选择另一场活动' : '暂无符合条件的复验课次' }}
                  </option>
                  <option v-for="l in candidates(item)" :key="l.id" :value="l.id">
                    {{ label(l) }}
                  </option>
                </select></label
              >
              <label
                >观察结果与局限<textarea
                  v-model.trim="result"
                  required
                  minlength="5"
                  maxlength="160"
                  placeholder="未改善也如实记录。"
                />
              </label>
              <div class="flex">
                <button class="action" :disabled="state.busy || !retest">确认复验</button
                ><button type="button" @click="select()">取消</button>
              </div>
            </form>
          </template>
        </article>
      </details>
    </template>
  </section>
</template>
<style scoped>
.record {
  margin-top: 18px;
  overflow-wrap: anywhere;
}
</style>
