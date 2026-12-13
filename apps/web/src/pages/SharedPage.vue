<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { wordResultLabels } from '@telltale/contracts';
import SitePage from './SitePage.vue';

type Item = {
  title?: string;
  finishedAt?: string;
  sentences?: { en: string; zh: string }[];
  attemptCount?: number;
  words?: {
    word: string;
    status: keyof typeof wordResultLabels;
    independentCount: number;
    supportedCount: number;
  }[];
};
type Shared = { scope: 'course' | 'words' | 'artwork'; expiresAt: string; items: Item[] };
const router = useRouter();
const token = location.hash.slice(1);
const valid = /^[a-f0-9]{64}$/.test(token);
const code = ref(''),
  message = ref(''),
  busy = ref(false),
  needsCode = ref(false);
const content = ref<Shared | null>(null),
  image = ref('');
let generation = 0,
  timer: ReturnType<typeof setTimeout> | undefined;
function discard() {
  generation++;
  if (timer) clearTimeout(timer);
  if (image.value) URL.revokeObjectURL(image.value);
  image.value = '';
  content.value = null;
  code.value = '';
  needsCode.value = busy.value = false;
}
// 链接仅在当前页内存使用。浏览器恢复页面或从后台切回时先重新验证，再显示原来的内容。
async function read(submit = false) {
  if (!valid) {
    message.value = '请打开成人交给你的完整分享链接。';
    return;
  }
  if (busy.value) return;
  const key = ++generation;
  message.value = '';
  busy.value = true;
  const view = {
    headers: { 'X-Share-Link': token },
    cache: 'no-store',
    credentials: 'same-origin',
    signal: AbortSignal.timeout(15000),
  } as const;
  try {
    if (submit) {
      const response = await fetch('/api/v1/shared/verify', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'X-Telltale-Request': '1' },
        signal: view.signal,
        body: JSON.stringify({ token, code: code.value.trim() }),
      });
      if (key !== generation) return;
      code.value = '';
      if (!response.ok) {
        message.value = (await response.json()).error?.message ?? '验证未通过。';
        return;
      }
    }
    const response = await fetch('/api/v1/shared/content', view);
    if (key !== generation) return;
    if (!response.ok) {
      const { error } = await response.json();
      if (key !== generation) return;
      discard();
      needsCode.value = error?.code === 'RECIPIENT_REQUIRED';
      message.value = needsCode.value ? '' : (error?.message ?? '内容已不可用。');
      return;
    }
    const data: Shared = await response.json();
    if (key !== generation) return;
    if (data.scope === 'artwork' && !image.value) {
      const picture = await fetch('/api/v1/shared/artwork', view);
      if (!picture.ok || picture.headers.get('Content-Type') !== 'image/png')
        throw new Error('绘本已不可用。');
      const file = await picture.blob();
      if (key !== generation) return;
      image.value = URL.createObjectURL(file);
    }
    content.value = data;
    needsCode.value = false;
    timer = setTimeout(
      () => void read(),
      Math.max(500, Math.min(30000, Date.parse(data.expiresAt) - Date.now())),
    );
  } catch (error) {
    if (key !== generation) return;
    discard();
    message.value =
      error instanceof TypeError || error instanceof DOMException
        ? '连接中断，请重新读取。'
        : '无法读取这份分享，请联系分享人。';
  } finally {
    if (key === generation) busy.value = false;
  }
}
function visible() {
  if (document.hidden) {
    discard();
    return;
  }
  void read();
}
onMounted(async () => {
  await router.replace({ path: '/shared', hash: '' });
  document.addEventListener('visibilitychange', visible);
  window.addEventListener('pagehide', discard);
  window.addEventListener('pageshow', visible);
  if (!document.hidden) void read();
});
onUnmounted(() => {
  discard();
  document.removeEventListener('visibilitychange', visible);
  window.removeEventListener('pagehide', discard);
  window.removeEventListener('pageshow', visible);
});
</script>

<template>
  <SitePage title="查看指定分享">
    <section class="paper-card recipient">
      <p v-if="busy && !content" role="status">正在验证分享权限。</p>
      <p v-if="message" role="alert">{{ message }}</p>
      <form v-if="needsCode" @submit.prevent="read(true)">
        <p>请向分享人单独获取一次性接收码。验证成功后，请在同一个浏览器中重新打开原链接查看。</p>
        <label for="recipient-code">一次性接收码</label>
        <input
          id="recipient-code"
          v-model.trim="code"
          type="password"
          minlength="32"
          maxlength="32"
          autocomplete="off"
          required
        />
        <button class="button primary" :disabled="busy || code.length !== 32">验证并查看</button>
      </form>
      <button v-else-if="message && valid && !busy" class="button outline" @click="read()">
        重新读取
      </button>
      <template v-if="content">
        <h2>
          {{
            content.scope === 'artwork'
              ? '分享的绘本'
              : content.scope === 'words'
                ? '词语练习记录'
                : '分享的英语课'
          }}
        </h2>
        <p class="small">
          只读分享，有效至 {{ new Date(content.expiresAt).toLocaleString('zh-CN') }}。请勿转发。
        </p>
        <article v-for="(item, i) in content.items" :key="i">
          <h3 v-if="item.title" lang="en">{{ item.title }}</h3>
          <p v-if="item.finishedAt">{{ new Date(item.finishedAt).toLocaleString('zh-CN') }}</p>
          <p v-if="item.attemptCount !== undefined" class="small">
            本次作答 {{ item.attemptCount }} 次
          </p>
          <p v-for="(sentence, k) in item.sentences" :key="k">
            <strong lang="en">{{ sentence.en }}</strong
            ><br />{{ sentence.zh }}
          </p>
          <ul v-if="item.words">
            <li v-for="(word, k) in item.words" :key="k">
              <strong lang="en">{{ word.word }}</strong> · {{ wordResultLabels[word.status] }} ·
              独立正确 {{ word.independentCount }} 次，支持或重做后正确 {{ word.supportedCount }} 次
            </li>
          </ul>
        </article>
        <img v-if="image" :src="image" :alt="content.items[0]?.title + ' 的英语绘本'" />
      </template>
    </section>
  </SitePage>
</template>
<style scoped>
.recipient {
  max-width: 44rem;
  overflow-wrap: anywhere;
}
.recipient form {
  display: grid;
  gap: 1rem;
  justify-items: start;
}
.recipient input {
  width: 100%;
  min-width: 0;
  padding: 0.8rem;
  border: 2px solid var(--control-border);
  border-radius: 12px;
}
.recipient article {
  border-top: 1px solid var(--line);
  margin-top: 1rem;
  line-height: 1.7;
}
.recipient li {
  margin-block: 0.8rem;
}
.recipient img {
  display: block;
  width: 100%;
  height: auto;
}
</style>
