<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { wordResultLabels } from '@telltale/contracts';
import PublicShell from '../layouts/PublicShell.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiField } from '../ui';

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
const code = ref('');
const message = ref('');
const busy = ref(false);
const needsCode = ref(false);
const content = ref<Shared | null>(null);
const image = ref('');
let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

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
  <PublicShell show-page-header narrow title="查看指定分享" subtitle="受保护的只读家庭分享视图">
    <div class="mx-auto w-full max-w-3xl px-4 pb-16 sm:px-6">
      <UiCard variant="accented" padding="lg" class="space-y-5">
        <UiAlert v-if="busy && !content" tone="info">正在验证分享权限…</UiAlert>
        <UiAlert v-if="message" tone="danger">{{ message }}</UiAlert>

        <form v-if="needsCode" class="space-y-4" @submit.prevent="read(true)">
          <p class="text-sm text-ink-muted">
            请向分享人单独获取一次性接收码。验证成功后，请在同一个浏览器中重新打开原链接查看。
          </p>
          <UiField label="一次性接收码" for-id="recipient-code" required>
            <input
              id="recipient-code"
              v-model.trim="code"
              type="password"
              minlength="32"
              maxlength="32"
              autocomplete="off"
              required
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink"
            />
          </UiField>
          <UiButton type="submit" variant="primary" :loading="busy" :disabled="code.length !== 32">
            验证并查看
          </UiButton>
        </form>

        <div v-else-if="message && valid && !busy">
          <UiButton variant="secondary" @click="read()">重新读取</UiButton>
        </div>

        <template v-if="content">
          <div
            class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4"
          >
            <h2 class="font-serif text-xl font-bold text-ink">
              {{
                content.scope === 'artwork'
                  ? '分享的绘本'
                  : content.scope === 'words'
                    ? '词语练习记录'
                    : '分享的英语课'
              }}
            </h2>
            <UiBadge tone="warm">
              有效至 {{ new Date(content.expiresAt).toLocaleString('zh-CN') }}
            </UiBadge>
          </div>
          <p class="text-xs text-ink-muted">只读分享，请勿转发。</p>

          <article
            v-for="(item, i) in content.items"
            :key="i"
            class="space-y-3 border-t border-border pt-4 leading-relaxed first:border-t-0 first:pt-0"
          >
            <h3 v-if="item.title" lang="en" class="font-display text-lg font-bold text-ink">
              {{ item.title }}
            </h3>
            <p v-if="item.finishedAt" class="text-xs text-ink-muted">
              {{ new Date(item.finishedAt).toLocaleString('zh-CN') }}
            </p>
            <p v-if="item.attemptCount !== undefined" class="text-xs font-semibold text-forest">
              本次作答 {{ item.attemptCount }} 次
            </p>
            <div v-if="item.sentences" class="space-y-2">
              <p v-for="(sentence, k) in item.sentences" :key="k" class="text-sm">
                <strong lang="en" class="font-display text-base text-ink">{{ sentence.en }}</strong>
                <br />
                <span class="text-ink-muted">{{ sentence.zh }}</span>
              </p>
            </div>
            <ul v-if="item.words" class="space-y-2 text-sm text-ink-muted">
              <li
                v-for="(word, k) in item.words"
                :key="k"
                class="rounded-xl border border-border bg-paper px-3.5 py-2.5"
              >
                <strong lang="en" class="font-display text-ink">{{ word.word }}</strong> ·
                {{ wordResultLabels[word.status] }} · 独立正确
                {{ word.independentCount }} 次，支持或重做后正确 {{ word.supportedCount }} 次
              </li>
            </ul>
          </article>

          <img
            v-if="image"
            :src="image"
            :alt="content.items[0]?.title + ' 的英语绘本'"
            class="h-auto w-full rounded-2xl border border-border"
          />
        </template>
      </UiCard>
    </div>
  </PublicShell>
</template>
