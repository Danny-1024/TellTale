<script setup lang="ts">
import { computed, ref } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import { rolesFor, rounds } from './rounds';
const { book, size, startingTurn } = defineProps<{
  book: StoryBook;
  size: number;
  startingTurn: number;
}>();
const emit = defineEmits<{ finish: []; progress: [value: number] }>();
const game = computed(() => rounds(book));
const stage = ref(0);
const seats = computed(() => rolesFor(size, startingTurn + stage.value));
const matched = ref<string[]>([]);
const chosen = ref('');
const wrong = ref(false);
const done = ref(false);
const hint = ref('');
const titles = ['听中文，选英文', '帮单词找到朋友', '补上故事里少掉的词', '小小剧场'];
const prompts = [
  '主讲读中文，找词伙伴选一个，其他人一起检查。',
  '先选左边的英文，再请配对伙伴找到右边的中文。',
  '请复述伙伴读一遍原句，再一起决定。',
  '一个人做动作，其他伙伴猜一猜。换一个人再来！',
];
function answer(option: string) {
  const { first, last, pairs } = game.value;
  const card =
    stage.value === 0 ? first : stage.value === 1 ? pairs.find((p) => p.en === chosen.value) : last;
  if (done.value || !card) return;
  wrong.value = option !== (stage.value === 1 ? card.zh : card.en);
  if (wrong.value) {
    hint.value =
      stage.value === 2
        ? '想一想「' + card.zh + '」怎么说？'
        : '听伙伴读一读这句话，再试一次。 ' + card.example;
    return;
  }
  if (stage.value === 1) {
    matched.value.push(card.en);
    chosen.value = '';
    if (matched.value.length < pairs.length) {
      hint.value = '配对成功！再找一组。';
      return;
    }
  }
  done.value = true;
  emit('progress', stage.value + 1);
  hint.value = '我们一起答对啦！';
}
function move() {
  stage.value++;
  done.value = wrong.value = false;
  hint.value = chosen.value = '';
}
</script>
<template>
  <section class="games">
    <div v-if="stage < 4" class="round">
      <p class="flag">
        {{ stage < 3 ? '合作游戏 · 第 ' + (stage + 1) + ' 题，共 3 题' : '课外表演 · 自愿参加' }}
      </p>
      <h2>{{ titles[stage] }}</h2>
      <div class="seats">
        <span v-for="(role, i) in seats" :key="i" :class="{ leader: role === '主讲' }"
          >{{ i + 1 }} 号 · {{ role }}</span
        >
      </div>
      <p>{{ prompts[stage] }}</p>
      <template v-if="stage === 0 || stage === 2">
        <p class="prompt" :lang="stage === 2 ? 'en' : 'zh'">
          {{ stage === 0 ? game.first.zh : done ? book.lines[game.last.line]?.en : game.blank }}
        </p>
        <p v-if="stage === 2">{{ book.lines[game.last.line]?.zh }}</p>
        <div class="choices">
          <button
            v-for="word in stage === 0 ? game.options : game.endings"
            :key="word"
            lang="en"
            :disabled="done"
            :aria-pressed="done && word === (stage === 0 ? game.first.en : game.last.en)"
            @click="answer(word)"
          >
            {{ word }}
          </button>
        </div>
      </template>
      <div v-else-if="stage === 1" class="pairs">
        <div>
          <button
            v-for="w in game.pairs"
            :key="w.en"
            :disabled="matched.includes(w.en)"
            :aria-pressed="chosen === w.en"
            lang="en"
            @click="
              chosen = w.en;
              wrong = false;
              hint = '';
            "
          >
            {{ w.en }} {{ matched.includes(w.en) ? '✓' : '' }}
          </button>
        </div>
        <div>
          <button
            v-for="zh in game.meanings"
            :key="zh"
            :disabled="!chosen || game.pairs.some((w) => w.zh === zh && matched.includes(w.en))"
            @click="answer(zh)"
          >
            {{ zh }}
          </button>
        </div>
      </div>
      <template v-else>
        <p class="prompt" lang="en">{{ book.lines[game.first.line]?.en }}</p>
        <div class="choices">
          <button @click="move">跳过表演</button
          ><button class="action" @click="move">演完啦</button>
        </div>
      </template>
      <p role="status" :class="{ retry: wrong }">{{ hint }}</p>
      <button v-if="done" class="action" @click="move">
        {{ stage === 2 ? '去小小剧场' : '下一题 · 换角色' }}
      </button>
    </div>
    <div v-else class="round">
      <img src="/telli.svg" alt="" width="150" />
      <h2>伙伴挑战完成！</h2>
      <p>想想看，今天从伙伴那里学到了哪个新词？</p>
      <button class="action" @click="$emit('finish')">回到绘本</button>
    </div>
  </section>
</template>
<style scoped>
.games {
  display: grid;
  place-items: center;
  padding: clamp(18px, 3vw, 36px);
  text-align: center;
}
.round {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 16px;
  width: min(100%, 780px);
}
.games h2 {
  font: 700 clamp(1.2rem, 3vw, 1.7rem)/1.3 var(--book);
}
.seats,
.choices {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}
.seats span {
  background: var(--mint);
  padding: 6px 12px;
  border-radius: 24px;
  font-size: 0.8rem;
}
.seats .leader {
  background: #ffe6bb;
  color: #6b3911;
}
.prompt {
  font:
    800 clamp(1.25rem, 3vw, 1.9rem)/1.35 Nunito,
    sans-serif;
}
.games button {
  font:
    700 1rem/1.4 Nunito,
    sans-serif;
  min-height: 52px;
  padding: 10px 18px;
  max-width: 100%;
}
.pairs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  width: min(100%, 510px);
}
.pairs div {
  display: grid;
  gap: 10px;
}
.pairs button:disabled {
  opacity: 0.7;
}
.retry {
  color: #853f0d;
}
</style>
