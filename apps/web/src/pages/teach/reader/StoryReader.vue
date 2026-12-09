<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { StoryBook } from '@telltale/contracts';
import StoryGames from './StoryGames.vue';
import { createNarrator } from './narration';
import { splitSentence } from './rounds';

const {
  book,
  size,
  artwork,
  audio = [],
  pages = [],
  startingTurn = 0,
} = defineProps<{
  book: StoryBook;
  size: number;
  artwork: string;
  audio?: string[];
  pages?: string[];
  startingTurn?: number;
}>();
const emit = defineEmits<{ exit: []; progress: [value: number] }>();
const dialog = ref<HTMLDialogElement>();
const screen = ref<HTMLElement>();
const page = ref(-1);
const games = ref(false);
const help = ref(false);
const chinese = ref(true);
const word = ref('');
const active = ref(false);
const slow = ref(false);
const continuous = ref(false);
const silent = ref(false);
const fullscreen = ref(false);
const expandError = ref(false);
const broken = ref(new Set<string>());
const illustration = computed(
  () => [pages[page.value], artwork].find((src) => src && !broken.value.has(src)) || '/valley.svg',
);
const narration = createNarrator();
const line = computed(() => book.lines[page.value]);
const card = computed(() => book.words.find((w) => w.en === word.value));
const parts = computed(() => splitSentence(line.value?.en ?? '', book.words));
const isLast = computed(() => page.value === book.lines.length - 1);
function stop() {
  narration.stop();
  active.value = false;
}
function read() {
  if (!line.value) return;
  silent.value = false;
  active.value = true;
  narration.play(line.value.en, audio?.[page.value], slow.value, (ok) => {
    active.value = false;
    silent.value = !ok;
    if (ok && continuous.value && !isLast.value) {
      turn(page.value + 1);
      read();
    }
  });
}
function turn(target: number) {
  stop();
  word.value = '';
  silent.value = false;
  page.value = Math.min(book.lines.length - 1, Math.max(-1, target));
  void nextTick(() => {
    if (!dialog.value?.contains(document.activeElement))
      screen.value?.focus({ preventScroll: true });
  });
  screen.value?.scrollTo(0, 0);
}
function switchMode(play: boolean) {
  turn(page.value);
  games.value = play;
  void nextTick(() => screen.value?.focus());
}
function close() {
  stop();
  dialog.value?.close();
  emit('exit');
}
function escape() {
  if (help.value) help.value = false;
  else if (card.value) word.value = '';
  else if (games.value) switchMode(false);
  else close();
}
function keydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || games.value || help.value) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turn(page.value + (event.key === 'ArrowLeft' ? -1 : 1));
  }
}
function updateFullscreen() {
  fullscreen.value = document.fullscreenElement === document.documentElement;
  if (fullscreen.value) expandError.value = false;
}
async function expand() {
  expandError.value = false;
  try {
    if (fullscreen.value) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    expandError.value = true;
  }
}
function onVisibility() {
  if (document.hidden) stop();
}
watch(
  () => [book, audio, artwork, pages],
  () => {
    turn(-1);
    broken.value.clear();
    games.value = help.value = false;
  },
  { deep: true },
);
onMounted(() => {
  dialog.value?.showModal();
  screen.value?.focus();
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', stop);
});
onBeforeUnmount(() => {
  if (fullscreen.value && document.fullscreenElement)
    void document.exitFullscreen().catch(() => {});
  stop();
  dialog.value?.close();
  document.removeEventListener('fullscreenchange', updateFullscreen);
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('pagehide', stop);
});
</script>
<template>
  <dialog
    ref="dialog"
    class="story-dialog"
    aria-label="一起读绘本"
    @cancel.prevent="escape"
    @keydown="keydown"
  >
    <div ref="screen" class="reader" tabindex="-1">
      <div class="stage">
        <div class="toolbar">
          <div class="publisher">
            <img src="/telli.svg" width="48" height="48" alt="" />
            <span>TellTale</span>
          </div>
          <div class="actions">
            <button
              @click="
                help = !help;
                stop();
              "
            >
              {{ help ? '继续' : '求助 / 休息' }}
            </button>
            <button @click="expand">
              {{ fullscreen ? '退出全屏' : expandError ? '重试全屏' : '全屏' }}
            </button>
            <button @click="close">退出绘本</button>
          </div>
        </div>
        <p v-if="expandError" role="status" class="hint">浏览器未允许系统全屏，已铺满阅读窗口。</p>
        <div v-if="help" class="spread rest">
          <img src="/telli.svg" width="128" alt="" />
          <h2>歇一歇，请伙伴或老师来帮忙。</h2>
          <p>用左右方向键翻页，点画线的词看例句。按 Esc 返回，或点“退出绘本”回到课堂。</p>
          <button class="action" @click="help = false">准备好了，继续吧</button>
        </div>
        <div v-show="!help">
          <StoryGames
            v-if="games"
            class="spread"
            :book="book"
            :size="size"
            :starting-turn="startingTurn"
            @finish="switchMode(false)"
            @progress="emit('progress', $event)"
          />
          <article v-else class="spread open-book">
            <div class="picture">
              <img
                :key="illustration"
                :src="illustration"
                :alt="book.titleZh + ' · 故事插图'"
                @error="broken.add(illustration)"
              />
              <span class="bookmark">{{ page < 0 ? '封面' : page + 1 }}</span>
            </div>
            <div :key="page" class="leaf">
              <template v-if="!line">
                <span class="flag">我们的小绘本 · {{ book.lines.length }} 页</span>
                <h2 class="story-title" lang="en">{{ book.title }}</h2>
                <p class="translation">{{ book.titleZh }}</p>
                <div v-if="book.culture" class="culture">
                  <strong>{{ book.culture.name }}</strong>
                  <p>{{ book.culture.description }}</p>
                  <small>来源 · {{ book.culture.source }}</small>
                </div>
                <button class="action start" @click="turn(0)">开始阅读 →</button>
              </template>
              <template v-else>
                <div class="page-line">
                  <span class="flag">第 {{ page + 1 }} / {{ book.lines.length }} 页</span>
                  <button :aria-pressed="chinese" @click="chinese = !chinese">
                    {{ chinese ? '隐藏中文' : '显示中文' }}
                  </button>
                </div>
                <p lang="en" aria-live="polite" class="sentence" :class="{ playing: active }">
                  <template v-for="(part, index) in parts" :key="index"
                    ><button
                      v-if="part.card"
                      class="learn"
                      :aria-pressed="word === part.card.en"
                      @click="word = word === part.card.en ? '' : part.card.en"
                    >
                      {{ part.text }}</button
                    ><template v-else>{{ part.text }}</template></template
                  >
                </p>
                <p v-if="chinese" class="translation">{{ line.zh }}</p>
                <div v-if="card" class="definition" role="status">
                  <strong
                    ><span lang="en">{{ card.en }}</span> · {{ card.zh }}</strong
                  >
                  <p lang="en">{{ card.example }}</p>
                </div>
                <small v-else-if="parts.some((part) => part.card)"
                  >点画线的词，看看它的意思和例句。</small
                >
                <div class="audio">
                  <button class="action" @click="active ? stop() : read()">
                    {{ active ? '■ 停止' : '▶ 听读' }}
                  </button>
                  <button
                    :aria-pressed="slow"
                    @click="
                      slow = !slow;
                      if (active) read();
                    "
                  >
                    慢速
                  </button>
                  <button :aria-pressed="continuous" @click="continuous = !continuous">连播</button>
                </div>
                <p v-if="silent" role="status" class="hint">
                  这台设备暂时不能朗读，请老师带大家读一遍。
                </p>
              </template>
            </div>
          </article>
          <nav v-if="games || line" class="nav" aria-label="绘本翻页">
            <button v-if="games" @click="switchMode(false)">← 回到绘本</button>
            <template v-else>
              <button @click="turn(page - 1)">← {{ page === 0 ? '封面' : '上一页' }}</button>
              <div class="dots" aria-hidden="true">
                <i v-for="n in book.lines.length" :key="n" :class="{ current: n === page + 1 }"></i>
              </div>
              <button class="action" @click="isLast ? switchMode(true) : turn(page + 1)">
                {{ isLast ? '合作游戏' : '下一页' }} →
              </button>
            </template>
          </nav>
        </div>
      </div>
    </div>
  </dialog>
