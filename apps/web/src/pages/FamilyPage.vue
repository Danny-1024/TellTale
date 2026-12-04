<script setup lang="ts">
import { wordResultLabels } from '@telltale/contracts';
import { useRouter } from 'vue-router';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import type {
  ConsentKind,
  FamilyShare,
  FamilySuggestion,
  LearningRecord,
  ReviewItem,
} from '@telltale/contracts/family';
import {
  FAMILY_AVATARS,
  FAMILY_CONSENTS,
  FAMILY_POLICY_VERSION,
} from '@telltale/contracts/family-options';
import { FamilyApi, FamilyApiError } from '../family/api';
import AdultProof from '../family/AdultProof.vue';
import { familyModel } from '../family/model';
import SitePage from './SitePage.vue';
import WordHistory from '../family/WordHistory.vue';
import { takeReturningChild } from '../entry/session-events';

const proof = ref<InstanceType<typeof AdultProof>>();
const api = new FamilyApi();
api.confirmCode = async (purpose) => (await proof.value?.ask(purpose)) ?? '';
const model = familyModel(api);
const router = useRouter();
const reviewKeys = ref<string[]>([]);
const availableWords = computed(() => [
  ...new Map(
    [...records.value]
      .reverse()
      .flatMap((record) => record.wordEvidence.map((item) => [item.wordKey, item] as const)),
  ).values(),
]);
async function startCourse() {
  if (!selectedId.value || dirty.value || dataBusy.value) return;
  dataBusy.value = true;
  const token = recordsGeneration;
  try {
    await api.startCourse(selectedId.value, reviewKeys.value);
    if (token === recordsGeneration) await router.push('/course?mode=family');
  } catch (cause) {
    if (
      token === recordsGeneration &&
      cause instanceof FamilyApiError &&
      cause.code === 'COURSE_ACTIVE'
    ) {
      // 保留原课程及儿童归属，必须由成人明确结束后才能切换。
      await router.push('/course?mode=family');
    } else if (token === recordsGeneration)
      recordsError.value = cause instanceof Error ? cause.message : '课程暂时无法开始。';
  } finally {
    dataBusy.value = false;
  }
}
const enteredCode = ref(''),
  issuedCode = ref(''),
  invitation = ref(''),
  accountError = ref(''),
  accountBusy = ref(false),
  recordsOpen = ref(false);
let viewTimer: ReturnType<typeof setTimeout> | undefined;
let accountGeneration = 0;
function clearAccount() {
  accountGeneration++;
  accountBusy.value = false;
  proof.value?.cancel();
  enteredCode.value = issuedCode.value = invitation.value = accountError.value = '';
  shareRecipient.value = shareToken.value = dataNotice.value = '';
  closeRecords();
  model.clear();
}
async function accountAction(
  action: 'register' | 'join' | 'login' | 'invite' | 'revoke' | 'logout' | 'trial',
) {
  if (accountBusy.value) return;
  const generation = ++accountGeneration;
  accountBusy.value = true;
  accountError.value = '';
  const code = enteredCode.value.trim();
  enteredCode.value = '';
  try {
    if (action === 'logout' || action === 'trial') {
      // 临时示例与家庭会话分开。退出成功才切换页面，不把家庭 ID、验证码或昵称传进课堂。
      await api.logout();
      if (generation !== accountGeneration) return;
      clearAccount();
      if (action === 'trial')
        await router.push({ path: '/course', query: { mode: 'trial', sample: 'park-morning' } });
      return;
    }
    if (action === 'invite' || action === 'revoke') {
      const result = await api.invitation(action === 'revoke');
      if (generation === accountGeneration) invitation.value = result.code ?? '';
      return;
    }
    const result = await api.authenticate(action, code);
    if (generation !== accountGeneration) return;
    issuedCode.value = result;
    await model.load();
  } catch (cause) {
    if (generation === accountGeneration)
      accountError.value = cause instanceof Error ? cause.message : '操作未完成。';
  } finally {
    if (generation === accountGeneration) accountBusy.value = false;
  }
}
function closeRecords() {
  if (viewTimer) clearTimeout(viewTimer);
  api.closeRecords();
  reviewKeys.value = [];
  recordsGeneration++;
  recordsOpen.value = recordsBusy.value = false;
  records.value = [];
  reviews.value = [];
  suggestion.value = null;
  shares.value = [];
  shareToken.value =
    shareCode.value =
    activeShare.value =
    shareRecipient.value =
    recordsError.value =
      '';
  wordFilter.value = fromDate.value = toDate.value = artworkRecord.value = '';
  selectedRecords.value = [];
  shareScope.value = 'course';
  dataNotice.value = '';
}
async function openRecords() {
  closeRecords();
  const id = selectedId.value,
    generation = recordsGeneration;
  try {
    await api.openRecords(id);
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    recordsOpen.value = true;
    viewTimer = setTimeout(closeRecords, 600000);
    await loadRecords();
  } catch (cause) {
    if (generation === recordsGeneration)
      recordsError.value = cause instanceof Error ? cause.message : '无法打开记录。';
  }
}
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
const records = ref<LearningRecord[]>([]),
  reviews = ref<ReviewItem[]>([]),
  suggestion = ref<FamilySuggestion | null>(null),
  shares = ref<FamilyShare[]>([]),
  recordsBusy = ref(false),
  recordsError = ref(''),
  shareRecipient = ref(''),
  shareDays = ref(7),
  shareToken = ref(''),
  shareCode = ref(''),
  activeShare = ref(''),
  shareScope = ref<'course' | 'words' | 'artwork'>('course'),
  selectedRecords = ref<string[]>([]),
  artworkRecord = ref(''),
  fromDate = ref(''),
  toDate = ref(''),
  wordFilter = ref(''),
  dataBusy = ref(false),
  dataNotice = ref('');
const dayFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const withinDates = computed(() =>
  records.value.filter((row) => {
    const day = dayFormat.format(new Date(row.finishedAt));
    return (!fromDate.value || day >= fromDate.value) && (!toDate.value || day <= toDate.value);
  }),
);
const visibleRecords = computed(() =>
  withinDates.value.filter(
    (row) =>
      !wordFilter.value.trim() ||
      row.wordEvidence.some((w) =>
        w.wordKey.toLowerCase().includes(wordFilter.value.trim().toLowerCase()),
      ),
  ),
);
const shareIds = computed(() =>
  shareScope.value === 'artwork'
    ? artworkRecord.value
      ? [artworkRecord.value]
      : []
    : shareScope.value === 'course'
      ? selectedRecords.value
      : withinDates.value.filter((row) => row.wordEvidence.length).map((row) => row.id),
);
const scopeLabel = { artwork: '绘本', course: '课程', words: '词语记录' };
const shareUrl = computed(() =>
  shareToken.value ? location.origin + '/shared#' + shareToken.value : '',
);
const shareSummary = computed(() =>
  shareScope.value === 'artwork'
    ? '仅分享一份已保存的绘本。'
    : shareScope.value === 'words'
      ? '按当前起止日期分享全部词语记录，包含每次练习的支持条件和次数。'
      : '仅分享勾选课程的英中句子、完成时间和作答次数。',
);
watch([fromDate, toDate, shareScope, wordFilter], () => {
  selectedRecords.value = [];
  artworkRecord.value = '';
});
let recordsGeneration = 0;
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
    clearAccount();
  } else {
    // 后台时已清空资料。返回后只加载当前成人可见的档案，记录仍要求重新验证。
    void model.load();
  }
}
async function loadRecords() {
  const token = ++recordsGeneration;
  records.value = [];
  reviews.value = [];
  suggestion.value = null;
  shares.value = [];
  shareToken.value = '';
  recordsError.value = '';
  if (!family.value || !selectedId.value) return;
  recordsBusy.value = true;
  try {
    const [recordList, reviewList, currentSuggestion, shareList] = await Promise.all([
      model.records(),
      model.reviews(),
      model.suggestion(),
      family.value.consents.artworkSharing.granted ? model.shares() : Promise.resolve([]),
    ]);
    if (token !== recordsGeneration) return;
    records.value = recordList;
    reviews.value = reviewList;
    suggestion.value = currentSuggestion;
    shares.value = shareList;
  } catch (value) {
    if (token !== recordsGeneration) return;
    recordsError.value = value instanceof Error ? value.message : '记录暂时无法读取。';
  } finally {
    if (token === recordsGeneration) recordsBusy.value = false;
  }
}
async function createShare() {
  if (!selectedId.value || !model.createShare) return;
  const objectIds = [...shareIds.value],
    generation = recordsGeneration,
    id = selectedId.value;
  if (objectIds.length > 50) return;
  if (!objectIds.length) {
    recordsError.value = '至少需要一条学习记录才能创建指定范围的分享。';
    return;
  }
  const recipientHint = shareRecipient.value.trim();
  if (!recipientHint) {
    recordsError.value = '请填写接收人提示。';
    return;
  }
  dataBusy.value = true;
  dataNotice.value = '';
  try {
    const result = await model.createShare({
      operationId: crypto.randomUUID(),
      childId: id,
      scope: shareScope.value,
      objectIds,
      recipientHint,
      expiresInDays: shareDays.value,
    });
    if (!result || generation !== recordsGeneration || id !== selectedId.value) return;
    shareToken.value = result.token;
    shareCode.value = result.code;
    activeShare.value = result.share.id;
    shares.value = [result.share, ...shares.value.filter((share) => share.id !== result.share.id)];
    dataNotice.value = '分享凭证已生成。请通过安全渠道交给指定接收人。';
  } catch (value) {
    if (generation === recordsGeneration)
      recordsError.value = value instanceof Error ? value.message : '分享没有生成。';
  } finally {
    dataBusy.value = false;
  }
}
async function revokeShare(share: FamilyShare) {
  if (!model.revokeShare) return;
  const generation = recordsGeneration;
  dataBusy.value = true;
  try {
    const result = await model.revokeShare(share.id);
    if (generation !== recordsGeneration) return;
    if (share.id === activeShare.value) shareToken.value = shareCode.value = activeShare.value = '';
    if (result) shares.value = shares.value.map((item) => (item.id === result.id ? result : item));
    dataNotice.value = '分享已撤销，新的访问会立即失效。';
  } catch (value) {
    if (generation === recordsGeneration)
      recordsError.value = value instanceof Error ? value.message : '分享没有撤销。';
  } finally {
    dataBusy.value = false;
  }
}
// 只在当前儿童仍被选中时交给浏览器。切换、离开或授权过期后丢弃迟到的文件。
function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function downloadBook(recordId: string) {
  const generation = recordsGeneration,
    id = selectedId.value;
  if (!recordsOpen.value || dataBusy.value || !id) return;
  dataBusy.value = true;
  dataNotice.value = recordsError.value = '';
  try {
    const file = await api.downloadArtwork(id, recordId);
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    saveFile(file, 'telltale-book-' + recordId + '.png');
    dataNotice.value = '绘本已保存到当前儿童的家庭资料，并交给浏览器下载。';
  } catch (cause) {
    if (generation === recordsGeneration)
      recordsError.value = cause instanceof Error ? cause.message : '绘本未能下载。';
  } finally {
    dataBusy.value = false;
  }
}
async function exportChild() {
  const generation = recordsGeneration,
    id = selectedId.value;
  if (!selectedId.value || !model.createDataTask || !model.downloadExport) return;
  dataBusy.value = true;
  dataNotice.value = '';
  try {
    const result = await model.createDataTask({
      operationId: crypto.randomUUID(),
      kind: 'export',
      childId: selectedId.value,
      confirmation: true,
    });
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    if (!result?.export || !result.downloadToken) throw new Error('导出任务没有返回下载凭证。');
    const blob = await model.downloadExport(result.export.id, result.downloadToken);
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    if (!blob) throw new Error('导出文件没有返回。');
    saveFile(blob, 'telltale-export-' + result.export.id + '.zip');
    dataNotice.value = '导出已交给浏览器下载。下载凭证30分钟内有效，产物24小时后清理。';
  } catch (value) {
    if (generation === recordsGeneration)
      recordsError.value = value instanceof Error ? value.message : '导出没有完成。';
  } finally {
    dataBusy.value = false;
  }
}
function deleteChild() {
  if (!selectedId.value || !model.createDataTask) return;
  const childId = selectedId.value;
  void ask(
    '删除后会结束该儿童的课程，清除档案、记录、复习、建议、作品、分享和导出。已下载的文件需要自行清理。是否继续？',
    async () => {
      dataBusy.value = true;
      try {
        const result = await model.createDataTask({
          operationId: crypto.randomUUID(),
          kind: 'childDeletion',
          childId,
          confirmation: true,
        });
        await model.load();
        dataNotice.value =
          result?.task.status === 'completed'
            ? '儿童档案已完成在线清理。'
            : '档案已关闭，课程还在清理。';
      } catch (value) {
        recordsError.value = value instanceof Error ? value.message : '儿童档案没有删除。';
      } finally {
        dataBusy.value = false;
      }
    },
  );
}
function deleteFamily() {
  if (!model.createDataTask) return;
  // 点击时固定操作范围。确认期间成员数量发生变化时由服务端拒绝，不能扩大删除范围。
  const personal = (family.value?.adults.length ?? 0) > 1;
  const warning = personal
    ? '只注销我的成人账号，结束我准备的课堂，撤销本人的登录码、邀请、分享和导出。其余成人仍可管理家庭和儿童的档案、学习记录及作品。是否继续？'
    : '这是家庭最后一个成人账号。注销将删除账号、全部儿童档案、课程、记录、作品、分享和导出，且无法恢复。是否继续？';
  void ask(warning, async () => {
    dataBusy.value = true;
    try {
      const result = await model.createDataTask({
        operationId: crypto.randomUUID(),
        kind: personal ? 'adultDeletion' : 'familyDeletion',
        childId: null,
        confirmation: true,
      });
      if (result?.task.status !== 'completed')
        throw new Error('在线清理尚未完成，请稍后重新检查。');
      clearAccount();
      dataNotice.value = personal
        ? '你的成人账号已注销，其他家庭成员仍可使用原有资料。'
        : '家庭资料已完成在线清理。';
    } catch (value) {
      accountError.value = value instanceof Error ? value.message : '注销没有完成。';
    } finally {
      dataBusy.value = false;
    }
  });
}
async function updateSuggestion(action: 'adopt' | 'clear' | 'helpful' | 'not_helpful') {
  if (!suggestion.value) return;
  const generation = recordsGeneration;
  if (dataBusy.value) return;
  dataBusy.value = true;
  try {
    const result = await model.actSuggestion({
      operationId: crypto.randomUUID(),
      suggestionId: suggestion.value.id,
      action,
    });
    if (result && generation === recordsGeneration) suggestion.value = result;
  } catch (cause) {
    if (generation === recordsGeneration)
      recordsError.value = cause instanceof Error ? cause.message : '建议暂时无法保存。';
  } finally {
    dataBusy.value = false;
  }
}
const leave = () => clearAccount();
onMounted(() => {
  const returned = takeReturningChild();
  void model.load().then(() => {
    if (returned && family.value?.children.some((c) => c.id === returned)) {
      model.resetDraft(returned);
      dataNotice.value = '已采用这名儿童的陪伴建议。可以从当前档案开始下一课并调整设置。';
    }
  });
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', leave);
});
// 切换儿童和重新载入授权后，上一页的视图令牌和任何迟到结果都必须失效。
watch([family, selectedId], closeRecords, { flush: 'sync' });
onUnmounted(() => {
  clearAccount();
  document.removeEventListener('visibilitychange', hide);
  window.removeEventListener('pagehide', leave);
});
const gradeLabels = { '1-2': '一至二年级', '3-4': '三至四年级', '5-6': '五至六年级' };
const startLabels = { new: '刚刚开始', words: '认识一些词语', sentences: '能读简单句子' };
</script>

