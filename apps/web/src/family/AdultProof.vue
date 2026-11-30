<script setup lang="ts">
import { nextTick, onUnmounted, ref, useId } from 'vue';
// 课堂操作和语音确认可同时挂载，各自关联独立的可访问标题。
const titleId = useId();
const modal = ref<HTMLDialogElement>();
const isClassroom = ref(false);
const code = ref(''),
  purpose = ref('');
let resolve: ((value: string) => void) | undefined;
function finish(accepted = false) {
  const value = accepted ? code.value.trim() : '';
  code.value = '';
  modal.value?.close();
  resolve?.(value);
  resolve = undefined;
}
async function ask(label: string, classroom = false) {
  if (resolve) return '';
  isClassroom.value = classroom;
  purpose.value = label;
  await nextTick();
  if (!modal.value) return '';
  modal.value.showModal();
  modal.value.querySelector('input')?.focus();
  return new Promise<string>((done) => {
    resolve = done;
  });
}
// 只在本次操作期间持有登录码，取消、离开、切换到后台均清空。
const cancel = () => finish();
const hide = () => {
  if (document.hidden) cancel();
};
document.addEventListener('visibilitychange', hide);
onUnmounted(() => {
  document.removeEventListener('visibilitychange', hide);
  cancel();
});
defineExpose({ ask, cancel });
</script>
<template>
  <dialog ref="modal" class="app-dialog" :aria-labelledby="titleId" @cancel.prevent="cancel">
    <form @submit.prevent="finish(true)">
      <h2 :id="titleId">请成人验证</h2>
      <p>{{ purpose }}</p>
      <label
        >{{ isClassroom ? '本课六位成人口令' : '个人登录码'
        }}<input
          v-model.trim="code"
          type="password"
          required
          :maxlength="isClassroom ? 6 : 80"
          :inputmode="isClassroom ? 'numeric' : 'text'"
          :pattern="isClassroom ? '[0-9]{6}' : undefined"
          autocomplete="off"
          autocapitalize="none"
      /></label>
      <div class="action-row">
        <button class="button outline" type="button" @click="cancel">取消</button>
        <button class="button primary" type="submit" :disabled="!code">验证并继续</button>
      </div>
    </form>
  </dialog>
</template>
<style scoped>
input {
  display: block;
  width: 100%;
  margin: 0.5rem 0 1rem;
  padding: 0.75rem;
  border: 1px solid var(--control-border);
  border-radius: 10px;
}
</style>
