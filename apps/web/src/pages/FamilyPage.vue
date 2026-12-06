<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import type { ConsentKind } from '@telltale/contracts/family';
import {
  FAMILY_AVATARS,
  FAMILY_CONSENTS,
  FAMILY_POLICY_VERSION,
} from '@telltale/contracts/family-options';
import { familyModel } from '../family/model';
import SitePage from './SitePage.vue';

const model = familyModel();
const {
  family,
  selectedId,
  draft,
  busy,
  ready,
  error,
  errorCode,
  notice,
  guardian,
  conflict,
  pending,
  dirty,
} = model;
const modal = ref<HTMLDialogElement | null>(null),
  confirmation = ref('');
let confirmed: (() => void | Promise<void>) | null = null;
let trigger: HTMLElement | null = null;
async function ask(text: string, action: () => void | Promise<void>) {
  if (busy.value || pending.value) return;
  trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  confirmation.value = text;
  confirmed = action;
  await nextTick();
  modal.value?.showModal();
  modal.value?.querySelector<HTMLElement>('button')?.focus();
}
function cancel() {
  modal.value?.close();
  confirmed = null;
  confirmation.value = '';
  trigger?.focus();
}
function confirm() {
  const action = confirmed;
  cancel();
  void action?.();
}
function choose(id: string) {
  if (dirty.value) void ask('尚未保存的昵称和设置将丢弃，是否切换？', () => model.resetDraft(id));
  else model.resetDraft(id);
}
function changeConsent(kind: ConsentKind, granted: boolean) {
  if (granted) void model.consent(kind, true);
  else
    void ask(
      FAMILY_CONSENTS.find((item) => item.kind === kind)!.withdrawal + '确认撤回这项授权？',
      () => model.consent(kind, false),
    );
}
function reload() {
  // 冲突时保留用户草稿，只有明确确认后才用最新服务端资料替换。
  if (dirty.value) void ask('重新读取会丢弃本页尚未保存的编辑，是否继续？', model.load);
  else void model.load();
}
function hide() {
  if (document.hidden) {
    cancel();
    model.clear();
  }
}
const leave = () => model.clear();
onMounted(() => {
  void model.load();
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', leave);
});
onUnmounted(() => {
  model.clear();
  document.removeEventListener('visibilitychange', hide);
  window.removeEventListener('pagehide', leave);
});
const gradeLabels = { '1-2': '一至二年级', '3-4': '三至四年级', '5-6': '五至六年级' };
const startLabels = { new: '刚刚开始', words: '认识一些词语', sentences: '能读简单句子' };
</script>

