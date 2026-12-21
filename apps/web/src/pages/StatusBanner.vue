<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useConnection } from '../entry/connection';
import { usePublicLanguage } from '../entry/public-language';

const { tr } = usePublicLanguage();
const connection = useConnection();
const hidden = ref(false);

onMounted(() => {
  void connection.check();
});
</script>

<template>
  <p
    v-if="connection.status === 'loading'"
    class="border-b border-border bg-surface-subtle px-4 py-2 text-center text-xs font-medium text-ink-muted"
    role="status"
    aria-live="polite"
  >
    {{ tr('正在检查连接。', 'Checking connection…') }}
  </p>
  <div
    v-else-if="connection.status === 'unavailable' && !hidden"
    class="flex flex-wrap items-center justify-center gap-3 border-b border-danger/30 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
    role="alert"
  >
    <span>{{
      tr('连接暂时不可用，请稍后重新检查。', 'Connection unavailable. Please try again.')
    }}</span>
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="inline-flex min-h-8 items-center rounded-lg border border-danger/40 bg-surface px-3 py-1 text-xs font-semibold text-danger hover:bg-danger-soft cursor-pointer"
        @click="connection.check()"
      >
        {{ tr('重新检查', 'Retry') }}
      </button>
      <button
        type="button"
        :aria-label="tr('关闭错误提示', 'Dismiss error')"
        class="inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 text-xs font-semibold text-danger underline-offset-2 hover:underline cursor-pointer"
        @click="hidden = true"
      >
        {{ tr('关闭', 'Close') }}
      </button>
    </div>
  </div>
</template>
