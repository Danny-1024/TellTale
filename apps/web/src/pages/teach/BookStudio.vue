<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  checkNarrative,
  sampleBook,
  validateBook,
  type OrgPlan,
  type OrgSession,
  type StoryBook,
} from '@telltale/contracts';
import AdultRecordingPanel from '../../course/AdultRecordingPanel.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiField, UiIcon, UiStepper } from '../../ui';
import BookEditor from './BookEditor.vue';
import {
  illustration,
  parkBook,
  type Edition,
  type Entry,
  type Library,
  type Photo,
} from './library';
import MediaPanel from './MediaPanel.vue';
import PhotoShelf from './PhotoShelf.vue';
import { useEditionPhoto } from './photos';
import BookExport from './print/BookExport.vue';
import PhotoSource from './print/PhotoSource.vue';
import type { Workspace } from './workspace';

const { desk, lesson, library } = defineProps<{
  desk: Workspace;
  lesson: OrgSession;
  library: Library;
}>();
const emit = defineEmits<{ back: [] }>();
const sessionId = lesson.sessionId;
const state = desk.state;
const prepared = lesson.phase === 'prepared';
const plan = ref<OrgPlan>();
const edition = ref<Edition>();
const entry = ref<Entry>('life');
const recordingOpen = ref(false);
const recordingRound = ref(0);
const original = ref('');
const preview = ref('');
const consent = ref(false);
const checked = ref(false);
const pretest = ref(false);
const draft = ref<StoryBook>();
const photo = ref<Photo>();
const message = ref('');
const opening = ref(false);

const media = computed(() => library.assets(sessionId, edition.value?.version ?? 0));
const verify = useEditionPhoto(desk, sessionId, edition, media);
const book = computed(() => edition.value?.book);
const labels = {
  life: { title: '生活讲述', hint: '从孩子真实经历出发' },
  picture: { title: '看图讲故事', hint: '从授权摄影作品观察创作' },
  fiction: { title: '虚构故事', hint: '用想象编一个安全故事' },
} as const;
const busy = computed(() => state.busy || opening.value);
const grade = computed(() => plan.value?.grade ?? 2);

const studioStep = computed(() => {
  if (book.value && edition.value) return 'publish';
  if (draft.value) return 'review';
  return 'story';
});

const stepperItems = computed(() => [
  { id: 'story', title: '选起点与讲述', done: Boolean(draft.value || book.value) },
  { id: 'review', title: '校对与锁定', done: Boolean(book.value) },
  { id: 'publish', title: '音画与导出', done: false },
]);

watch([entry, original], () => {
  preview.value = '';
  consent.value = false;
  checked.value = pretest.value = false;
});
watch(
  draft,
  () => {
    checked.value = pretest.value = false;
  },
  { deep: true },
);

onMounted(() =>
  desk.run(async () => {
    edition.value = await desk.request<Edition>('book', { sessionId });
    if (prepared) plan.value = await desk.request<OrgPlan>('plan', { planId: lesson.planId });
  }),
);

function replacePhoto(next?: Photo) {
  if (photo.value) URL.revokeObjectURL(photo.value.url);
  photo.value = next;
  consent.value = checked.value = pretest.value = false;
}
onBeforeUnmount(() => replacePhoto());

function start(mode: Entry) {
  recordingOpen.value = false;
  recordingRound.value++;
  replacePhoto();
  entry.value = mode;
  original.value = '';
  draft.value = undefined;
  message.value = '';
}

function preset() {
  draft.value =
    entry.value === 'fiction' ? parkBook() : sampleBook(entry.value === 'life' ? 'cake' : 'bird');
  message.value = '已载入预置课。请按讲述逐句修改，核对原意。';
}

function inspect() {
  preview.value = '';
  state.error = '';
  try {
    preview.value = checkNarrative(original.value);
  } catch (e) {
    state.error = (e as Error).message;
  }
}

function generate() {
  if (!consent.value || !preview.value) return;
  void desk.run(async () => {
    const result = await desk.request<{ book: StoryBook }>(
      'book-generate',
      { sessionId, entry: entry.value, text: preview.value, consent: true },
      edition.value!.version,
    );
    draft.value = validateBook(result.book, grade.value);
    message.value = '文字检查通过。请核实原意和文化细节。';
  });
}

