<script setup lang="ts">
import { computed, ref } from 'vue';
import type { OrgConsent, OrgPurpose } from '@telltale/contracts';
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
  <div class="desk">
    <form class="sheet stack" autocomplete="off" @submit.prevent="change">
      <h2>按用途登记授权</h2>
      <p class="sub">
        只填写机构代号和证明引用，不录入实名或联系方式。未取得长期授权时，直接按人数开课。
      </p>
      <label
        >学习编号<input
          v-model.trim="learnerRef"
          name="learnerRef"
          required
          pattern="[A-Za-z0-9_\-]{1,32}"
          maxlength="32"
          placeholder="例如 L01"
      /></label>
      <label
        >授权用途<select v-model="purpose">
          <option v-for="(title, key) in names" :key="key" :value="key">{{ title }}</option>
        </select></label
      >
      <label
        >证明引用<input
          v-model.trim="proof"
          name="proof"
          required
          pattern="[A-Za-z0-9_\-]{1,32}"
          maxlength="32"
          placeholder="例如 REF-001"
      /></label>
      <p class="sub">学习编号与证明限 1–32 位英文字母、数字、短横线及下划线。请先核对机构凭证。</p>
      <button :class="current?.granted ? 'danger' : 'action'" :disabled="desk.state.busy">
        {{ current?.granted ? '确认撤回该项授权' : '确认已取得该项授权' }}
      </button>
    </form>
    <section class="sheet accented stack">
      <h2>本组授权</h2>
      <p class="hint">长期记录、保存和展示分别确认。撤回后，已经交付的离线副本需由接收方处理。</p>
      <p v-if="!items.length" class="sub">暂无登记。未编号的孩子同样可以参与。</p>
      <div v-for="item in items" :key="item.learnerRef + ':' + item.purpose" class="between rule">
        <div>
          <strong>{{ item.learnerRef }} · {{ names[item.purpose] }}</strong>
          <p class="sub">{{ item.granted ? '已授权' : '已撤回' }} · 第 {{ item.version }} 版</p>
        </div>
        <button :disabled="desk.state.busy" @click="select(item)">选择此项</button>
      </div>
    </section>
  </div>
</template>
