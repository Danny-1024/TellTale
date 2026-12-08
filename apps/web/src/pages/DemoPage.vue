<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { LessonAudio } from '../course/media';
import { sampleById } from '../course/sampleCatalog';
import { demoPages, type demoWords } from './demo';

type Card = (typeof demoWords)[number];
const book = sampleById('park-morning')!;
const index = ref(0);
const page = computed(() => demoPages[index.value]!);
const card = ref<Card | null>(null);
const playing = ref('');
const failed = ref(false);
const audio = new LessonAudio((active) => {
  if (!active) playing.value = '';
});

function stop() {
  audio.stop();
}
function onVisibilityChange() {
  if (document.hidden) stop();
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange));
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange);
  stop();
});

function turn(step: number) {
  stop();
  failed.value = false;
  card.value = null;
  index.value = (index.value + step + demoPages.length) % demoPages.length;
}

async function listen(word?: Card) {
  const url = word?.audioUrl ?? page.value.audioUrl;
  if (word) card.value = word;
  if (playing.value === url) return stop();
  failed.value = false;
  const playback = audio.play(url, 1);
  playing.value = url;
  try {
    await playback;
  } catch {
    playing.value = '';
    failed.value = true;
  }
}
</script>

<template>
  <div class="demo">
    <a class="skip-link" href="#page-main">跳到故事</a>
    <header>
      <RouterLink to="/" aria-label="TellTale English 返回首页">
        <img src="/telli.svg" width="50" height="50" alt="" />
        TellTale English
      </RouterLink>
      <RouterLink to="/">返回首页</RouterLink>
    </header>
    <main id="page-main">
      <div class="demo-heading">
        <div>
          <h1 data-title tabindex="-1">{{ book.title }}</h1>
          <p lang="en">{{ book.titleEn }}</p>
        </div>
        <span>示范绘本 · 无需注册，不计入公益统计</span>
      </div>
      <section class="spread" aria-label="双语听读">
        <img :src="page.imageUrl" width="640" height="460" :alt="page.zh" />
        <div class="reading">
          <div aria-live="polite" aria-atomic="true">
            <span>第 {{ index + 1 }} 页，共 {{ demoPages.length }} 页</span>
            <p class="english" lang="en">
              <template v-for="(part, i) in page.parts" :key="i">
                <button
                  v-if="part.card"
                  class="keyword"
                  :aria-pressed="card?.word === part.card.word"
                  @click="listen(part.card)"
                >
                  {{ part.text }}
                </button>
                <template v-else>{{ part.text }}</template>
              </template>
            </p>
            <p class="chinese">{{ page.zh }}</p>
          </div>
          <button class="action play" @click="listen()">
            <span aria-hidden="true">{{ playing === page.audioUrl ? '■' : '▶' }}</span>
            {{ playing === page.audioUrl ? '停止朗读' : '听这一句' }}
          </button>
          <div class="demo-card" role="status">
            <template v-if="card">
              <img :src="card.imageUrl" alt="" width="50" height="50" />
              <strong lang="en">{{ card.word }}</strong> {{ card.meaning }}
            </template>
            <template v-else>点有下划线的词，听发音、看词义。</template>
          </div>
          <p v-if="failed" role="alert">朗读暂时不可用，可以看图一起读。</p>
        </div>
      </section>
      <nav aria-label="绘本翻页">
        <button class="action" :disabled="index === 0" @click="turn(-1)">上一页</button>
        <div class="track" aria-hidden="true">
          <i v-for="(_, i) in demoPages" :key="i" :class="{ current: i === index }"></i>
        </div>
        <button class="action next" @click="turn(1)">
          {{ index === demoPages.length - 1 ? '再读一遍' : '下一页' }}
        </button>
      </nav>
      <footer>
        <span>想带孩子读自己的故事？</span>
        <RouterLink to="/course?mode=custom">志愿者开始上课 →</RouterLink>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.demo {
  --forest: #24594d;
  color: #193f35;
  background: #faf7ef;
  min-height: 100dvh;
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
header,
main {
  width: min(1100px, 92%);
  margin: auto;
}
header,
header a,
.demo-heading,
nav,
footer,
.demo-card,
.track {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}
header,
.demo-heading,
nav {
  justify-content: space-between;
}
header {
  border-bottom: 1px solid #cedcd1;
  padding: 0.6rem 0;
}
header a {
  min-height: 44px;
}
header a:first-child {
  font-weight: 800;
  font-size: 1.1rem;
  letter-spacing: -0.03em;
  text-decoration: none;
}
.demo-heading {
  margin: 1.1rem 0;
  color: #4b685d;
}
h1 {
  color: #193f35;
  font-size: clamp(1.4rem, 3.5vw, 1.8rem);
  letter-spacing: 0.04em;
}
.spread {
  background: #fffefa;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-radius: 1rem;
  overflow: hidden;
  border: 1px solid #cedcd1;
  box-shadow: 0 5px 0 #e6e8dc;
}
.spread > img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: linear-gradient(#cde9ed, #ecf6df 76%, #cae3b3);
}
.reading {
  padding: clamp(1rem, 3vw, 2rem);
  align-self: center;
}
.english {
  font-size: clamp(1.55rem, 3.1vw, 2.2rem);
  font-weight: 800;
  line-height: 1.3;
  margin: 0.55rem 0;
}
.keyword {
  font: inherit;
  padding: 0;
  min-height: 44px;
  background: transparent;
  border: none;
  box-shadow: inset 0 -5px #e99054;
}
.keyword:hover,
.keyword[aria-pressed='true'] {
  background: #ffe4c6;
}
.chinese {
  font-size: 1.1rem;
}
.action {
  background: #fffefa;
  border: 1px solid var(--forest);
  border-radius: 0.65rem;
  min-height: 50px;
  padding: 0.5rem 1.2rem;
}
.play {
  margin: 1rem 0 0.75rem;
  background: var(--forest);
  color: white;
}
.play span {
  margin-right: 0.35rem;
}
.next {
  background: #e99054;
  color: #193529;
  border-color: #a5531b;
}
.action:disabled {
  opacity: 0.45;
}
.action:hover:enabled {
  box-shadow: 0 3px 0 #193f35;
}
.demo-card {
  min-height: 64px;
  background: #e5f1e9;
  border-radius: 0.65rem;
  padding: 0.35rem 0.7rem;
}
.demo-card strong {
  font-size: 1.15rem;
}
nav {
  margin: 1.25rem 0;
}
.track i {
  width: 1rem;
  height: 0.45rem;
  background: #bccdc4;
  border-radius: 0.5rem;
}
.track .current {
  width: 2rem;
  background: var(--forest);
}
footer {
  justify-content: center;
  border-top: 1px solid #cedcd1;
  padding: 1rem 0;
}
footer a {
  padding: 0.5rem 0;
}
@media (max-width: 740px) {
  .spread {
    grid-template-columns: minmax(0, 1fr);
  }
  .spread > img {
    height: auto;
    max-height: 26vh;
  }
  .demo-heading {
    margin: 0.75rem 0;
  }
  .demo-heading span {
    font-size: 0.74rem;
  }
  .reading {
    text-align: center;
  }
  .demo-card {
    justify-content: center;
  }
}
@media (max-width: 510px) {
  .track {
    display: none;
  }
  .action:not(.play) {
    flex: 1;
    padding: 0.5rem;
  }
  header a:first-child {
    font-size: 0.92rem;
  }
}
</style>