<template>
  <SitePage title="家庭档案与授权">
    <p class="family-intro">由成人管理昵称和学习设置，逐项决定可以保存和使用的资料。</p>
    <p v-if="busy" role="status">正在读取或保存，请稍候。</p>
    <div v-if="error" class="family-message" role="alert">
      <p>{{ error }}</p>
      <p v-if="conflict">你的编辑仍保留在本页。请先重新读取，核对最新内容后再修改。</p>
      <button v-if="pending" class="button outline" :disabled="busy" @click="model.retry">
        重试原操作
      </button>
    </div>
    <p v-if="notice" class="family-message" role="status">{{ notice }}</p>
    <section v-if="!ready" class="paper-card family-gate">
      <h2>{{ errorCode === 'ADULT_REQUIRED' ? '请交给成人处理' : '查看家庭资料' }}</h2>
      <p>只有完成家庭登录的成人可以查看档案。临时课堂不使用儿童的长期资料。</p>
      <div class="action-row">
        <button class="button outline" :disabled="busy" @click="model.load">重新读取</button>
        <RouterLink class="button primary" to="/course">使用临时课堂</RouterLink>
      </div>
    </section>
    <section v-else-if="!family" class="paper-card">
      <h2>建立家庭资料</h2>
      <p>建立后，三项授权仍为关闭。请先阅读并确认，再添加儿童档案。</p>
      <button class="button primary" :disabled="busy || Boolean(pending)" @click="model.create">
        建立家庭资料
      </button>
    </section>
    <template v-else>
      <div class="family-toolbar">
        <p class="small">本页资料仅在当前页面显示，隐藏或离开后清除。</p>
        <button class="button outline compact" :disabled="busy || Boolean(pending)" @click="reload">
          重新读取
        </button>
      </div>
      <section class="family-profiles" aria-labelledby="profiles-title">
        <aside class="family-index">
          <h2 id="profiles-title">儿童档案</h2>
          <ul class="family-list">
            <li v-for="child in family.children" :key="child.id">
              <button
                class="family-child"
                :aria-pressed="child.id === selectedId"
                :disabled="busy || Boolean(pending)"
                @click="choose(child.id)"
              >
                <span aria-hidden="true">{{
                  FAMILY_AVATARS.find((item) => item.id === child.avatarId)?.icon
                }}</span>
                <span
                  >{{ child.nickname
                  }}<small
                    >{{ gradeLabels[child.gradeBand]
                    }}{{ child.id === selectedId ? ' · 已选择' : '' }}</small
                  ></span
                >
              </button>
            </li>
          </ul>
          <p v-if="!family.children.length" class="small">
            还没有儿童档案。开启学习记录授权后，可以添加昵称。
          </p>
          <button
            class="button outline compact"
            :disabled="busy || Boolean(pending) || !family.consents.learningRecords.granted"
            @click="choose('')"
          >
            添加儿童档案
          </button>
        </aside>
        <form class="family-editor" @submit.prevent="model.save">
          <h2>{{ selectedId ? '编辑已选档案' : '添加儿童档案' }}</h2>
          <p class="small">只填写昵称；请勿输入真实姓名、学校、住址、生日或联系方式。</p>
          <p v-if="!family.consents.learningRecords.granted" class="family-message">
            先在下方开启学习记录授权，才能保存档案。
          </p>
          <fieldset
            :disabled="
              busy || conflict || Boolean(pending) || !family.consents.learningRecords.granted
            "
          >
            <label for="family-nickname">昵称（1至20个字）</label>
            <input
              id="family-nickname"
              v-model="draft.nickname"
              name="nickname"
              autocomplete="off"
              required
              :aria-invalid="Boolean(error && errorCode === 'INPUT_INVALID')"
            />
            <label for="family-grade">年级段</label>
            <select id="family-grade" v-model="draft.gradeBand">
              <option v-for="(label, id) in gradeLabels" :key="id" :value="id">{{ label }}</option>
            </select>
            <label for="family-start">英语起点</label>
            <select id="family-start" v-model="draft.englishStart">
              <option v-for="(label, id) in startLabels" :key="id" :value="id">{{ label }}</option>
            </select>
            <fieldset class="family-avatars">
              <legend>选择预置头像</legend>
              <label v-for="avatar in FAMILY_AVATARS" :key="avatar.id"
                ><input
                  v-model="draft.avatarId"
                  type="radio"
                  name="avatar"
                  :value="avatar.id"
                /><span aria-hidden="true">{{ avatar.icon }}</span
                >{{ avatar.label }}</label
              >
            </fieldset>
            <button class="button primary" type="submit" :disabled="!dirty">保存档案</button>
          </fieldset>
        </form>
      </section>
      <section class="family-consents" aria-labelledby="consents-title">
        <h2 id="consents-title">逐项授权</h2>
        <p>三项分别选择。关闭语音或分享授权，仍可使用文字和临时课堂。</p>
        <label class="family-guardian"
          ><input
            v-model="guardian"
            type="checkbox"
            :disabled="busy || conflict || Boolean(pending)"
          />我是该儿童的监护人或已获监护人授权，并已阅读以下说明。</label
        >
        <article
          v-for="item in FAMILY_CONSENTS"
          :key="item.kind"
          class="family-consent"
          :data-consent="item.kind"
        >
          <div>
            <h3>
              {{ item.title }}
              <span class="small">{{
                family.consents[item.kind].granted ? '已开启' : '未开启'
              }}</span>
            </h3>
            <p>{{ item.purpose }}</p>
            <p class="small">{{ item.service }}</p>
            <p class="small">{{ item.withdrawal }}</p>
            <p v-if="family.consents[item.kind].changedAt" class="small">
              最近确认：{{
                new Date(family.consents[item.kind].changedAt!).toLocaleString('zh-CN', {
                  timeZone: 'Asia/Shanghai',
                })
              }}
            </p>
          </div>
          <button
            class="button outline compact"
            :disabled="
              busy ||
              conflict ||
              Boolean(pending) ||
              (!family.consents[item.kind].granted && !guardian)
            "
            @click="changeConsent(item.kind, !family.consents[item.kind].granted)"
          >
            {{ family.consents[item.kind].granted ? '撤回' : '允许' }}{{ item.title }}
          </button>
        </article>
        <p class="small">说明版本：{{ FAMILY_POLICY_VERSION }}</p>
      </section>
    </template>
    <dialog
      ref="modal"
      class="app-dialog"
      aria-labelledby="family-confirm-title"
      @cancel.prevent="cancel"
    >
      <h2 id="family-confirm-title">请确认本次操作</h2>
      <p>{{ confirmation }}</p>
      <div class="action-row">
        <button class="button outline" @click="cancel">取消</button
        ><button class="button primary" @click="confirm">确认继续</button>
      </div>
    </dialog>
  </SitePage>
