<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ImpactCard, ImpactNote, OrgSession } from '@telltale/contracts';
import type { Workspace } from '../workspace';
import { choices, observed } from './cards';
import ScoreSheets from './ScoreSheets.vue';
import PersonalPanel from './PersonalPanel.vue';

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
  else
    watch(
      () => state.busy,
      (busy) => {
        if (!busy) refresh();
      },
      { once: true },
    );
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
    if (previous.note && JSON.stringify(draft) !== original.value && !reason.value.trim())
      throw new Error('更正前请填写理由。');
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
  <section class="stack">
    <div class="between">
      <div>
        <span class="flag">{{ lesson.activityId }} · {{ lesson.groupId }} 组</span>
        <h1>课后记录</h1>
      </div>
      <div class="flex">
        <button :disabled="state.busy" @click="leave('reload')">重新读取本课</button>
        <button :disabled="state.busy" @click="leave('back')">返回课堂列表</button>
      </div>
    </div>
    <div v-if="exit" class="warning flex">
      有未保存的内容，离开后将丢失。
      <button @click="exit = undefined">继续填写</button>
      <button class="danger" @click="leave(exit, true)">放弃未保存的内容</button>
    </div>
    <template v-if="card && note">
      <nav class="tabs" aria-label="课后记录">
        <button :disabled="state.busy" :aria-pressed="tab === 'note'" @click="tab = 'note'">
          一分钟回顾
        </button>
        <button :disabled="state.busy" :aria-pressed="tab === 'scores'" @click="tab = 'scores'">
          五词独立测评
        </button>
        <button
          :disabled="state.busy || dirty"
          :aria-pressed="tab === 'report'"
          @click="tab = 'report'"
        >
          报告与纪念页
        </button>
      </nav>
      <PersonalPanel v-if="tab === 'report'" :card="card" :desk="desk" />
      <div v-show="tab === 'note'" class="desk">
        <aside class="sheet accented stack">
          <div class="between">
            <h2>本课概况</h2>
            <span class="ribbon">{{
              card.source === 'test' ? '测试课 · 不计入试点' : '试点课'
            }}</span>
          </div>
          <dl class="numbers">
            <div>
              <dt>开课人数</dt>
              <dd>{{ lesson.size }}</dd>
            </div>
            <div>
              <dt>有效编号</dt>
              <dd>{{ card.rows.length }}</dd>
            </div>
            <div>
              <dt>合作游戏</dt>
              <dd>{{ card.games }}<small> 题</small></dd>
            </div>
          </dl>
          <p>游戏只记录小组参与。独立测评请按个人纸卡另行录入。</p>
          <p class="sub">
            断网请先填写现场纸表。恢复网络后勾选纸表补录，未提交内容只留在当前页面。
          </p>
          <p v-if="card.note" class="hint">课后回顾已保存。需要更正时请说明原因。</p>
        </aside>
        <form class="sheet stack" autocomplete="off" @submit.prevent="save" @input="receipt = ''">
          <fieldset class="stack" :disabled="state.busy">
            <legend class="book-heading">核对小组情况</legend>
            <div class="twin">
              <label
                >实到人数<input
                  v-model.number="note.size"
                  type="number"
                  :min="Math.max(1, card.rows.length)"
                  max="5"
                  required
              /></label>
              <label
                >服务分钟数<input
                  v-model.number="note.minutes"
                  type="number"
                  min="0"
                  max="180"
                  required
              /></label>
            </div>
            <div class="twin">
              <label
                >课程类型<select v-model="note.mode">
                  <option value="standard">普通课</option>
                  <option value="personal">个人故事课</option>
                </select></label
              >
              <label
                >结束情况<select v-model="note.early">
                  <option :value="false">正常结束</option>
                  <option :value="true">提前结束</option>
                </select></label
              >
            </div>
            <div class="twin">
              <label v-for="(name, i) in observed" :key="name"
                >{{ name }}
                <select v-model="note.observations[i]">
                  <option v-for="(description, value) in choices" :key="value" :value="value">
                    {{ description }}
                  </option>
                </select>
              </label>
            </div>
            <div>
              <label class="option"
                ><input
                  v-model="note.stories"
                  type="checkbox"
                  :true-value="1"
                  :false-value="0"
                />本课成功创作新故事</label
              >
              <label class="option"
                ><input
                  v-model="note.works"
                  type="checkbox"
                  :true-value="1"
                  :false-value="0"
                />本课完成新绘本</label
              >
              <small>不含示例、重复下载或重试。</small>
            </div>
            <label
              >{{ note.early ? '提前结束原因' : '异常情况（选填）'
              }}<input
                v-model.trim="note.issue"
                placeholder="如设备断电，请勿填写个人信息"
                maxlength="60"
                :required="note.early"
            /></label>
            <label v-if="card.note"
              >回顾更正理由<input v-model.trim="reason" maxlength="60" placeholder="只填写更正原因"
            /></label>
            <label class="option"
              ><input v-model="note.paper" type="checkbox" />本次回顾为纸表补录</label
            >
            <button class="action">{{ card.note ? '保存回顾更正' : '保存课后回顾' }}</button>
            <p v-if="receipt" class="hint" role="status">{{ receipt }}</p>
          </fieldset>
        </form>
      </div>
      <ScoreSheets
        v-show="tab === 'scores'"
        :card="card"
        :desk="desk"
        @saved="receivedScores"
        @dirty="scoresDirty = $event"
      />
      <details v-if="card.history.length" class="rule">
        <summary>登记与更正记录 · 第 {{ card.version }} 版</summary>
        <p v-for="h in card.history" :key="h.version">
          第 {{ h.version }} 版 · {{ shanghai.format(h.at) }} · {{ h.reason || '首次登记' }}
        </p>
      </details>
    </template>
  </section>
</template>
<style scoped>
fieldset {
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: 16px;
}
.numbers {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  text-align: center;
}
.numbers div {
  background: var(--mint);
  border-radius: 14px;
  padding: 12px 2px;
}
.numbers dt {
  font-size: 0.72rem;
}
.numbers dd {
  margin: 0;
  font: 700 1.6rem/1.4 var(--book);
}
</style>