<template>
  <SitePage title="家庭档案与授权">
    <p class="family-intro">由成人管理昵称和学习设置，逐项决定可以保存和使用的资料。</p>
    <AdultProof ref="proof" />
    <p v-if="dataNotice && !family" class="family-message" role="status">{{ dataNotice }}</p>
    <p v-if="accountError" class="family-message" role="alert">{{ accountError }}</p>
    <section v-if="issuedCode || invitation" class="family-message" aria-live="polite">
      <h2>{{ issuedCode ? '请先保存你的个人登录码' : '一次性邀请码' }}</h2>
      <p>
        {{
          issuedCode
            ? '只显示一次。请保存在密码管理器中，登录及返回成人模式都要用到。不要交给儿童或其他成人。'
            : '请私下交给受邀成人，15 分钟内有效。对方加入后会获得独立登录码。'
        }}
      </p>
      <input
        aria-label="本次生成的凭据"
        class="account-input"
        readonly
        :value="issuedCode || invitation"
        @focus="($event.target as HTMLInputElement).select()"
      />
      <button
        class="button outline compact"
        @click="
          issuedCode = '';
          invitation = '';
        "
      >
        已保存，隐藏
      </button>
    </section>
    <p v-if="busy" role="status">正在读取或保存，请稍候。</p>
    <div
      v-if="error && !['FAMILY_IDENTITY_REQUIRED', 'SESSION_EXPIRED'].includes(errorCode)"
      class="family-message"
      role="alert"
    >
      <p>{{ error }}</p>
      <p v-if="conflict">你的编辑仍保留在本页。请先重新读取，核对最新内容后再修改。</p>
      <button v-if="pending" class="button outline" :disabled="busy" @click="model.retry">
        重试原操作
      </button>
    </div>
    <p v-if="notice" class="family-message" role="status">{{ notice }}</p>
    <section v-if="!ready" class="paper-card family-gate">
      <h2>{{ errorCode === 'ADULT_REQUIRED' ? '请交给成人处理' : '查看家庭资料' }}</h2>
      <p>首次使用可创建家庭。每位成人独立登录，同一家庭的成人可以共同管理儿童档案。</p>
      <form v-if="!busy" @submit.prevent="accountAction('login')">
        <label for="family-key">个人登录码或一次性邀请码</label>
        <input
          id="family-key"
          v-model.trim="enteredCode"
          class="account-input"
          type="password"
          maxlength="80"
          autocomplete="off"
          autocapitalize="none"
          placeholder="粘贴完整的码"
        />
        <div class="action-row">
          <button class="button primary" type="submit" :disabled="accountBusy || !enteredCode">
            登录家庭
          </button>
          <button
            class="button outline"
            type="button"
            :disabled="accountBusy || !enteredCode"
            @click="accountAction('join')"
          >
            接受邀请
          </button>
          <button
            class="button outline"
            type="button"
            :disabled="accountBusy"
            @click="accountAction('register')"
          >
            创建新家庭
          </button>
        </div>
      </form>
      <div class="action-row">
        <button class="button outline" :disabled="busy" @click="model.load">重新读取</button>
        <RouterLink class="button primary" to="/course?mode=trial&sample=park-morning"
          >体验不留档示例课</RouterLink
        >
        <RouterLink class="button outline" to="/course">使用机构临时课堂</RouterLink>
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
        <div>
          <p class="small">本页资料仅在当前页面显示，隐藏或离开后清除。</p>
          <p class="small">当前家庭有 {{ family.adults.length }} 名已验证成人成员。</p>
        </div>
        <button class="button outline compact" :disabled="busy || Boolean(pending)" @click="reload">
          重新读取
        </button>
      </div>
      <div class="action-row">
        <button
          class="button outline compact"
          :disabled="accountBusy || !!issuedCode"
          @click="accountAction('invite')"
        >
          邀请成人加入
        </button>
        <button
          class="button outline compact"
          :disabled="accountBusy"
          @click="accountAction('revoke')"
        >
          撤销未使用的邀请
        </button>
        <button
          class="button outline compact"
          :disabled="accountBusy"
          @click="accountAction('logout')"
        >
          退出登录
        </button>
      </div>
      <section v-if="!family.consents.learningRecords.granted" class="paper-card">
        <h2>先上一节不留档的示例课</h2>
        <p>
          无需开启学习记录或添加儿童。退出家庭后，使用单独的六位课堂口令。示例课可以听读、练习和下载作品，结束后清理，不使用录音或自编故事。
        </p>
        <p v-if="issuedCode" class="small">请先保存上方的个人登录码并确认，方便以后重新登录。</p>
        <button
          class="button outline"
          :disabled="accountBusy || busy || Boolean(pending) || Boolean(issuedCode)"
          @click="accountAction('trial')"
        >
          退出家庭，体验示例课
        </button>
      </section>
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
      <section v-if="selectedId" class="family-records" aria-labelledby="records-title">
        <h2 id="records-title">学习记录与复习</h2>
        <p>
          本课记录会保存在「{{
            model.selected.value?.nickname
          }}」的档案中。要复习旧词，请先验证并选择词语。
        </p>
        <button
          class="button primary"
          :disabled="dirty || busy || dataBusy || !!issuedCode"
          @click="startCourse"
        >
          为当前儿童准备课程
        </button>
        <p v-if="dirty" class="small">请先保存档案更改。</p>
        <p v-if="issuedCode" class="small">请先保存并隐藏个人登录码。</p>
        <button v-if="!recordsOpen" class="button outline" @click="openRecords">
          验证并查看记录
        </button>
        <button v-else class="button outline compact" @click="closeRecords">关闭记录</button>
        <p v-if="recordsBusy" role="status">正在读取这名儿童的记录。</p>
        <p v-if="recordsError" class="family-message" role="alert">{{ recordsError }}</p>
        <template v-if="recordsOpen && !recordsBusy">
          <p v-if="!records.length" class="small">还没有已保存的跨课记录。</p>
          <fieldset v-if="availableWords.length" class="family-review-box">
            <legend>下次自编故事的复习词（最多 3 个）</legend>
            <label v-for="item in availableWords" :key="item.wordKey" class="check">
              <input
                v-model="reviewKeys"
                type="checkbox"
                :value="item.wordKey"
                :disabled="reviewKeys.length >= 3 && !reviewKeys.includes(item.wordKey)"
              />
              {{ item.word }} · {{ item.wordKey.split('|').slice(1).join('|') }}
            </label>
            <button
              class="button primary compact"
              :disabled="busy || dirty || dataBusy || !reviewKeys.length"
              @click="startCourse"
            >
              带着所选词准备新课
            </button>
          </fieldset>
          <fieldset v-if="records.length" class="family-data-card">
            <legend>查找课程和词语（北京时间）</legend>
            <label
              >开始日期<input v-model="fromDate" type="date" :max="toDate || undefined"
            /></label>
            <label
              >结束日期<input v-model="toDate" type="date" :min="fromDate || undefined"
            /></label>
            <label
              >英语词语或中文释义<input
                v-model="wordFilter"
                type="search"
                maxlength="80"
                placeholder="输入词语查找相关课程"
            /></label>
            <span role="status"
              >符合条件的课程 {{ visibleRecords.length }} 节，共 {{ records.length }} 节</span
            >
          </fieldset>
          <WordHistory
            v-if="visibleRecords.length"
            :records="visibleRecords"
            :filter="wordFilter"
          />
          <article v-for="record in visibleRecords" :key="record.id" class="family-record">
            <strong>{{ record.status === 'completed' ? '已完成课程' : '提前结束课程' }}</strong>
            <span class="small">{{ new Date(record.finishedAt).toLocaleString('zh-CN') }}</span>
            <span class="small"
              >作答 {{ record.attempts.length }} 次，词语证据
              {{ record.wordEvidence.length }} 项</span
            >
            <button
              class="button outline compact"
              :disabled="dataBusy"
              @click="downloadBook(record.id)"
            >
              保存并下载本课绘本 PNG
            </button>
            <details v-if="record.wordEvidence.length">
              <summary>查看逐词表现与支持条件</summary>
              <ul>
                <li v-for="word in record.wordEvidence" :key="word.wordKey">
                  <b lang="en">{{ word.word }}</b> · {{ wordResultLabels[word.status] }} · 独立正确
                  {{ word.independentCount }} 次，使用支持或重做后正确 {{ word.supportedCount }} 次
                  <span v-if="word.previousEvidenceId"> · 延迟复习中独立完成</span>
                </li>
              </ul>
            </details>
          </article>
          <div v-if="reviews.length" class="family-review-box">
            <h3>到期复习</h3>
            <article v-for="item in reviews" :key="item.id" class="family-record">
              <strong>{{ item.word }}</strong>
              <span class="small">来自上一节课，已满足24小时等待</span>
              <p class="small">在新课程里独立完成新题后，由系统自动确认复习表现。</p>
            </article>
          </div>
          <div v-if="suggestion" class="family-suggestion">
            <h3>{{ suggestion.title }}</h3>
            <p>{{ suggestion.reason }}</p>
            <p v-if="suggestion.adoptedAt" class="small">
              已采用。下次准备此儿童的课程时，沿用上一课的难度和显示设置，成人可再调整。
            </p>
            <p v-if="suggestion.feedback" role="status" class="small">
              你的反馈为{{
                suggestion.feedback === 'helpful' ? '有帮助' : '没有帮助，已取消采用'
              }}。
            </p>
            <div class="action-row">
              <button
                v-if="suggestion.adoptedAt"
                class="button outline compact"
                @click="updateSuggestion('clear')"
              >
                已采用，取消采用
              </button>
              <button v-else class="button primary compact" @click="updateSuggestion('adopt')">
                采用到下一课
              </button>
              <button class="button outline compact" @click="updateSuggestion('helpful')">
                有帮助
              </button>
              <button class="button outline compact" @click="updateSuggestion('not_helpful')">
                没帮助
              </button>
            </div>
          </div>
        </template>
      </section>
      <section v-if="selectedId" class="family-data" aria-labelledby="data-title">
        <h2 id="data-title">共享与数据管理</h2>
        <p class="small">
          成人验证后，自己将链接和一次性接收码分开转交给指定的人。系统只能验证持有接收码的浏览器，不能确认接收人的真实身份。撤销会阻止后续访问，已经下载的副本无法收回。
        </p>
        <p v-if="dataNotice" class="family-message" role="status">{{ dataNotice }}</p>
        <p v-if="family.consents.artworkSharing.granted && !recordsOpen" class="small">
          请先验证并查看记录，再选择分享内容。
        </p>
        <div v-if="family.consents.artworkSharing.granted && recordsOpen" class="family-data-card">
          <h3>创建指定分享</h3>
          <label for="share-scope">分享内容</label>
          <select id="share-scope" v-model="shareScope">
            <option value="course">指定课程</option>
            <option value="artwork">一张已保存的绘本</option>
            <option value="words">日期范围内的词语记录</option>
          </select>
          <p>{{ shareSummary }}</p>
          <div v-if="shareScope === 'words'" class="date-range">
            <label>从<input v-model="fromDate" type="date" :max="toDate || undefined" /></label>
            <label>到<input v-model="toDate" type="date" :min="fromDate || undefined" /></label>
            <p class="small">
              按北京时间筛选，留空包含全部日期。不会按上方的单个搜索词缩小分享范围。
            </p>
          </div>
          <fieldset v-else class="share-choices">
            <legend>
              {{ shareScope === 'artwork' ? '选择一节已保存绘本的课程' : '勾选想分享的课程' }}
            </legend>
            <label v-for="record in visibleRecords" :key="record.id" class="check">
              <input
                v-if="shareScope === 'artwork'"
                v-model="artworkRecord"
                name="book"
                type="radio"
                :value="record.id"
              />
              <input
                v-else
                v-model="selectedRecords"
                type="checkbox"
                :value="record.id"
                :disabled="selectedRecords.length >= 50 && !selectedRecords.includes(record.id)"
              />
              <span
                >{{ new Date(record.finishedAt).toLocaleString('zh-CN') }} ·
                {{
                  record.wordEvidence
                    .slice(0, 3)
                    .map((w) => w.word)
                    .join(' / ') || '暂无词语'
                }}</span
              >
            </label>
          </fieldset>
          <p role="status">
            共选中 {{ shareIds.length }} 节课。<span v-if="shareIds.length > 50"
              >一次最多 50 节，请缩短日期范围。</span
            >
          </p>
          <label for="share-recipient">接收人称呼（仅自己可见，请勿填写联系方式）</label>
          <input
            id="share-recipient"
            v-model="shareRecipient"
            maxlength="40"
            autocomplete="off"
            placeholder="例如：老师"
          />
          <label for="share-days">有效天数（1至30天）</label>
          <input id="share-days" v-model.number="shareDays" type="number" min="1" max="30" />
          <button
            class="button primary compact"
            :disabled="
              dataBusy ||
              !shareIds.length ||
              shareIds.length > 50 ||
              !shareRecipient.trim() ||
              !Number.isInteger(shareDays) ||
              shareDays < 1 ||
              shareDays > 30
            "
            @click="createShare"
          >
            生成分享凭证
          </button>
          <div v-if="shareToken" class="share-token" role="status">
            <p>
              凭证只显示一次。先交付链接，再通过另一种方式告知接收码。接收码只能在一台浏览器使用。
            </p>
            <label
              >分享链接<input
                :value="shareUrl"
                readonly
                autocomplete="off"
                @focus="($event.target as HTMLInputElement).select()"
            /></label>
            <label
              >一次性接收码<input
                :value="shareCode"
                readonly
                autocomplete="off"
                @focus="($event.target as HTMLInputElement).select()"
            /></label>
            <button class="button outline compact" @click="shareToken = shareCode = ''">
              已转交，隐藏凭证
            </button>
          </div>
          <ul v-if="shares.length" class="family-share-list">
            <li v-for="share in shares" :key="share.id">
              <span>
                {{ share.recipientHint }} · {{ scopeLabel[share.scope ?? 'course'] }}
                {{ share.objectIds.length }} 项 · 到期
                {{ new Date(share.expiresAt).toLocaleString('zh-CN') }}
                <small>{{
                  share.revokedAt
                    ? '已撤销'
                    : Date.parse(share.expiresAt) <= Date.now()
                      ? '已过期'
                      : '有效'
                }}</small>
              </span>
              <button
                v-if="!share.revokedAt"
                class="button outline compact"
                :disabled="dataBusy"
                @click="revokeShare(share)"
              >
                撤销
              </button>
            </li>
          </ul>
        </div>
        <div class="family-data-card">
          <h3>导出当前儿童资料</h3>
          <p class="small">
            导出含所选儿童的审核版本、作答和词语记录、已保存的绘本 PNG
            与文件校验清单。请先在记录中保存需要的绘本。
          </p>
          <button class="button outline compact" :disabled="dataBusy" @click="exportChild">
            生成并下载 ZIP
          </button>
        </div>
        <div class="family-data-card family-danger">
          <h3>删除当前儿童档案</h3>
          <p class="small">删除会关闭该儿童的记录、复习、建议、分享和导出，完成后不能恢复。</p>
          <button class="button outline compact" :disabled="dataBusy" @click="deleteChild">
            删除儿童档案
          </button>
        </div>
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
      <section class="family-data family-danger" aria-labelledby="family-delete-title">
        <h2 id="family-delete-title">注销成人账号</h2>
        <p v-if="family.adults.length > 1" class="small">
          仅停用本人的登录、会话和邀请，关闭本人创建的课堂、分享与导出。其他成人和儿童资料保留。
        </p>
        <p v-else class="small">
          你是最后一位成人。注销会清理全部儿童档案、课程、记录、作品、分享及导出。如需保留资料，请先邀请其他成人加入。
        </p>
        <p class="small">
          已下载的文件请在设备上自行删除。离线备份如有残留，最长保留 30
          天，恢复时须再次执行删除清单。
        </p>
        <button class="button outline compact" :disabled="dataBusy" @click="deleteFamily">
          {{ family.adults.length > 1 ? '仅注销我的账号' : '注销账号并删除家庭资料' }}
        </button>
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
.account-input {
  display: block;
  width: 100%;
  padding: 0.875rem;
  margin: 0.65rem 0 1rem;
  border: 1px solid var(--control-border);
  border-radius: 12px;
  background: white;
  font: inherit;
}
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
.family-records {
  margin-top: 2.5rem;
  max-width: 48rem;
}
.family-data {
  margin-top: 2.5rem;
  max-width: 48rem;
}
.family-data-card {
  display: grid;
  gap: 0.65rem;
  padding: 1rem;
  margin-block: 0.75rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: white;
}
.share-choices {
  display: grid;
  min-width: 0;
  gap: 0.6rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  max-height: 20rem;
  overflow: auto;
}
.share-choices label {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  overflow-wrap: anywhere;
}
.family-data-card select,
.family-data-card input:not([type='checkbox']):not([type='radio']) {
  width: 100%;
  min-width: 0;
  padding: 0.65rem;
  border: 2px solid var(--control-border);
  border-radius: 10px;
  background: white;
  color: var(--ink);
}
.family-share-list {
  list-style: none;
  display: grid;
  gap: 0.5rem;
  padding: 0;
}
.family-share-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--line);
}
.family-share-list small {
  display: block;
}
.share-token {
  padding: 0.75rem;
  overflow-wrap: anywhere;
  background: var(--mint);
  border-left: 4px solid var(--blue);
}
.family-danger {
  border-top: 3px solid var(--blue);
}
.family-record,
.family-suggestion,
.family-review-box {
  display: grid;
  gap: 0.45rem;
  padding: 1rem;
  margin-block: 0.75rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: white;
}
.family-suggestion {
  border-left: 5px solid var(--blue);
  background: var(--mint);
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