async function transcribe(blob: Blob, signal: AbortSignal) {
  const { normalizeVoice } = await import('../../course/voice');
  const { bytes, durationMs } = await normalizeVoice(blob, signal);
  let data = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    data += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  signal.throwIfAborted();
  const result = await desk.request<{ text: string }>(
    'book-asr',
    { sessionId, duration: durationMs, consent: true, audio: btoa(data) },
    edition.value!.version,
    signal,
  );
  if (!signal.aborted) await desk.loadBudget().catch(() => undefined);
  return result.text;
}

function approve() {
  if (!checked.value || !pretest.value || !draft.value) return;
  void desk.run(async () => {
    const normalized = validateBook(draft.value, grade.value);
    const saved = await desk.request<Edition>(
      'book-approve',
      {
        sessionId,
        entry: entry.value,
        book: normalized,
        consent: true,
        pretest: true,
        ...(photo.value?.photoId ? { photoId: photo.value.photoId } : {}),
      },
      edition.value!.version,
    );
    edition.value = saved;
    if (photo.value?.photoId) replacePhoto();
    else if (photo.value) {
      media.value.photo = photo.value;
      photo.value = undefined;
    }
    draft.value = undefined;
    original.value = preview.value = '';
    state.notice = '绘本已锁定。返回小组课堂即可开始上课。';
  });
}

function reset() {
  void desk.run(async () => {
    const prior = edition.value!;
    const next = await desk.request<Edition>('book-reset', { sessionId }, prior.version);
    library.clear(sessionId);
    edition.value = next;
    entry.value = prior.entry!;
    draft.value = prior.book!;
    message.value = '旧审核、音频及插图已失效。请重新核对并确认。';
  });
}