</template>
<style scoped>
.story-dialog {
  inset: 0;
  width: 100%;
  height: 100dvh;
  max-height: none;
  max-width: none;
  padding: 0;
  border: none;
  background: var(--paper);
  color: inherit;
}
.reader {
  background: radial-gradient(ellipse at top left, #efeed8, transparent 50%), var(--paper);
  height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  display: flex;
  padding: clamp(12px, 2vw, 28px);
}
.stage {
  margin: auto;
  width: min(100%, 1120px);
}
.toolbar,
.page-line,
.nav,
.publisher,
.dots,
.audio,
.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.publisher {
  font: 700 1.3rem var(--book);
  letter-spacing: -0.04em;
}
.toolbar {
  margin-bottom: 16px;
}
.toolbar button,
.page-line button {
  background: transparent;
  border-color: transparent;
  padding: 7px 10px;
}
.toolbar button:last-child {
  border-color: var(--line);
  background: #fff;
}
.spread {
  background: #fffefa;
  border: 1px solid #dfdecd;
  border-radius: 24px;
  box-shadow:
    0 5px 0 #ebeadb,
    0 6px 0 #dedfcf,
    0 16px 42px #173e3512;
}
.rest {
  display: grid;
  place-items: center;
  gap: 18px;
  padding: 32px;
  text-align: center;
}
.open-book {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  min-height: min(60dvh, 580px);
}
.picture {
  position: relative;
  display: grid;
  place-items: center;
  background: #e1efdf;
  border-radius: 24px 0 0 24px;
  padding: 18px;
  box-shadow: inset -12px 0 22px #1f50330a;
}
.picture img {
  width: 100%;
  object-fit: contain;
  height: clamp(235px, 47dvh, 490px);
  border-radius: 12px;
}
.bookmark {
  position: absolute;
  left: 28px;
  top: 0;
  padding: 10px 8px 18px;
  min-width: 48px;
  text-align: center;
  color: #fff;
  background: #af542c;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 83%, 0 100%);
  font-weight: 700;
}
.leaf {
  display: grid;
  align-content: center;
  gap: 16px;
  padding: clamp(22px, 3vw, 42px);
  box-shadow: inset 10px 0 15px #50412208;
}
.leaf > * {
  min-width: 0;
}
.story-title {
  font: 700 clamp(1.65rem, 4vw, 2.55rem)/1.12 var(--book);
}
.culture,
.definition {
  padding: 14px 18px;
  background: #fbf1d9;
  border-radius: 4px 16px 16px 4px;
  border-left: 3px solid #dfa050;
}
.start {
  justify-self: start;
  padding: 14px 26px;
  font-size: 1rem;
}
.sentence {
  font:
    800 clamp(1.35rem, 3vw, 2rem)/1.6 Nunito,
    sans-serif;
  white-space: pre-wrap;
}
.sentence button.learn {
  display: inline;
  padding: 0;
  border: 0;
  background: transparent;
  color: #146a50;
  max-width: 100%;
  text-decoration: underline;
  text-decoration-thickness: 3px;
  text-underline-offset: 5px;
  text-decoration-color: var(--accent);
  font: inherit;
  vertical-align: baseline;
}
.sentence button.learn[aria-pressed='true'],
.sentence button.learn:hover {
  color: #173e35;
  background: #ffe7bc;
}
.playing {
  background: #fff1c7;
  border-radius: 8px;
  box-shadow: 0 0 0 6px #fff1c7;
}
.translation {
  font-size: 1rem;
  color: var(--muted);
}
.audio {
  justify-content: start;
}
.audio button {
  flex: 1 1 auto;
  padding: 8px;
}
.nav {
  margin-top: 24px;
}
.dots i {
  width: 9px;
  height: 9px;
  background: #c4d7ca;
  border-radius: 12px;
}
.dots i.current {
  width: 24px;
  background: var(--forest);
}
@media (prefers-reduced-motion: no-preference) {
  .leaf {
    animation: leaf-in 0.22s ease-out;
  }
  @keyframes leaf-in {
    from {
      opacity: 0.65;
      transform: translateX(5px);
    }
  }
}
@media (max-width: 740px) {
  .open-book {
    grid-template-columns: 1fr;
    min-height: auto;
  }
  .picture {
    border-radius: 22px 22px 0 0;
    padding: 10px;
  }
  .picture img {
    height: clamp(130px, 24dvh, 225px);
  }
  .leaf {
    padding: 16px;
    gap: 12px;
  }
  .toolbar,
  .actions {
    gap: 4px;
  }
  .toolbar {
    margin-bottom: 10px;
  }
  .toolbar button {
    padding-inline: 7px;
  }
  .publisher span {
    display: none;
  }
  .publisher img {
    width: 36px;
    height: 36px;
  }
  .nav {
    gap: 4px;
    margin-top: 16px;
  }
  .dots {
    gap: 4px;
  }
  .dots i {
    width: 6px;
    height: 6px;
  }
  .dots i.current {
    width: 14px;
  }
}
@media (max-width: 355px) {
  .publisher {
    display: none;
  }
  .actions {
    flex: 1;
    justify-content: space-between;
  }
  .dots {
    display: none;
  }
}
</style>
