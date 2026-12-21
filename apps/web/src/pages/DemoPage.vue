<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  AESOP_ART_CREDIT,
  AESOP_EDITION_URL,
  classicArtwork,
  CLASSIC_STORIES,
  CLASSIC_STORY_IDS,
} from '@telltale/contracts';
import PublicShell from '../layouts/PublicShell.vue';
import { usePublicLanguage } from '../entry/public-language';
import { LessonAudio } from '../course/media';
import { rounds } from './teach/reader/rounds';
import { renderBook } from './teach/print/book';
import { demoLessons, demoSteps } from './demo-lessons';
import { UiAlert, UiBadge, UiButton, UiCard, UiIcon, UiStepper, UiTabs } from '../ui';

const route = useRoute();
const router = useRouter();
const { en, tr, link } = usePublicLanguage();

const activeTab = ref<'interactive' | 'classics'>(
  route.query.tab === 'classics' ? 'classics' : 'interactive',
);

watch(
  () => route.query.tab,
  (tab) => {
    activeTab.value = tab === 'classics' ? 'classics' : 'interactive';
  },
);

const tabs = computed(() => [
  { id: 'interactive', label: tr('三分钟互动故事课', 'Three-minute story lesson') },
  {
    id: 'classics',
    label: tr('经典双语故事书架', 'Classic stories'),
    count: CLASSIC_STORY_IDS.length,
  },
]);

function switchTab(id: string) {
  audio.stop();
  playing.value = '';
  const nextTab = id === 'classics' ? 'classics' : 'interactive';
  activeTab.value = nextTab;
  const query = { ...route.query };
  if (nextTab === 'classics') query.tab = 'classics';
  else delete query.tab;
  void router.replace({ path: route.path, query, hash: route.hash });
}

const step = ref(0);
const selected = ref(0);
const index = ref(0);
const lesson = computed(() => demoLessons[selected.value]!);
const page = computed(() => lesson.value.pages[index.value]!);
const game = computed(() => rounds(lesson.value.book));
const guess = ref('');
const playing = ref('');
const failed = ref(false);
const card = ref<(typeof lesson.value.words)[number]>();
const busy = ref(false);
const missing = ref(false);

