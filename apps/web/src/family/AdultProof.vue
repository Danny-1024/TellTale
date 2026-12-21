<script setup lang="ts">
import { nextTick, onUnmounted, ref, useId } from 'vue';
import { UiButton, UiField } from '../ui';

// 课堂操作和语音确认可同时挂载，各自关联独立的可访问标题。
const titleId = useId();
const modal = ref<HTMLDialogElement>();
const isClassroom = ref(false);
const code = ref('');
const purpose = ref('');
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
  <dialog
    ref="modal"
    :aria-labelledby="titleId"
    class="tt-root m-auto min-h-0 w-[min(92vw,28rem)] rounded-[var(--radius-card)] border border-border bg-surface p-0 text-ink shadow-[var(--shadow-float)] backdrop:bg-ink/45 backdrop:backdrop-blur-[1px]"
    @cancel.prevent="cancel"
  >
    <form class="space-y-4 p-6" autocomplete="off" @submit.prevent="finish(true)">
      <div class="space-y-1.5">
        <h2 :id="titleId" class="text-lg font-bold text-ink">请成人验证</h2>
        <p class="text-sm text-ink-muted">{{ purpose }}</p>
      </div>
      <UiField :label="isClassroom ? '本课六位成人口令' : '个人登录码'" required>
        <input
          v-model.trim="code"
          type="password"
          required
          :maxlength="isClassroom ? 6 : 80"
          :inputmode="isClassroom ? 'numeric' : 'text'"
          :pattern="isClassroom ? '[0-9]{6}' : undefined"
          autocomplete="off"
          autocapitalize="none"
          class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink"
        />
      </UiField>
      <div class="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        <UiButton variant="secondary" type="button" @click="cancel">取消</UiButton>
        <UiButton variant="primary" type="submit" :disabled="!code">验证并继续</UiButton>
      </div>
    </form>
  </dialog>
</template>
