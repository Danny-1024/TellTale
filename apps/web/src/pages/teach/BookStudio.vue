<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import {
  checkNarrative,
  sampleBook,
  validateBook,
  type OrgSession,
  type OrgPlan,
  type StoryBook,
} from '@telltale/contracts';
import type { Workspace } from './workspace';
import {
  parkBook,
  illustration,
  type Edition,
  type Entry,
  type Library,
  type Photo,
} from './library';
import AdultRecordingPanel from '../../course/AdultRecordingPanel.vue';
import BookEditor from './BookEditor.vue';
import BookExport from './print/BookExport.vue';
import PhotoSource from './print/PhotoSource.vue';
import PhotoShelf from './PhotoShelf.vue';
import { useEditionPhoto } from './photos';
import MediaPanel from './MediaPanel.vue';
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
const labels = { life: '生活讲述', picture: '看图讲故事', fiction: '虚构故事' };
const busy = computed(() => state.busy || opening.value);
const grade = computed(() => plan.value?.grade ?? 2);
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
  for (let i = 0; i < bytes.length; i += 8192)
    data += String.fromCharCode(...bytes.subarray(i, i + 8192));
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
  <div class="stack">
    <div class="between">
      <div>
        <span class="flag"
          >{{ lesson.groupId }} 组 · {{ lesson.size }} 人 · {{ lesson.minutes }} 分钟</span
        >
        <h1>{{ prepared ? '为这节课做一本书' : '带走我们的故事' }}</h1>
      </div>
      <button :disabled="busy" @click="emit('back')">返回小组课堂</button>
    </div>
    <section v-if="book && edition" class="desk">
      <article class="sheet stack">
        <span class="flag"
          >已审核 · 第 {{ edition.version }} 版 · {{ labels[edition.entry!] }}</span
        >
        <img class="scene" :src="illustration(book, media)" alt="本课插画" />
        <h2 class="book-heading">{{ book.titleZh }} · {{ book.title }}</h2>
        <p v-for="(line, i) in book.lines" :key="i">{{ line.en }}<br />{{ line.zh }}</p>
        <p v-if="book.culture" class="hint">
          {{ book.culture.name }} · {{ book.culture.description }}（{{ book.culture.source }}）
        </p>
        <p>{{ book.words.map((w) => w.en).join(' · ') }}</p>
        <button v-if="prepared" :disabled="busy" @click="reset">撤销审核并改稿</button>
        <button v-if="media.photo" :disabled="busy" @click="withdraw">
          撤下照片，改用基础素材
        </button>
      </article>
      <div class="stack">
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
    </section>
    <section v-else-if="edition && prepared && plan" class="desk">
      <article class="sheet stack">
        <h2>01 · 选择故事的起点</h2>
        <div class="flex">
          <button
            v-for="(label, key) in labels"
            :key="key"
            :disabled="busy || !!draft"
            :aria-pressed="entry === key"
            @click="start(key)"
          >
            {{ label }}
          </button>
        </div>
        <template v-if="entry === 'picture'">
          <template v-if="!photo"
            ><img src="/branch.svg" class="scene" alt="树叶间的小鸟" /><strong
              >示例插画 · 小鸟停在哪里？风吹过时你看到了什么？</strong
            ></template
          >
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
        </template>
        <p class="hint">
          由成人整理自愿讲述，保留动作和感受，删除姓名、学校、地址、联系方式和可定位的组合。可以跳过，直接用预置课。
        </p>
        <details v-if="!draft">
          <summary>由成人录音代述</summary>
          <AdultRecordingPanel
            :disabled="busy"
            voice-enabled
            :org-transcribe="transcribe"
            @transcribed="original = $event"
          />
        </details>
        <label
          >故事草稿 · 仅本页<textarea
            v-model="original"
            :disabled="busy"
            rows="4"
            maxlength="300"
            placeholder="我和奶奶做红桃粿。我用木头模具压出花纹。"
          />
        </label>
        <button :disabled="busy" @click="inspect">检查并预览</button>
        <div v-if="preview" class="stack hint">
          <strong>DeepSeek 将收到以下故事和教学设置</strong>
          <p>{{ preview }}</p>
          <p>
            {{ entry }} · {{ grade }} 年级 · {{ plan.level }} · {{ plan.size }} 人 ·
            {{ plan.minutes }} 分钟
          </p>
          <small>生成后将再次发送故事与候选绘本进行文字审核。不会发送照片和学习编号。</small>
          <label class="option"
            ><input v-model="consent" type="checkbox" />已核对去标识内容，同意本次发送</label
          >
          <button class="action" :disabled="!consent || busy" @click="generate">
            生成分级故事
          </button>
        </div>
        <button v-if="!draft" class="action" :disabled="busy" @click="preset">
          使用预置课 ·
          {{
            entry === 'fiction'
              ? '公园的早晨（含音频）'
              : entry === 'life'
                ? '红桃粿'
                : '树上的小鸟'
          }}
        </button>
        <button v-else :disabled="busy" @click="start(entry)">放弃草稿，重新选择</button>
      </article>
      <article class="sheet stack">
        <h2>02 · 成人校对与前测</h2>
        <p class="sub">
          {{ grade }} 年级 · 每句最多 {{ grade <= 2 ? 8 : grade <= 4 ? 12 : 16 }} 词 · 3–5 句 · 5
          个目标词
        </p>
        <template v-if="draft">
          <p>{{ message }}</p>
          <fieldset :disabled="busy" class="stack">
            <BookEditor v-model="draft" />
            <label class="option"
              ><input
                v-model="checked"
                type="checkbox"
              />已逐句核对事实、翻译、文化来源与授权，内容适合儿童，无身份信息。</label
            >
            <label class="option"
              ><input
                v-model="pretest"
                type="checkbox"
              />已收齐独立前测或标记缺测，允许展示答案。</label
            >
            <button class="action" :disabled="!checked || !pretest || busy" @click="approve">
              确认本版绘本
            </button>
          </fieldset>
        </template>
        <template v-else
          ><img class="scene" src="/valley.svg" alt="" />
          <p>生成或选择预置课后，在这里编辑双语原句和词卡。</p></template
        >
      </article>
    </section>
    <p v-else-if="edition && !prepared" class="hint">本课没有已确认的绘本。</p>
  </div>
</template>
<style scoped>
.scene {
  width: 100%;
  max-height: 310px;
  object-fit: contain;
  border-radius: 16px;
  background: #f6f3e9;
}
button[aria-pressed='true'] {
  background: #24594d;
  color: white;
}
fieldset {
  border: none;
  padding: 0;
}
</style>