const stepperItems = computed(() =>
  demoSteps.map(([cn, eng], i) => ({
    id: String(i),
    title: tr(cn, eng),
    done: i < step.value,
  })),
);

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
  index.value = (index.value + delta + lesson.value.pages.length) % lesson.value.pages.length;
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
  <PublicShell
    show-page-header
    :title="tr('体验绘本馆', 'Story Experience')"
    :subtitle="
      tr(
        '预制示范内容 · 无需注册，不计入公益统计',
        'Prepared examples · No sign-up · Excluded from pilot data',
      )
    "
  >
    <div class="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 sm:px-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <UiTabs
          :model-value="activeTab"
          :items="tabs"
          :aria-label="tr('体验方式', 'Experience mode')"
          class="flex-1"
          @update:model-value="switchTab"
        />
        <UiButton
          v-if="activeTab === 'interactive'"
          variant="ghost"
          size="sm"
          :disabled="busy"
          @click="reset"
        >
          <UiIcon name="refresh" :size="16" />
          <span>{{ tr('重新开始', 'Start over') }}</span>
        </UiButton>
      </div>

      <!-- Tab 1: Interactive 3-minute demo -->
      <section v-if="activeTab === 'interactive'" class="space-y-6">
        <UiStepper
          :steps="stepperItems"
          :current="String(step)"
          :clickable="!busy"
          :aria-label="tr('跳到任一步', 'Jump to a step')"
          @select="(id) => move(Number(id))"
        />

        <!-- Step 0: Choose Story -->
        <div v-if="step === 0" class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <button
            v-for="(s, i) in demoLessons"
            :key="s.id"
            type="button"
            :aria-pressed="selected === i"
            :class="[
              'flex flex-col gap-4 rounded-[var(--radius-card)] border-2 bg-surface p-5 text-left transition-all cursor-pointer',
              selected === i
                ? 'border-forest shadow-[0_6px_0_var(--color-forest)]'
                : 'border-border hover:border-border-strong',
            ]"
            @click="selected = i"
          >
            <div class="overflow-hidden rounded-2xl bg-mint/45 p-3">
              <img
                :src="s.pages[0]!.imageUrl"
                alt=""
                class="mx-auto h-48 w-full object-contain sm:h-56"
              />
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-serif text-xl font-bold text-ink">
                  {{ tr(s.book.titleZh, s.book.title) }}
                </h2>
                <UiBadge v-if="selected === i" tone="forest">
                  <UiIcon name="check" :size="13" />
                  <span>{{ tr('已选择', 'Selected') }}</span>
                </UiBadge>
              </div>
              <p class="text-sm leading-relaxed text-ink-muted">{{ tr(s.story, s.gloss) }}</p>
            </div>
          </button>
        </div>

        <!-- Steps 1–5: Open Book Spread -->
        <UiCard v-else variant="default" padding="none" class="overflow-hidden">
          <div class="grid grid-cols-1 md:grid-cols-2">
            <div
              class="flex items-center justify-center bg-[linear-gradient(180deg,#d6ecef_0%,#eef5e2_76%,#cfe4bc_100%)] p-6 sm:p-8"
            >
              <img
                :src="page.imageUrl"
                width="640"
                height="460"
                :alt="tr(page.zh, page.en)"
                class="max-h-72 w-full object-contain md:max-h-96"
              />
            </div>

            <div class="flex flex-col justify-center gap-4 p-6 sm:p-8 lg:p-10">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-serif text-xl font-bold text-ink">
                  {{ tr(lesson.book.titleZh, lesson.book.title) }}
                </h2>
                <UiBadge v-if="step === 2" tone="mint">
                  {{ tr('第', 'Page') }} {{ index + 1 }} / {{ lesson.pages.length }}
                </UiBadge>
              </div>

              <!-- Step 1: Adapt -->
              <template v-if="step === 1">
                <p class="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                  {{ tr('中文讲述 · 虚构示例', 'A fictional memory in Chinese') }}
                </p>
                <blockquote
                  lang="zh-CN"
                  class="rounded-2xl border-l-4 border-terracotta bg-terracotta-soft px-4 py-3 text-base leading-relaxed text-ink"
                >
                  {{ lesson.story }}
                </blockquote>
                <p class="text-sm text-ink-muted">
                  {{
                    tr(
                      '给角色取一个化名，再把动作拆成短句。成人核对事实和词义，才交给孩子。',
                      'Use a made-up name. Give each action its own sentence. An adult checks the details and vocabulary first.',
                    )
                  }}
                </p>
                <div class="rounded-2xl border border-border bg-paper p-4">
                  <p class="font-display text-2xl font-extrabold text-ink" lang="en">
                    {{ page.en }}
                  </p>
                  <p class="mt-1 text-base text-ink-muted" lang="zh-CN">{{ page.zh }}</p>
                </div>
              </template>

              <!-- Step 2: Read -->
              <template v-else-if="step === 2">
                <div aria-live="polite" aria-atomic="true" class="space-y-2">
                  <p
                    class="font-display text-2xl font-extrabold leading-snug text-ink sm:text-3xl"
                    lang="en"
                  >
                    <template v-for="(part, i) in page.parts" :key="i">
                      <button
                        v-if="part.card"
                        type="button"
                        :aria-pressed="card?.word === part.card.word"
                        :class="[
                          'inline-flex min-h-11 items-center rounded-md px-0.5 font-inherit transition-colors cursor-pointer',
                          'shadow-[inset_0_-4px_0_var(--color-terracotta)] hover:bg-terracotta-soft',
                          card?.word === part.card.word
                            ? 'bg-terracotta-soft text-terracotta-deep'
                            : '',
                        ]"
                        @click="listen(part.card)"
                      >
                        {{ part.text }}
                      </button>
                      <template v-else>{{ part.text }}</template>
                    </template>
                  </p>
                  <p class="text-lg text-ink-muted" lang="zh-CN">{{ page.zh }}</p>
                </div>

                <div>
                  <UiButton variant="primary" size="lg" @click="listen()">
                    <UiIcon :name="playing === page.audioUrl ? 'stop' : 'play'" :size="18" />
                    <span>
                      {{
                        playing === page.audioUrl
                          ? tr('停止朗读', 'Stop')
                          : tr('听这一句', 'Listen')
                      }}
                    </span>
                  </UiButton>
                </div>

                <div
                  role="status"
                  class="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-mint/70 px-4 py-3 text-sm text-ink"
                >
                  <template v-if="card">
                    <img :src="card.imageUrl" width="44" height="44" alt="" class="shrink-0" />
                    <div>
                      <strong class="font-display text-base font-extrabold" lang="en">
                        {{ card.word }}
                      </strong>
                      <span class="ml-2 text-ink-muted">{{ card.meaning }}</span>
                    </div>
                  </template>
                  <template v-else>
                    {{
                      tr(
                        '点有下划线的词，听发音、看词义。',
                        'Select an underlined word to hear it and see its meaning.',
                      )
                    }}
                  </template>
                </div>

                <nav
                  class="flex flex-wrap items-center gap-2.5"
                  :aria-label="tr('绘本翻页', 'Book pages')"
                >
                  <UiButton variant="secondary" :disabled="!index" @click="turn(-1)">
                    <UiIcon name="chevron-left" :size="16" />
                    <span>{{ tr('上一页', 'Previous page') }}</span>
                  </UiButton>
                  <UiButton variant="secondary" @click="turn(1)">
                    <span>
                      {{
                        index === lesson.pages.length - 1
                          ? tr('再读一遍', 'Read again')
                          : tr('下一页', 'Next page')
                      }}
                    </span>
                    <UiIcon name="chevron-right" :size="16" />
                  </UiButton>
                </nav>
              </template>

              <!-- Step 3: Words -->
              <template v-else-if="step === 3">
                <p class="text-sm text-ink-muted">
                  {{
                    tr(
                      '点词卡听读，回到它出现的那一页。',
                      'Choose a word to hear it and find its page.',
                    )
                  }}
                </p>
                <div class="flex flex-wrap gap-2.5">
                  <UiButton
                    v-for="(w, i) in lesson.words"
                    :key="w.word"
                    variant="secondary"
                    :pressed="card?.word === w.word"
                    @click="
                      index = lesson.book.words[i]!.line;
                      listen(w);
                    "
                  >
                    {{ w.word }}
                  </UiButton>
                </div>
                <div
                  role="status"
                  class="flex min-h-20 items-center gap-3 rounded-2xl border border-border bg-mint/70 px-4 py-3"
                >
                  <template v-if="card">
                    <img :src="card.imageUrl" width="52" height="52" alt="" class="shrink-0" />
                    <strong class="font-display text-lg text-ink">
                      {{ card.word }} · {{ card.meaning }}
                    </strong>
                  </template>
                  <template v-else>
                    <span class="text-sm text-ink-muted">
                      {{ tr('先猜猜词义吧！', 'Can you guess the meaning?') }}
                    </span>
                  </template>
                </div>
                <p v-if="card" lang="en" class="font-display text-xl font-bold text-forest">
                  {{ page.en }}
                </p>
              </template>

              <!-- Step 4: Game -->
              <template v-else-if="step === 4">
                <p class="text-sm text-ink-muted">
                  {{
                    tr('选一个英文词，补全最后一句。', 'Which word completes the last sentence?')
                  }}
                </p>
                <p lang="en" class="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                  {{ game.blank }}
                </p>
                <div class="flex flex-wrap gap-2.5">
                  <UiButton
                    v-for="choice in game.endings"
                    :key="choice"
                    variant="secondary"
                    size="lg"
                    :pressed="choice === guess"
                    @click="guess = choice"
                  >
                    {{ choice }}
                  </UiButton>
                </div>
                <UiAlert v-if="guess" :tone="guess === game.last.en ? 'success' : 'warning'">
                  {{
                    guess === game.last.en
                      ? tr('答对了！', 'That’s right! ') + game.last.example
                      : tr('再试试，想想「', 'Try again. Look for “') +
                        game.last.zh +
                        tr('」怎么说。', '”.')
                  }}
                </UiAlert>
              </template>

              <!-- Step 5: Download -->
              <template v-else-if="step === 5">
                <p class="text-sm leading-relaxed text-ink-muted">
                  {{
                    tr(
                      '把五句话、五个单词和插图带走，和朋友再讲一遍。',
                      'Keep the five sentences, vocabulary and pictures. Tell the story again with a friend.',
                    )
                  }}
                </p>
                <div>
                  <UiButton variant="primary" size="lg" :loading="busy" @click="download">
                    <UiIcon name="download" :size="18" />
                    <span>
                      {{
                        busy
                          ? tr('正在排版…', 'Preparing…')
                          : tr('下载示范绘本 PNG', 'Download sample PNG')
                      }}
                    </span>
                  </UiButton>
                </div>
                <UiAlert v-if="missing" tone="danger">
                  {{ tr('下载失败，请检查连接后重试。', 'Check your connection and try again.') }}
                </UiAlert>
                <p class="text-sm text-ink-muted">
                  {{
                    tr(
                      'TellTale 为流动儿童设计小组英语课堂。正式试点正在筹备。',
                      'TellTale is designed for English story groups for children from migrant families. The first pilot is in preparation.',
                    )
                  }}
                </p>
                <RouterLink
                  :to="link('/', '#origin')"
                  class="inline-flex items-center gap-1.5 text-sm font-semibold text-forest no-underline hover:underline"
                >
                  <span>{{ tr('了解项目', 'About the project') }}</span>
                  <UiIcon name="arrow-right" :size="15" />
                </RouterLink>
              </template>

              <UiAlert v-if="failed" tone="warning">
                {{
                  tr(
                    '朗读暂时不可用，可以看图一起读。',
                    'Audio unavailable. Read along with the pictures.',
                  )
                }}
              </UiAlert>
            </div>
          </div>
        </UiCard>

        <!-- Step controls -->
        <nav
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3"
          :aria-label="tr('演示步骤', 'Lesson steps')"
        >
          <UiButton variant="secondary" :disabled="step === 0 || busy" @click="move(step - 1)">
            <UiIcon name="chevron-left" :size="16" />
            <span>{{ tr('上一步', 'Back') }}</span>
          </UiButton>
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <UiIcon name="clock" :size="15" />
            {{ tr('建议', 'Allow') }} {{ demoSteps[step]![2] }} {{ tr('秒', 'seconds') }}
          </span>
          <UiButton v-if="step < 5" variant="warm" @click="move(step + 1)">
            <span>{{ tr('下一步', 'Next') }}</span>
            <UiIcon name="arrow-right" :size="16" />
          </UiButton>
          <UiButton v-else variant="warm" :disabled="busy" @click="reset">
            <UiIcon name="refresh" :size="16" />
            <span>{{ tr('再体验一次', 'Try again') }}</span>
          </UiButton>
        </nav>

        <!-- Secondary CTA bar -->
        <UiCard
          variant="subtle"
          padding="sm"
          class="flex flex-wrap items-center justify-between gap-3"
        >
          <p class="text-sm text-ink-muted">
            {{
              tr(
                '准备带孩子上课？进入工作台或直接开一节免注册临时课。',
                'Ready to teach? Open the volunteer workspace or launch a temporary lesson.',
              )
            }}
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <UiButton variant="primary" size="sm" to="/teach">
              <span>{{ tr('进入志愿者工作台', 'Teaching workspace') }}</span>
            </UiButton>
            <UiButton variant="secondary" size="sm" to="/course?mode=custom">
              <span>{{ tr('开一节临时课', 'Temporary lesson') }}</span>
            </UiButton>
          </div>
        </UiCard>
      </section>

      <!-- Tab 2: Classic Stories Bookshelf -->
      <section
        v-else
        id="classic-stories"
        class="space-y-6"
        aria-labelledby="classic-stories-title"
      >
        <div class="space-y-1.5">
          <h2 id="classic-stories-title" class="font-serif text-2xl font-bold text-ink">
            {{ tr('经典双语故事书架', 'Classic stories bookshelf') }}
          </h2>
          <p class="text-sm text-ink-muted">
            {{
              tr(
                '选择一本进入临时课堂，由成人设置六位口令后即可开始听读与练习。',
                'Pick a book to open a temporary lesson in Chinese. An adult sets the classroom code before reading.',
              )
            }}
          </p>
        </div>

        <ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="id in CLASSIC_STORY_IDS" :key="id">
            <RouterLink
              :to="{ path: '/course', query: { sample: id } }"
              class="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface no-underline shadow-[var(--shadow-card)] transition-all hover:border-forest hover:-translate-y-0.5"
            >
              <div class="overflow-hidden bg-surface-subtle">
                <img
                  :src="classicArtwork(id)"
                  :alt="en ? CLASSIC_STORIES[id].titleEn : CLASSIC_STORIES[id].title"
                  loading="lazy"
                  class="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div class="flex flex-1 flex-col justify-between gap-2 p-5">
                <div>
                  <strong class="block font-serif text-lg font-bold text-ink" lang="zh-CN">
                    {{ CLASSIC_STORIES[id].title }}
                  </strong>
                  <span
                    class="mt-0.5 block font-display text-sm font-bold text-ink-muted"
                    lang="en"
                  >
                    {{ CLASSIC_STORIES[id].titleEn }}
                  </span>
                </div>
                <span class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-forest">
                  <span>{{ tr('进入临时课堂阅读', 'Open in classroom') }}</span>
                  <UiIcon name="arrow-right" :size="14" />
                </span>
              </div>
            </RouterLink>
          </li>
        </ul>

        <p class="text-xs text-ink-muted">
          {{
            tr(
              '选自《伊索寓言》，课堂版为双语改编。插图',
              'Bilingual adaptations of Aesop’s Fables. Illustrations by',
            )
          }}
          {{ AESOP_ART_CREDIT }} ·
          <a :href="AESOP_EDITION_URL" class="text-forest underline underline-offset-2">
            {{ tr('查看馆藏原版', 'See the original edition') }}
          </a>
        </p>
      </section>
    </div>
  </PublicShell>
</template>
