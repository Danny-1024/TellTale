<script setup lang="ts">
defineOptions({ name: 'GroupClassroom' });
import { computed, onMounted, onUnmounted, ref } from 'vue';
import type { OrgSession } from '@telltale/contracts';
import type { Workspace } from './workspace';
const { desk, lesson } = defineProps<{ desk: Workspace; lesson: OrgSession }>();
const emit = defineEmits<{ updated: [lesson: OrgSession] }>();
const pin = ref('');
const closing = ref(false);
const index = ref(0);
const now = ref(Date.now());
let clock: number;
onMounted(() => {
  clock = window.setInterval(() => {
    now.value = Date.now();
  }, 500);
});
onUnmounted(() => window.clearInterval(clock));
const seats = computed(() => {
  const roles =
    lesson.size === 3 ? ['主讲', '找词', '配对和复述'] : ['主讲', '找词', '配对', '复述', '观察'];
  return Array.from(
    { length: lesson.size },
    (_, i) => roles[(((i - lesson.turn) % lesson.size) + lesson.size) % lesson.size],
  );
});
const remaining = computed(() => {
  const running = lesson.runningSince === null ? 0 : Math.max(0, now.value - lesson.runningSince);
  const seconds = Math.max(
    0,
    lesson.minutes * 60 - Math.floor((lesson.elapsedMs + running) / 1000),
  );
  return (
    String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  );
});
const step = computed(() => lesson.steps?.[index.value]);
function act(command: 'pause' | 'resume' | 'rotate' | 'finish' | 'refresh') {
  const secret = pin.value;
  pin.value = '';
  void desk.run(async () => {
    const sessionId = lesson.sessionId;
    const next =
      command === 'refresh'
        ? await desk.request<OrgSession>('session', { sessionId })
        : await desk.request<OrgSession>(
            'advance',
            { sessionId, command, ...(command === 'finish' ? { pin: secret } : {}) },
            lesson.version,
          );
    now.value = Date.now();
    emit('updated', next);
  });
}
</script>
<template>
  <section class="stack">
    <div class="between">
      <h1>第 {{ lesson.turn + 1 }} 轮 · 伙伴故事会</h1>
      <div class="flex">
        <strong class="clock" role="timer">{{ remaining }}</strong>
        <button
          :disabled="desk.state.busy"
          @click="act(lesson.phase === 'paused' ? 'resume' : 'pause')"
        >
          {{ lesson.phase === 'paused' ? '继续计时' : '暂停计时' }}
        </button>
      </div>
    </div>
    <p v-if="remaining === '00:00'" class="hint">时间到了，请老师带大家完成最后的分享。</p>
    <div class="roles">
      <div v-for="(role, i) in seats" :key="i" class="seat" :class="{ speaker: role === '主讲' }">
        <span>{{ i + 1 }} 号座位</span><strong>{{ role }}</strong>
      </div>
    </div>
    <article v-if="step" class="sheet accented stack">
      <nav class="tabs" aria-label="课堂环节">
        <button
          v-for="(part, i) in lesson.steps"
          :key="i"
          :aria-pressed="i === index"
          @click="index = i"
        >
          {{ part.title }}
        </button>
      </nav>
      <div class="question">
        <img src="/telli.svg" alt="" />
        <div class="stack">
          <span class="flag">{{ step.title }} · {{ step.minutes }} 分钟</span>
          <h2 class="book-heading">{{ step.prompt }}</h2>
          <p>{{ step.action }}</p>
          <details :key="index">
            <summary>换个问题</summary>
            <p class="hint">{{ step.backup }}</p>
          </details>
        </div>
      </div>
      <div class="between rule">
        <button :disabled="index === 0" @click="index--">上一环节</button>
        <button
          :disabled="desk.state.busy || lesson.phase === 'paused'"
          class="action"
          @click="act('rotate')"
        >
          轮换角色
        </button>
        <button :disabled="index + 1 === (lesson.steps?.length ?? 0)" @click="index++">
          下一环节
        </button>
      </div>
    </article>
    <div class="between">
      <button :disabled="desk.state.busy" @click="act('refresh')">重新读取课次</button>
      <button v-if="!closing" @click="closing = true">请成人结课</button>
    </div>
    <form v-if="closing" class="sheet stack" autocomplete="off" @submit.prevent="act('finish')">
      <label
        >本课成人口令<input
          v-model="pin"
          name="unlock"
          required
          type="password"
          inputmode="numeric"
          pattern="[0-9]{6}"
          maxlength="6"
          autocomplete="off"
          placeholder="六位数字"
      /></label>
      <div class="flex">
        <button
          type="button"
          @click="
            closing = false;
            pin = '';
          "
        >
          返回课堂
        </button>
        <button class="action" :disabled="desk.state.busy">验证并结课</button>
      </div>
    </form>
  </section>
</template>
<style scoped>
.clock {
  font:
    700 1.55rem/1.25 Nunito,
    sans-serif;
  font-variant-numeric: tabular-nums;
}
.roles {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.seat {
  flex: 1 1 115px;
  border-radius: 16px;
  background: #e3eee4;
  padding: 18px 12px;
  text-align: center;
}
.seat strong {
  display: block;
  font-size: 1.24rem;
}
.speaker {
  color: #fff;
  background: var(--forest);
  border-bottom: 5px solid var(--accent);
}
.question {
  display: grid;
  grid-template-columns: 22% 1fr;
  align-items: center;
  gap: 24px;
  margin-block: 18px;
}
.question img {
  width: 100%;
}
@media (max-width: 560px) {
  .question {
    grid-template-columns: 1fr;
    margin: 0;
  }
  .question img {
    display: none;
  }
  .seat {
    padding: 10px;
  }
  .seat strong {
    font-size: 1rem;
  }
}
</style>
