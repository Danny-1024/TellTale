<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { usePublicLanguage } from '../entry/public-language';
import { LessonAudio } from '../course/media';
import { rounds } from './teach/reader/rounds';
import { renderBook } from './teach/print/book';
import { demoSteps, demoLessons } from './demo-lessons';
const { tr, link, toggle } = usePublicLanguage();
const step = ref(0),
  selected = ref(0),
  index = ref(0);
const lesson = computed(() => demoLessons[selected.value]!);
const page = computed(() => lesson.value.pages[index.value]!);
const game = computed(() => rounds(lesson.value.book));
const guess = ref(''),
  playing = ref(''),
  failed = ref(false);
const card = ref<(typeof lesson.value.words)[number]>();
const busy = ref(false),
  missing = ref(false);
const audio = new LessonAudio((active) => {
  if (!active) playing.value = '';
});
function visibility() {
  if (document.hidden) audio.stop();
}
onMounted(() => document.addEventListener('visibilitychange', visibility));
onBeforeUnmount(() => {
  audio.stop();
  document.removeEventListener('visibilitychange', visibility);
});
function clear() {
  audio.stop();
  card.value = undefined;
  failed.value = false;
  missing.value = false;
}
function move(i: number) {
  clear();
  step.value = i;
  index.value = i === 4 ? game.value.last.line : 0;
  guess.value = '';
}
function reset() {
  selected.value = 0;
  move(0);
}
function turn(delta: number) {
  clear();
  index.value = (index.value + delta) % lesson.value.pages.length;
}
async function listen(item?: typeof card.value) {
  const url = item?.audioUrl ?? page.value.audioUrl;
  if (item) card.value = item;
  if (playing.value === url) return audio.stop();
  failed.value = false;
  const request = audio.play(url, 1);
  playing.value = url;
  try {
    await request;
  } catch {
    failed.value = true;
    playing.value = '';
  }
}
async function download() {
  busy.value = true;
  missing.value = false;
  const { book, pages, id } = lesson.value;
  try {
    const file = await renderBook(
      {
        book,
        pages: pages.map((p) => p.imageUrl),
        artwork: pages[0]!.imageUrl,
        credit: 'TellTale English · 示范绘本 / Sample · Noto Emoji',
      },
      '',
      'png',
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'TellTale-sample-' + id + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch {
    missing.value = true;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="demo">
    <a class="skip-link" href="#page-main">{{ tr('跳到故事', 'Skip to story') }}</a>
    <header>
      <RouterLink :to="link('/')"
        ><img src="/telli.svg" width="50" height="50" alt="" />TellTale English</RouterLink
      >
      <div class="tools">
        <RouterLink :to="toggle">{{ tr('English', '中文') }}</RouterLink
        ><button :disabled="busy" @click="reset">{{ tr('重新开始', 'Start over') }}</button
        ><RouterLink :to="link('/')">{{ tr('返回首页', 'Home') }}</RouterLink>
      </div>
    </header>
    <main id="page-main">
      <div class="demo-heading">
        <h1 data-title tabindex="-1">{{ tr('三分钟故事课', 'A three-minute story lesson') }}</h1>
        <span>{{
          tr(
            '预制示范 · 无需注册，不计入公益统计',
            'Prepared examples · No sign-up · Excluded from pilot data',
          )
        }}</span>
      </div>
      <nav class="steps" :aria-label="tr('跳到任一步', 'Jump to a step')">
        <button
          v-for="([cn, eng], i) in demoSteps"
          :key="eng"
          :aria-current="step === i ? 'step' : undefined"
          :disabled="busy"
          @click="move(i)"
        >
          {{ i + 1 }} {{ tr(cn, eng) }}
        </button>
      </nav>
      <section v-if="step === 0" class="choices">
        <button
          v-for="(s, i) in demoLessons"
          :key="s.id"
          :aria-pressed="selected === i"
          @click="selected = i"
        >
          <img :src="s.pages[0]!.imageUrl" alt="" /><strong>{{
            tr(s.book.titleZh, s.book.title)
          }}</strong>
          <span>{{ tr(s.story, s.gloss) }}</span>
        </button>
      </section>
      <section v-else class="spread">
        <img :src="page.imageUrl" width="640" height="460" :alt="tr(page.zh, page.en)" />
        <div class="reading">
          <h2>{{ tr(lesson.book.titleZh, lesson.book.title) }}</h2>
          <template v-if="step === 1">
            <p>{{ tr('中文讲述 · 虚构示例', 'A fictional memory in Chinese') }}</p>
            <blockquote lang="zh-CN">{{ lesson.story }}</blockquote>
            <p>
              {{
                tr(
                  '给角色取一个化名，再把动作拆成短句。成人核对事实和词义，才交给孩子。',
                  'Use a made-up name. Give each action its own sentence. An adult checks the details and vocabulary first.',
                )
              }}
            </p>
            <p class="english" lang="en">{{ page.en }}</p>
            <p lang="zh-CN">{{ page.zh }}</p></template
          >
          <template v-if="step === 2">
            <div aria-live="polite" aria-atomic="true">
              <span>{{ tr('第', 'Page') }} {{ index + 1 }} / {{ lesson.pages.length }}</span>
              <p class="english" lang="en">
                <template v-for="(part, i) in page.parts" :key="i"
                  ><button
                    v-if="part.card"
                    class="keyword"
                    :aria-pressed="card?.word === part.card.word"
                    @click="listen(part.card)"
                  >
                    {{ part.text }}</button
                  ><template v-else>{{ part.text }}</template></template
                >
              </p>
              <p class="chinese" lang="zh-CN">{{ page.zh }}</p>
            </div>
            <button class="action play" @click="listen()">
              <span aria-hidden="true">{{ playing === page.audioUrl ? '■' : '▶' }}</span
              >{{ playing === page.audioUrl ? tr('停止朗读', 'Stop') : tr('听这一句', 'Listen') }}
            </button>
            <div class="demo-card" role="status">
              <template v-if="card"
                ><img :src="card.imageUrl" width="50" height="50" alt="" /><strong lang="en">{{
                  card.word
                }}</strong
                >{{ card.meaning }}</template
              ><template v-else>{{
                tr(
                  '点有下划线的词，听发音、看词义。',
                  'Select an underlined word to hear it and see its meaning.',
                )
              }}</template>
            </div>
            <nav :aria-label="tr('绘本翻页', 'Book pages')">
              <button class="action" :disabled="!index" @click="turn(-1)">
                {{ tr('上一页', 'Previous page') }}
              </button>
              <button class="action" @click="turn(1)">
                {{
                  index === lesson.pages.length - 1
                    ? tr('再读一遍', 'Read again')
                    : tr('下一页', 'Next page')
                }}
              </button>
            </nav>
          </template>
          <template v-if="step === 3">
            <p>
              {{
                tr(
                  '点词卡听读，回到它出现的那一页。',
                  'Choose a word to hear it and find its page.',
                )
              }}
            </p>
            <div class="words">
              <button
                v-for="(w, i) in lesson.words"
                :key="w.word"
                class="action"
                :aria-pressed="card?.word === w.word"
                @click="
                  index = lesson.book.words[i]!.line;
                  listen(w);
                "
              >
                {{ w.word }}
              </button>
            </div>
            <div class="demo-card" role="status">
              <template v-if="card"
                ><img :src="card.imageUrl" width="60" height="60" alt="" /><b
                  >{{ card.word }} · {{ card.meaning }}</b
                ></template
              ><template v-else>{{ tr('先猜猜词义吧！', 'Can you guess the meaning?') }}</template>
            </div>
            <p v-if="card" lang="en" class="english">{{ page.en }}</p></template
          >
          <template v-if="step === 4">
            <p>
              {{ tr('选一个英文词，补全最后一句。', 'Which word completes the last sentence?') }}
            </p>
            <p lang="en" class="english">{{ game.blank }}</p>
            <div class="words">
              <button
                v-for="choice in game.endings"
                :key="choice"
                class="action"
                :aria-pressed="choice === guess"
                @click="guess = choice"
              >
                {{ choice }}
              </button>
            </div>
            <p v-if="guess" class="demo-card" role="status">
              {{
                guess === game.last.en
                  ? tr('答对了！', 'That’s right! ') + game.last.example
                  : tr('再试试，想想「', 'Try again. Look for “') +
                    game.last.zh +
                    tr('」怎么说。', '”.')
              }}
            </p></template
          >
          <template v-if="step === 5"
            ><p>
              {{
                tr(
                  '把五句话、五个单词和插图带走，和朋友再讲一遍。',
                  'Keep the five sentences, vocabulary and pictures. Tell the story again with a friend.',
                )
              }}
            </p>
            <button class="action play" :disabled="busy" @click="download">
              {{
                busy ? tr('正在排版…', 'Preparing…') : tr('下载示范绘本 PNG', 'Download sample PNG')
              }}
            </button>
            <p v-if="missing" role="alert">
              {{ tr('下载失败，请检查连接后重试。', 'Check your connection and try again.') }}
            </p>
            <p>
              {{
                tr(
                  'TellTale 为流动儿童设计小组英语课堂。正式试点正在筹备。',
                  'TellTale is designed for English story groups for children from migrant families. The first pilot is in preparation.',
                )
              }}
            </p>
            <RouterLink :to="link('/', '#origin')"
              >{{ tr('了解项目', 'About the project') }} →</RouterLink
            >
          </template>
          <p v-if="failed" role="alert">
            {{
              tr(
                '朗读暂时不可用，可以看图一起读。',
                'Audio unavailable. Read along with the pictures.',
              )
            }}
          </p>
        </div>
      </section>
      <nav :aria-label="tr('演示步骤', 'Lesson steps')">
        <button class="action" :disabled="step === 0 || busy" @click="move(step - 1)">
          {{ tr('上一步', 'Back') }}
        </button>
        <span>{{ tr('建议', 'Allow') }} {{ demoSteps[step]![2] }} {{ tr('秒', 'seconds') }}</span>
        <button v-if="step < 5" class="action next" @click="move(step + 1)">
          {{ tr('下一步', 'Next') }} →</button
        ><button v-else class="action next" :disabled="busy" @click="reset">
          {{ tr('再体验一次', 'Try again') }}
        </button>
      </nav>
      <footer>
        <RouterLink to="/course?mode=custom"
          >{{ tr('志愿者开始上课', 'Start a class (中文)') }} →</RouterLink
        >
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

h2 {
  font:
    bold 1.25rem/1.35 Georgia,
    serif;
  margin-bottom: 12px;
}
.reading p {
  margin-block: 0.6em;
}
blockquote {
  padding: 1rem;
  margin: 0.8rem 0;
  border-left: 4px solid #e99054;
  background: #fff2df;
}
.tools,
.words {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.words {
  margin: 1rem 0;
}
.tools button,
.steps button {
  background: transparent;
  border: 0;
  min-height: 44px;
  border-radius: 10px;
  padding: 0.5rem;
  color: inherit;
}
.tools button {
  text-decoration: underline;
}
.steps,
.choices {
  display: grid;
  gap: 0.55rem;
}
.steps {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  background: #e3ecdf;
  border-radius: 14px;
  padding: 6px;
}
.steps button[aria-current],
.action[aria-pressed='true'] {
  background: var(--forest);
  color: white;
}
.choices {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.2rem;
}
.choices button {
  background: #fffefa;
  color: inherit;
  border: 2px solid #d2dacd;
  border-radius: 18px;
  padding: 1rem;
  text-align: left;
}
.choices button[aria-pressed='true'] {
  border-color: var(--forest);
  box-shadow: 0 4px 0 var(--forest);
}
.choices strong {
  display: block;
  font:
    700 1.4rem/1.5 Georgia,
    serif;
  margin: 0.5rem 0;
}
.choices img {
  width: 100%;
  height: clamp(150px, 30vh, 350px);
  object-fit: contain;
  border-radius: 12px;
  background: #e7efe1;
}
@media (max-width: 740px) {
  .steps {
    grid-template-columns: repeat(3, 1fr);
    margin: 10px 0;
  }
  .choices {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .choices img {
    width: 32%;
    float: left;
    margin-right: 12px;
    height: 90px;
  }
  .choices button {
    padding: 10px;
  }
  .choices strong {
    font-size: 1.02rem;
    margin: 0;
  }
  .tools {
    margin-left: auto;
  }
  .steps button {
    font-size: 0.78rem;
    padding: 4px;
  }
}
</style>
