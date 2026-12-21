<script setup lang="ts">
import { computed, ref } from 'vue';
import type { OrgConsent, OrgPurpose } from '@telltale/contracts';
import { UiBadge, UiButton, UiCard, UiField } from '../../ui';
import type { Workspace } from './workspace';

const { desk, items } = defineProps<{ desk: Workspace; items: OrgConsent[] }>();
const state = desk.state;
const emit = defineEmits<{ updated: [item: OrgConsent] }>();
const names = { learning: '长期学习记录', save: '作品保存', publish: '对外展示' };
const learnerRef = ref('');
const purpose = ref<OrgPurpose>('learning');
const proof = ref('');

const current = computed(() =>
  items.find((i) => i.learnerRef === learnerRef.value && i.purpose === purpose.value),
);

function select(item: OrgConsent) {
  learnerRef.value = item.learnerRef;
  purpose.value = item.purpose;
  proof.value = '';
}

function change() {
  const granted = !current.value?.granted;
  const body = {
    learnerRef: learnerRef.value,
    purpose: purpose.value,
    proof: proof.value,
    granted,
  };
  const version = current.value?.version;
  void desk.run(async () => {
    const expected =
      version ??
      (
        await desk.request<{ version: number }>('authorization', {
          learnerRef: body.learnerRef,
          purpose: body.purpose,
        })
      ).version;
    const saved = await desk.request<{ version: number; granted: boolean }>(
      'consent',
      body,
      expected,
    );
    emit('updated', {
      learnerRef: body.learnerRef,
      purpose: body.purpose,
      granted: saved.granted,
      version: saved.version,
    });
    proof.value = learnerRef.value = '';
    state.notice = granted ? '已登记该项授权。' : '已撤回该项授权。请同步核查线下副本。';
  });
}
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
    <UiCard variant="default" padding="lg" class="space-y-4 lg:col-span-5">
      <div>
        <h2 class="text-base font-bold text-ink">按用途登记授权</h2>
        <p class="mt-1 text-xs text-ink-muted">
          只填写机构代号和证明引用，不录入实名或联系方式。未取得长期授权时，直接按人数开课。
        </p>
      </div>

      <form class="space-y-4" autocomplete="off" @submit.prevent="change">
        <UiField
          label="学习编号"
          for-id="consent-ref"
          hint="1–32 位字母、数字、短横线或下划线。"
          required
        >
          <input
            id="consent-ref"
            v-model.trim="learnerRef"
            name="learnerRef"
            required
            pattern="[A-Za-z0-9_\-]{1,32}"
            maxlength="32"
            placeholder="例如 L01"
            class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
          />
        </UiField>
        <UiField label="授权用途" for-id="consent-purpose" required>
          <select
            id="consent-purpose"
            v-model="purpose"
            class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
          >
            <option v-for="(title, key) in names" :key="key" :value="key">{{ title }}</option>
          </select>
        </UiField>
        <UiField label="证明引用" for-id="consent-proof" required>
          <input
            id="consent-proof"
            v-model.trim="proof"
            name="proof"
            required
            pattern="[A-Za-z0-9_\-]{1,32}"
            maxlength="32"
            placeholder="例如 REF-001"
            class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
          />
        </UiField>

        <UiButton
          type="submit"
          :variant="current?.granted ? 'danger' : 'primary'"
          block
          :loading="desk.state.busy"
        >
          {{ current?.granted ? '确认撤回该项授权' : '确认已取得该项授权' }}
        </UiButton>
      </form>
    </UiCard>

    <UiCard variant="accented" padding="lg" class="space-y-4 lg:col-span-7">
      <div>
        <h2 class="text-base font-bold text-ink">本组授权</h2>
        <p class="mt-1 rounded-xl bg-mint/60 px-3 py-2 text-xs text-ink-muted">
          长期记录、保存和展示分别确认。撤回后，已经交付的离线副本需由接收方处理。
        </p>
      </div>
      <p v-if="!items.length" class="py-6 text-center text-sm text-ink-muted">
        暂无登记。未编号的孩子同样可以参与。
      </p>
      <div v-else class="divide-y divide-border">
        <div
          v-for="item in items"
          :key="item.learnerRef + ':' + item.purpose"
          class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
        >
          <div>
            <div class="flex items-center gap-2">
              <strong class="text-sm font-bold text-ink">
                {{ item.learnerRef }} · {{ names[item.purpose] }}
              </strong>
              <UiBadge :tone="item.granted ? 'mint' : 'danger'">
                {{ item.granted ? '已授权' : '已撤回' }}
              </UiBadge>
            </div>
            <p class="text-xs text-ink-muted">第 {{ item.version }} 版</p>
          </div>
          <UiButton variant="secondary" size="sm" :disabled="desk.state.busy" @click="select(item)">
            选择此项
          </UiButton>
        </div>
      </div>
    </UiCard>
  </div>
</template>
