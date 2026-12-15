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
  <p v-if="connection.status === 'loading'" class="status-line" role="status" aria-live="polite">
    {{ tr('正在检查连接。', 'Checking connection…') }}
  </p>
  <div v-else-if="connection.status === 'unavailable' && !hidden" class="error-banner" role="alert">
    {{ tr('连接暂时不可用，请稍后重新检查。', 'Connection unavailable. Please try again.') }}
    <button type="button" @click="connection.check()">{{ tr('重新检查', 'Retry') }}</button>
    <button type="button" :aria-label="tr('关闭错误提示', 'Dismiss error')" @click="hidden = true">
      {{ tr('关闭', 'Close') }}
    </button>
  </div>
</template>
