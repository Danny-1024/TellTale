<script setup lang="ts">
import { ref, watch } from 'vue';
import { UiAlert, UiButton, UiField, UiModal } from '../ui';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    description?: string;
    busy?: boolean;
    error?: string | undefined;
  }>(),
  {
    title: '成人验证并结课',
    description: '请输入本课六位数字成人口令。结课后可在工作台完成课后记录与绘本导出。',
    busy: false,
    error: undefined,
  },
);

const emit = defineEmits<{
  close: [];
  submit: [pin: string];
}>();

const pin = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) pin.value = '';
  },
);

function handleSubmit() {
  const secret = pin.value.trim();
  if (!/^[0-9]{6}$/.test(secret)) return;
  pin.value = '';
  emit('submit', secret);
}
</script>

<template>
  <UiModal
    :open="props.open"
    :title="props.title"
    :description="props.description"
    @close="emit('close')"
  >
    <form
      id="adult-unlock-form"
      class="space-y-4"
      autocomplete="off"
      @submit.prevent="handleSubmit"
    >
      <UiAlert v-if="props.error" tone="danger">{{ props.error }}</UiAlert>
      <UiField label="本课六位成人口令" for-id="unlock-pin" required>
        <input
          id="unlock-pin"
          v-model.trim="pin"
          type="password"
          inputmode="numeric"
          pattern="[0-9]{6}"
          maxlength="6"
          autocomplete="off"
          required
          placeholder="六位数字"
          class="min-h-12 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-4 text-lg tracking-[0.25em] text-ink"
        />
      </UiField>
    </form>
    <template #actions>
      <UiButton variant="secondary" :disabled="props.busy" @click="emit('close')">
        返回课堂
      </UiButton>
      <UiButton
        type="submit"
        form="adult-unlock-form"
        variant="primary"
        :loading="props.busy"
        :disabled="pin.length !== 6"
      >
        验证并结课
      </UiButton>
    </template>
  </UiModal>
</template>
