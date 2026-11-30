<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { listenForChanges } from './entry/session-events';
const route = useRoute();
const accessVersion = ref(0);
// 只销毁受影响的私人视图，公开页面及无关表单保持原状。
onUnmounted(
  listenForChanges((change) => {
    if (!['family', 'course', 'shared'].includes(String(route.name))) return;
    if (change === 'records' && route.name !== 'family') return;
    if (change === 'share' && route.name === 'course') return;
    accessVersion.value++;
  }),
);
</script>

<template>
  <RouterView :key="accessVersion" />
</template>