function withdraw() {
  if (edition.value?.photoId) {
    void desk.run(async () => {
      const { version, photoId } = edition.value!;
      edition.value = await desk.request<Edition>('book-unlink', { sessionId, photoId }, version);
    });
    return;
  }
  if (media.value.photo) URL.revokeObjectURL(media.value.photo.url);
  delete media.value.photo;
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <UiBadge tone="warm" dot>
          {{ lesson.groupId }} 组 · {{ lesson.size }} 人 · {{ lesson.minutes }} 分钟
        </UiBadge>
        <h1 class="font-serif text-2xl font-bold text-ink sm:text-3xl">
          {{ prepared ? '为这节课做一本书' : '带走我们的故事' }}
        </h1>
      </div>
      <UiButton variant="secondary" size="sm" :disabled="busy" @click="emit('back')">
        <UiIcon name="chevron-left" :size="16" />
        <span>返回今日课堂</span>
      </UiButton>
    </div>

    <UiStepper :steps="stepperItems" :current="studioStep" aria-label="制作绘本步骤" />

    <!-- Step 3: Publish / Media / Export -->
    <div v-if="book && edition" class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <UiCard variant="default" padding="lg" as="article" class="space-y-4 lg:col-span-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <UiBadge tone="mint" dot>
            已审核 · 第 {{ edition.version }} 版 · {{ labels[edition.entry!].title }}
          </UiBadge>
        </div>
        <img
          :src="illustration(book, media)"
          alt="本课插画"
          class="max-h-72 w-full rounded-2xl bg-paper object-contain p-2"
        />
        <h2 class="font-serif text-2xl font-bold text-ink">
          {{ book.titleZh }} · {{ book.title }}
        </h2>
        <div class="space-y-2.5 border-t border-border pt-3 text-sm">
          <p v-for="(line, i) in book.lines" :key="i">
            <strong lang="en" class="font-display text-base text-ink">{{ line.en }}</strong>
            <br />
            <span class="text-ink-muted">{{ line.zh }}</span>
          </p>
        </div>
        <p
          v-if="book.culture"
          class="rounded-r-xl border-l-4 border-terracotta bg-terracotta-soft px-3.5 py-2.5 text-xs text-ink"
        >
          {{ book.culture.name }} · {{ book.culture.description }}（{{ book.culture.source }}）
        </p>
        <p class="rounded-xl bg-mint/60 px-3.5 py-2 font-display text-sm font-bold text-forest">
          {{ book.words.map((w) => w.en).join(' · ') }}
        </p>
        <div class="flex flex-wrap gap-2 pt-1">
          <UiButton v-if="prepared" variant="secondary" size="sm" :disabled="busy" @click="reset">
            撤销审核并改稿
          </UiButton>
          <UiButton
            v-if="media.photo"
            variant="danger"
            size="sm"
            :disabled="busy"
            @click="withdraw"
          >
            撤下照片，改用基础素材
          </UiButton>
        </div>
      </UiCard>

      <div class="space-y-5 lg:col-span-6">
        <BookExport
          v-if="!prepared"
          :key="edition.version"
          :book="book"
          :artwork="illustration(book, media)"
          :pages="media.pages"
          :credit="media.cover ? 'OpenAI · 成人审核' : media.photo?.credit || 'TellTale · 基础插画'"
          :verify="verify"
        />
        <MediaPanel
          :book="book"
          :desk="desk"
          :library="library"
          :prepared="prepared"
          :session-id="sessionId"
          :version="edition.version"
          @pending="opening = $event"
        />
      </div>
    </div>

    <!-- Step 2: Review & Approve -->
    <div
      v-else-if="draft && prepared && plan"
      class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      <UiCard
        variant="subtle"
        padding="lg"
        as="aside"
        class="space-y-4 lg:sticky lg:top-6 lg:col-span-5"
      >
        <UiBadge tone="mint">实时绘本预览</UiBadge>
        <h2 class="font-serif text-xl font-bold text-ink">
          {{ draft.titleZh || '未命名绘本' }}
        </h2>
        <p lang="en" class="font-display text-sm font-bold text-forest">{{ draft.title }}</p>
        <div class="space-y-2.5 border-t border-border pt-3 text-sm">
          <p v-for="(line, i) in draft.lines" :key="i">
            <strong lang="en" class="font-display text-ink">{{ line.en || '…' }}</strong>
            <br />
            <span class="text-xs text-ink-muted">{{ line.zh || '…' }}</span>
          </p>
        </div>
        <p class="text-xs text-ink-muted">
          {{ grade }} 年级 · 每句最多 {{ grade <= 2 ? 8 : grade <= 4 ? 12 : 16 }} 词 · 3–5 句 · 5
          个目标词
        </p>
      </UiCard>

      <UiCard variant="accented" padding="lg" as="article" class="space-y-5 lg:col-span-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold text-ink">校对双语内容与前测确认</h2>
          <UiButton variant="ghost" size="sm" :disabled="busy" @click="start(entry)">
            放弃草稿，重选起点
          </UiButton>
        </div>
        <UiAlert v-if="message" tone="info">{{ message }}</UiAlert>
        <fieldset :disabled="busy" class="space-y-4 border-0 p-0">
          <BookEditor v-model="draft" />
          <div class="space-y-2 border-t border-border pt-4">
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-paper px-3.5 py-2.5 text-sm text-ink"
            >
              <input v-model="checked" type="checkbox" class="mt-0.5 h-4 w-4 accent-forest" />
              <span>已逐句核对事实、翻译、文化来源与授权，内容适合儿童，无身份信息。</span>
            </label>
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-paper px-3.5 py-2.5 text-sm text-ink"
            >
              <input v-model="pretest" type="checkbox" class="mt-0.5 h-4 w-4 accent-forest" />
              <span>已收齐独立前测或标记缺测，允许展示答案。</span>
            </label>
          </div>
          <UiButton
            variant="primary"
            size="lg"
            block
            :loading="busy"
            :disabled="!checked || !pretest"
            @click="approve"
          >
            确认本版绘本
          </UiButton>
        </fieldset>
      </UiCard>
    </div>

    <!-- Step 1: Story Entry & Draft -->
    <UiCard
      v-else-if="edition && prepared && plan"
      variant="accented"
      padding="lg"
      as="article"
      class="mx-auto w-full max-w-4xl space-y-6"
    >
      <div class="space-y-2">
        <h2 class="text-lg font-bold text-ink">选择故事的起点</h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            v-for="(info, key) in labels"
            :key="key"
            type="button"
            :disabled="busy"
            :aria-pressed="entry === key"
            :class="[
              'flex flex-col gap-1 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer disabled:opacity-50',
              entry === key
                ? 'border-forest bg-mint/60'
                : 'border-border bg-paper hover:border-border-strong',
            ]"
            @click="start(key)"
          >
            <strong class="text-base font-bold text-ink">{{ info.title }}</strong>
            <span class="text-xs text-ink-muted">{{ info.hint }}</span>
          </button>
        </div>
      </div>

      <div
        v-if="entry === 'picture'"
        class="space-y-4 rounded-2xl border border-border bg-paper p-4"
      >
        <div v-if="!photo" class="flex flex-wrap items-center gap-4">
          <img
            src="/branch.svg"
            alt="树叶间的小鸟"
            class="h-28 w-40 rounded-xl bg-surface object-contain p-2"
          />
          <p class="max-w-sm text-sm text-ink-muted">
            <strong class="block text-ink">示例插画</strong>
            小鸟停在哪里？风吹过时你看到了什么？
          </p>
        </div>
        <PhotoSource
          :grade="grade"
          :photo="photo"
          @select="replacePhoto"
          @remove="replacePhoto()"
        />
        <PhotoShelf
          :desk="desk"
          :grade="grade"
          :photo="photo"
          @select="replacePhoto"
          @remove="replacePhoto()"
        />
      </div>

      <p class="text-xs leading-relaxed text-ink-muted">
        由成人整理自愿讲述，保留动作和感受，删除姓名、学校、地址、联系方式和可定位的组合。也可以跳过，直接载入预置课。
      </p>

      <details
        :key="recordingRound"
        class="rounded-2xl border border-border bg-paper px-4 py-3"
        @toggle="recordingOpen = ($event.currentTarget as HTMLDetailsElement).open"
      >
        <summary class="cursor-pointer text-sm font-bold text-ink">由成人录音代述（可选）</summary>
        <p class="mt-2 text-xs text-ink-muted">收起或切换故事起点会清除录音及未添加的转写。</p>
        <div v-if="recordingOpen" class="mt-3">
          <AdultRecordingPanel
            :disabled="busy"
            voice-enabled
            :org-transcribe="transcribe"
            @transcribed="original = $event"
          />
        </div>
      </details>

      <UiField label="故事草稿 · 仅本页" for-id="studio-draft">
        <textarea
          id="studio-draft"
          v-model="original"
          :disabled="busy"
          rows="4"
          maxlength="300"
          placeholder="我和奶奶做红桃粿。我用木头模具压出花纹。"
          class="w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink"
        />
      </UiField>

      <div class="flex flex-wrap items-center gap-3">
        <UiButton variant="secondary" :disabled="busy" @click="inspect">检查并预览</UiButton>
        <UiButton variant="warm" :disabled="busy" @click="preset">
          使用预置课 ·
          {{
            entry === 'fiction'
              ? '公园的早晨（含音频）'
              : entry === 'life'
                ? '红桃粿'
                : '树上的小鸟'
          }}
        </UiButton>
      </div>

      <UiCard v-if="preview" variant="subtle" padding="md" class="space-y-3">
        <strong class="block text-sm font-bold text-ink">DeepSeek 将收到以下故事和教学设置</strong>
        <p class="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink">
          {{ preview }}
        </p>
        <p class="text-xs text-ink-muted">
          {{ entry }} · {{ grade }} 年级 · {{ plan.level }} · {{ plan.size }} 人 ·
          {{ plan.minutes }}
          分钟。生成后将再次发送故事与候选绘本进行文字审核。不会发送照片和学习编号。
        </p>
        <label class="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
          <input v-model="consent" type="checkbox" class="h-4 w-4 accent-forest" />
          <span>已核对去标识内容，同意本次发送</span>
        </label>
        <UiButton variant="primary" :loading="busy" :disabled="!consent" @click="generate">
          生成分级故事
        </UiButton>
      </UiCard>
    </UiCard>

    <UiAlert v-else-if="edition && !prepared" tone="info">本课没有已确认的绘本。</UiAlert>
  </section>
</template>