</template>

<style scoped>
.family-intro {
  max-width: 42rem;
  margin-bottom: 1.5rem;
}
.family-message {
  padding: 1rem;
  border-left: 5px solid var(--blue);
  background: var(--mint);
  margin-block: 1rem;
  overflow-wrap: anywhere;
}
.family-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-block: 1.5rem;
}
.family-profiles {
  display: grid;
  grid-template-columns: minmax(12rem, 1fr) minmax(0, 2fr);
  gap: 2rem;
}
.family-index {
  border-left: 6px solid var(--blue);
  padding-left: 1rem;
}
.family-list {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}
.family-child {
  display: flex;
  width: 100%;
  text-align: left;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 2px solid var(--control-border);
  border-radius: 12px;
  background: white;
  overflow-wrap: anywhere;
}
.family-child[aria-pressed='true'] {
  border-color: var(--blue);
  background: var(--mint);
}
.family-child small {
  display: block;
}
.family-editor,
.family-editor > fieldset {
  display: grid;
  gap: 0.8rem;
  min-width: 0;
}
.family-editor > fieldset {
  border: 0;
  padding: 0;
  margin: 0;
}
.family-editor input:not([type='radio']),
.family-editor select {
  width: 100%;
  min-width: 0;
  padding: 0.65rem;
  border: 2px solid var(--control-border);
  border-radius: 10px;
  background: white;
  color: var(--ink);
}
.family-avatars {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  border: 1px solid var(--control-border);
  border-radius: 12px;
}
.family-avatars label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding: 0.4rem;
}
.family-consents {
  margin-top: 2.5rem;
}
.family-guardian {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding-block: 1rem;
}
.family-consent {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 1.5rem;
  border-top: 1px solid var(--line);
  padding-block: 1.5rem;
}
.family-consent > div {
  max-width: 35rem;
}
.family-consent .button {
  flex-shrink: 0;
}
input[type='checkbox'],
input[type='radio'] {
  accent-color: var(--blue);
  min-width: 24px;
  min-height: 24px;
}
@media (max-width: 760px) {
  .family-profiles {
    grid-template-columns: minmax(0, 1fr);
  }
  .family-consent,
  .family-toolbar {
    flex-direction: column;
  }
  .family-avatars {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
