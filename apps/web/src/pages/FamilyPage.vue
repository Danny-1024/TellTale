<script setup lang="ts">
import { wordResultLabels } from '@telltale/contracts';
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
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { takeReturningChild } from '../entry/session-events';
import AdultProof from '../family/AdultProof.vue';
import { FamilyApi, FamilyApiError } from '../family/api';
import { familyModel } from '../family/model';
import WordHistory from '../family/WordHistory.vue';
import PublicShell from '../layouts/PublicShell.vue';
import { UiAlert, UiBadge, UiButton, UiCard, UiField, UiIcon, UiModal, UiTabs } from '../ui';

const proof = ref<InstanceType<typeof AdultProof>>();
const api = new FamilyApi();
api.confirmCode = async (purpose) => (await proof.value?.ask(purpose)) ?? '';
const model = familyModel(api);
const router = useRouter();

const familyTab = ref<'profiles' | 'records' | 'consents' | 'data'>('profiles');
const familyTabs = [
  { id: 'profiles', label: '档案与开课' },
  { id: 'records', label: '学习记录与复习' },
  { id: 'consents', label: '逐项授权' },
  { id: 'data', label: '分享与数据管理' },
];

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
      await router.push('/course?mode=family');
    } else if (token === recordsGeneration) {
      recordsError.value = cause instanceof Error ? cause.message : '课程暂时无法开始。';
    }
  } finally {
    dataBusy.value = false;
  }
}

const enteredCode = ref('');
const issuedCode = ref('');
const invitation = ref('');
const accountError = ref('');
const accountBusy = ref(false);
const recordsOpen = ref(false);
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
      await api.logout();
      if (generation !== accountGeneration) return;
      clearAccount();
      if (action === 'trial') {
        await router.push({ path: '/course', query: { mode: 'trial', sample: 'park-morning' } });
      }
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
    if (generation === accountGeneration) {
      accountError.value = cause instanceof Error ? cause.message : '操作未完成。';
    }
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
  const id = selectedId.value;
  const generation = recordsGeneration;
  try {
    await api.openRecords(id);
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    recordsOpen.value = true;
    viewTimer = setTimeout(closeRecords, 600000);
    await loadRecords();
  } catch (cause) {
    if (generation === recordsGeneration) {
      recordsError.value = cause instanceof Error ? cause.message : '无法打开记录。';
    }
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

const records = ref<LearningRecord[]>([]);
const reviews = ref<ReviewItem[]>([]);
const suggestion = ref<FamilySuggestion | null>(null);
const shares = ref<FamilyShare[]>([]);
const recordsBusy = ref(false);
const recordsError = ref('');
const shareRecipient = ref('');
const shareDays = ref(7);
const shareToken = ref('');
const shareCode = ref('');
const activeShare = ref('');
const shareScope = ref<'course' | 'words' | 'artwork'>('course');
const selectedRecords = ref<string[]>([]);
const artworkRecord = ref('');
const fromDate = ref('');
const toDate = ref('');
const wordFilter = ref('');
const dataBusy = ref(false);
const dataNotice = ref('');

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
const confirmation = ref('');
let confirmed: (() => void | Promise<void>) | null = null;

function ask(text: string, action: () => void | Promise<void>) {
  if (busy.value || pending.value) return;
  confirmation.value = text;
  confirmed = action;
}

function cancel() {
  confirmed = null;
  confirmation.value = '';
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
  else {
    void ask(
      FAMILY_CONSENTS.find((item) => item.kind === kind)!.withdrawal + '确认撤回这项授权？',
      () => model.consent(kind, false),
    );
  }
}

function reload() {
  if (dirty.value) void ask('重新读取会丢弃本页尚未保存的编辑，是否继续？', model.load);
  else void model.load();
}

function hide() {
  if (document.hidden) {
    cancel();
    clearAccount();
  } else {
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
  const objectIds = [...shareIds.value];
  const generation = recordsGeneration;
  const id = selectedId.value;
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
    if (generation === recordsGeneration) {
      recordsError.value = value instanceof Error ? value.message : '分享没有生成。';
    }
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
    if (generation === recordsGeneration) {
      recordsError.value = value instanceof Error ? value.message : '分享没有撤销。';
    }
  } finally {
    dataBusy.value = false;
  }
}

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadBook(recordId: string) {
  const generation = recordsGeneration;
  const id = selectedId.value;
  if (!recordsOpen.value || dataBusy.value || !id) return;
  dataBusy.value = true;
  dataNotice.value = recordsError.value = '';
  try {
    const file = await api.downloadArtwork(id, recordId);
    if (generation !== recordsGeneration || id !== selectedId.value) return;
    saveFile(file, 'telltale-book-' + recordId + '.png');
    dataNotice.value = '绘本已保存到当前儿童的家庭资料，并交给浏览器下载。';
  } catch (cause) {
    if (generation === recordsGeneration) {
      recordsError.value = cause instanceof Error ? cause.message : '绘本未能下载。';
    }
  } finally {
    dataBusy.value = false;
  }
}

async function exportChild() {
  const generation = recordsGeneration;
  const id = selectedId.value;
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
    if (generation === recordsGeneration) {
      recordsError.value = value instanceof Error ? value.message : '导出没有完成。';
    }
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
      if (result?.task.status !== 'completed') {
        throw new Error('在线清理尚未完成，请稍后重新检查。');
      }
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
  if (!suggestion.value || dataBusy.value) return;
  const generation = recordsGeneration;
  dataBusy.value = true;
  try {
    const result = await model.actSuggestion({
      operationId: crypto.randomUUID(),
      suggestionId: suggestion.value.id,
      action,
    });
    if (result && generation === recordsGeneration) suggestion.value = result;
  } catch (cause) {
    if (generation === recordsGeneration) {
      recordsError.value = cause instanceof Error ? cause.message : '建议暂时无法保存。';
    }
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
  <PublicShell
    show-page-header
    title="家庭档案与授权"
    subtitle="由成人管理昵称和学习设置，逐项决定可以保存和使用的资料。"
  >
    <AdultProof ref="proof" />

    <div class="mx-auto w-full max-w-6xl space-y-5 px-4 pb-16 sm:px-6">
      <UiAlert v-if="dataNotice && !family" tone="success">{{ dataNotice }}</UiAlert>
      <UiAlert v-if="accountError" tone="danger">{{ accountError }}</UiAlert>
      <UiAlert
        v-if="issuedCode || invitation"
        tone="warning"
        :title="issuedCode ? '请先保存你的个人登录码' : '一次性邀请码'"
      >
        <p class="text-xs">
          {{
            issuedCode
              ? '只显示一次。请保存在密码管理器中，登录及返回成人模式都要用到。不要交给儿童或其他成人。'
              : '请私下交给受邀成人，15 分钟内有效。对方加入后会获得独立登录码。'
          }}
        </p>
        <input
          aria-label="本次生成的凭据"
          readonly
          :value="issuedCode || invitation"
          class="mt-2 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-ink"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <template #actions>
          <UiButton
            variant="secondary"
            size="sm"
            @click="
              issuedCode = '';
              invitation = '';
            "
          >
            已保存，隐藏
          </UiButton>
        </template>
      </UiAlert>

      <UiAlert v-if="busy" tone="info">正在读取或保存，请稍候…</UiAlert>
      <UiAlert
        v-if="error && !['FAMILY_IDENTITY_REQUIRED', 'SESSION_EXPIRED'].includes(errorCode)"
        tone="danger"
      >
        <p>{{ error }}</p>
        <p v-if="conflict" class="text-xs">
          你的编辑仍保留在本页。请先重新读取，核对最新内容后再修改。
        </p>
        <template #actions>
          <UiButton
            v-if="pending"
            variant="secondary"
            size="sm"
            :disabled="busy"
            @click="model.retry"
          >
            重试原操作
          </UiButton>
        </template>
      </UiAlert>
      <UiAlert v-if="notice" tone="success">{{ notice }}</UiAlert>

      <!-- Unauthenticated Gate -->
      <UiCard v-if="!ready" variant="accented" padding="lg" class="mx-auto max-w-2xl space-y-5">
        <div class="space-y-1.5">
          <h2 class="font-serif text-2xl font-bold text-ink">
            {{ errorCode === 'ADULT_REQUIRED' ? '请交给成人处理' : '查看家庭资料' }}
          </h2>
          <p class="text-sm text-ink-muted">
            首次使用可创建家庭。每位成人独立登录，同一家庭的成人可以共同管理儿童档案。
          </p>
        </div>

        <form v-if="!busy" class="space-y-4" @submit.prevent="accountAction('login')">
          <UiField label="个人登录码或一次性邀请码" for-id="family-key">
            <input
              id="family-key"
              v-model.trim="enteredCode"
              type="password"
              maxlength="80"
              autocomplete="off"
              autocapitalize="none"
              placeholder="粘贴完整的码"
              class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm text-ink"
            />
          </UiField>
          <div class="flex flex-wrap gap-2.5">
            <UiButton type="submit" variant="primary" :disabled="accountBusy || !enteredCode">
              登录家庭
            </UiButton>
            <UiButton
              variant="secondary"
              :disabled="accountBusy || !enteredCode"
              @click="accountAction('join')"
            >
              接受邀请
            </UiButton>
            <UiButton
              variant="secondary"
              :disabled="accountBusy"
              @click="accountAction('register')"
            >
              创建新家庭
            </UiButton>
          </div>
        </form>

        <div class="flex flex-wrap gap-2.5 border-t border-border pt-4">
          <UiButton variant="ghost" size="sm" :disabled="busy" @click="model.load"
            >重新读取</UiButton
          >
          <UiButton variant="warm" size="sm" to="/course?mode=trial&sample=park-morning">
            体验不留档示例课
          </UiButton>
          <UiButton variant="secondary" size="sm" to="/course">使用机构临时课堂</UiButton>
        </div>
      </UiCard>

      <!-- Create Family -->
      <UiCard
        v-else-if="!family"
        variant="accented"
        padding="lg"
        class="mx-auto max-w-xl space-y-4"
      >
        <h2 class="font-serif text-2xl font-bold text-ink">建立家庭资料</h2>
        <p class="text-sm text-ink-muted">
          建立后，三项授权仍为关闭。请先阅读并确认，再添加儿童档案。
        </p>
        <UiButton variant="primary" :disabled="busy || Boolean(pending)" @click="model.create">
          建立家庭资料
        </UiButton>
      </UiCard>

      <!-- Authenticated 4-Tab Dashboard -->
      <template v-else>
        <UiCard
          variant="subtle"
          padding="sm"
          class="flex flex-wrap items-center justify-between gap-3"
        >
          <div class="space-y-0.5 text-xs text-ink-muted">
            <p class="font-semibold text-ink">
              当前家庭有 {{ family.adults.length }} 名已验证成人成员
            </p>
            <p>本页资料仅在当前页面显示，隐藏或离开后清除。</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UiButton
              variant="secondary"
              size="sm"
              :disabled="busy || Boolean(pending)"
              @click="reload"
            >
              <UiIcon name="refresh" :size="14" />
              <span>重新读取</span>
            </UiButton>
            <UiButton
              variant="secondary"
              size="sm"
              :disabled="accountBusy || !!issuedCode"
              @click="accountAction('invite')"
            >
              邀请成人
            </UiButton>
            <UiButton
              variant="ghost"
              size="sm"
              :disabled="accountBusy"
              @click="accountAction('revoke')"
            >
              撤销邀请
            </UiButton>
            <UiButton
              variant="danger"
              size="sm"
              :disabled="accountBusy"
              @click="accountAction('logout')"
            >
              退出登录
            </UiButton>
          </div>
        </UiCard>

        <UiAlert
          v-if="!family.consents.learningRecords.granted"
          tone="info"
          title="先上一节不留档的示例课"
        >
          <p class="text-xs">
            无需开启学习记录或添加儿童。退出家庭后，使用单独的六位课堂口令体验。
          </p>
          <template #actions>
            <UiButton
              variant="secondary"
              size="sm"
              :disabled="accountBusy || busy || Boolean(pending) || Boolean(issuedCode)"
              @click="accountAction('trial')"
            >
              退出家庭，体验示例课
            </UiButton>
          </template>
        </UiAlert>

        <UiTabs
          :model-value="familyTab"
          :items="familyTabs"
          aria-label="家庭管理分区"
          @update:model-value="(id) => (familyTab = id as typeof familyTab)"
        />

        <!-- Tab 1: Profiles & Start Class -->
        <section
          v-if="familyTab === 'profiles'"
          class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
        >
          <UiCard variant="default" padding="md" class="space-y-4 lg:col-span-4">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-bold text-ink">儿童档案</h2>
              <UiBadge tone="mint">{{ family.children.length }}</UiBadge>
            </div>
            <ul class="space-y-2">
              <li v-for="child in family.children" :key="child.id">
                <button
                  type="button"
                  :aria-pressed="child.id === selectedId"
                  :disabled="busy || Boolean(pending)"
                  :class="[
                    'flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50',
                    child.id === selectedId
                      ? 'border-forest bg-mint text-ink'
                      : 'border-border bg-paper hover:border-border-strong',
                  ]"
                  @click="choose(child.id)"
                >
                  <span class="text-2xl" aria-hidden="true">
                    {{ FAMILY_AVATARS.find((item) => item.id === child.avatarId)?.icon }}
                  </span>
                  <span class="min-w-0">
                    <strong class="block truncate text-sm font-bold text-ink">{{
                      child.nickname
                    }}</strong>
                    <small class="block text-xs text-ink-muted">
                      {{ gradeLabels[child.gradeBand]
                      }}{{ child.id === selectedId ? ' · 已选择' : '' }}
                    </small>
                  </span>
                </button>
              </li>
            </ul>
            <p v-if="!family.children.length" class="text-xs text-ink-muted">
              还没有儿童档案。开启学习记录授权后，可以添加昵称。
            </p>
            <UiButton
              variant="secondary"
              size="sm"
              block
              :disabled="busy || Boolean(pending) || !family.consents.learningRecords.granted"
              @click="choose('')"
            >
              <UiIcon name="plus" :size="15" />
              <span>添加儿童档案</span>
            </UiButton>
          </UiCard>

          <UiCard variant="accented" padding="lg" class="space-y-5 lg:col-span-8">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="font-serif text-xl font-bold text-ink">
                  {{ selectedId ? '编辑已选档案' : '添加儿童档案' }}
                </h2>
                <p class="mt-0.5 text-xs text-ink-muted">
                  只填写昵称；请勿输入真实姓名、学校、住址、生日或联系方式。
                </p>
              </div>
              <UiButton
                v-if="selectedId"
                variant="primary"
                :disabled="dirty || busy || dataBusy || !!issuedCode"
                @click="startCourse"
              >
                为当前儿童准备课程
              </UiButton>
            </div>

            <UiAlert v-if="!family.consents.learningRecords.granted" tone="warning">
              请先切换到「逐项授权」开启学习记录授权，才能保存档案。
            </UiAlert>

            <form class="space-y-4" @submit.prevent="model.save">
              <fieldset
                :disabled="
                  busy || conflict || Boolean(pending) || !family.consents.learningRecords.granted
                "
                class="space-y-4 border-0 p-0"
              >
                <UiField label="昵称（1至20个字）" for-id="family-nickname" required>
                  <input
                    id="family-nickname"
                    v-model="draft.nickname"
                    name="nickname"
                    autocomplete="off"
                    required
                    class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
                  />
                </UiField>
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <UiField label="年级段" for-id="family-grade">
                    <select
                      id="family-grade"
                      v-model="draft.gradeBand"
                      class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
                    >
                      <option v-for="(label, id) in gradeLabels" :key="id" :value="id">
                        {{ label }}
                      </option>
                    </select>
                  </UiField>
                  <UiField label="英语起点" for-id="family-start">
                    <select
                      id="family-start"
                      v-model="draft.englishStart"
                      class="min-h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-sm"
                    >
                      <option v-for="(label, id) in startLabels" :key="id" :value="id">
                        {{ label }}
                      </option>
                    </select>
                  </UiField>
                </div>
                <fieldset class="space-y-2 rounded-xl border border-border bg-paper p-3.5">
                  <legend class="px-1 text-xs font-bold text-ink-muted">选择预置头像</legend>
                  <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <label
                      v-for="avatar in FAMILY_AVATARS"
                      :key="avatar.id"
                      :class="[
                        'flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium',
                        draft.avatarId === avatar.id
                          ? 'border-forest bg-mint text-ink'
                          : 'border-border bg-surface text-ink-muted',
                      ]"
                    >
                      <input
                        v-model="draft.avatarId"
                        type="radio"
                        name="avatar"
                        :value="avatar.id"
                        class="h-4 w-4 accent-forest"
                      />
                      <span aria-hidden="true">{{ avatar.icon }}</span>
                      <span>{{ avatar.label }}</span>
                    </label>
                  </div>
                </fieldset>
                <UiButton type="submit" variant="primary" :disabled="!dirty">保存档案</UiButton>
              </fieldset>
            </form>
          </UiCard>
        </section>

        <!-- Tab 2: Records & Review -->
        <section v-else-if="familyTab === 'records'" class="space-y-5">
          <UiAlert v-if="!selectedId" tone="info">请先在「档案与开课」中选择一名儿童。</UiAlert>
          <template v-else>
            <UiCard
              variant="default"
              padding="md"
              class="flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <h2 class="text-base font-bold text-ink">
                  「{{ model.selected.value?.nickname }}」的学习记录与复习
                </h2>
                <p class="text-xs text-ink-muted">每次查看需成人重新验证，权限持续 10 分钟。</p>
              </div>
              <UiButton v-if="!recordsOpen" variant="primary" @click="openRecords">
                验证并查看记录
              </UiButton>
              <UiButton v-else variant="secondary" @click="closeRecords">关闭记录</UiButton>
            </UiCard>

            <UiAlert v-if="recordsBusy" tone="info">正在读取这名儿童的记录…</UiAlert>
            <UiAlert v-if="recordsError" tone="danger">{{ recordsError }}</UiAlert>

            <template v-if="recordsOpen && !recordsBusy">
              <p v-if="!records.length" class="py-6 text-center text-sm text-ink-muted">
                还没有已保存的跨课记录。
              </p>

              <UiCard v-if="availableWords.length" variant="subtle" padding="md" class="space-y-3">
                <h3 class="text-sm font-bold text-ink">下次自编故事的复习词（最多 3 个）</h3>
                <div class="flex flex-wrap gap-2">
                  <label
                    v-for="item in availableWords"
                    :key="item.wordKey"
                    :class="[
                      'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold',
                      reviewKeys.includes(item.wordKey)
                        ? 'border-forest bg-mint text-ink'
                        : 'border-border bg-surface text-ink-muted',
                    ]"
                  >
                    <input
                      v-model="reviewKeys"
                      type="checkbox"
                      :value="item.wordKey"
                      :disabled="reviewKeys.length >= 3 && !reviewKeys.includes(item.wordKey)"
                      class="h-3.5 w-3.5 accent-forest"
                    />
                    <span>{{ item.word }} · {{ item.wordKey.split('|').slice(1).join('|') }}</span>
                  </label>
                </div>
                <UiButton
                  variant="primary"
                  size="sm"
                  :disabled="busy || dirty || dataBusy || !reviewKeys.length"
                  @click="startCourse"
                >
                  带着所选词准备新课
                </UiButton>
              </UiCard>

              <UiCard v-if="records.length" variant="default" padding="md" class="space-y-3">
                <h3 class="text-sm font-bold text-ink">查找课程和词语（北京时间）</h3>
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <UiField label="开始日期">
                    <input
                      v-model="fromDate"
                      type="date"
                      :max="toDate || undefined"
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    />
                  </UiField>
                  <UiField label="结束日期">
                    <input
                      v-model="toDate"
                      type="date"
                      :min="fromDate || undefined"
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    />
                  </UiField>
                  <UiField label="英语词语或中文释义">
                    <input
                      v-model="wordFilter"
                      type="search"
                      maxlength="80"
                      placeholder="输入词语查找"
                      class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                    />
                  </UiField>
                </div>
                <p role="status" class="text-xs text-ink-muted">
                  符合条件的课程 {{ visibleRecords.length }} 节，共 {{ records.length }} 节
                </p>
              </UiCard>

              <WordHistory
                v-if="visibleRecords.length"
                :records="visibleRecords"
                :filter="wordFilter"
              />

              <div class="space-y-3">
                <UiCard
                  v-for="record in visibleRecords"
                  :key="record.id"
                  variant="default"
                  padding="md"
                  class="space-y-2.5"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong class="text-sm font-bold text-ink">
                        {{ record.status === 'completed' ? '已完成课程' : '提前结束课程' }}
                      </strong>
                      <p class="text-xs text-ink-muted">
                        {{ new Date(record.finishedAt).toLocaleString('zh-CN') }} · 作答
                        {{ record.attempts.length }} 次 · 词语证据
                        {{ record.wordEvidence.length }} 项
                      </p>
                    </div>
                    <UiButton
                      variant="secondary"
                      size="sm"
                      :disabled="dataBusy"
                      @click="downloadBook(record.id)"
                    >
                      保存并下载绘本 PNG
                    </UiButton>
                  </div>
                  <details v-if="record.wordEvidence.length" class="text-xs">
                    <summary class="cursor-pointer font-semibold text-forest">
                      查看逐词表现与支持条件
                    </summary>
                    <ul class="mt-2 space-y-1.5 text-ink-muted">
                      <li v-for="word in record.wordEvidence" :key="word.wordKey">
                        <b lang="en" class="text-ink">{{ word.word }}</b> ·
                        {{ wordResultLabels[word.status] }} · 独立正确
                        {{ word.independentCount }} 次，使用支持或重做后正确
                        {{ word.supportedCount }} 次
                        <span v-if="word.previousEvidenceId"> · 延迟复习中独立完成</span>
                      </li>
                    </ul>
                  </details>
                </UiCard>
              </div>

              <UiCard v-if="reviews.length" variant="subtle" padding="md" class="space-y-2">
                <h3 class="text-sm font-bold text-ink">到期复习</h3>
                <div v-for="item in reviews" :key="item.id" class="text-xs text-ink-muted">
                  <strong class="text-ink">{{ item.word }}</strong> · 来自上一节课，已满足 24
                  小时等待
                </div>
              </UiCard>

              <UiCard v-if="suggestion" variant="accented" padding="md" class="space-y-3">
                <h3 class="text-base font-bold text-ink">{{ suggestion.title }}</h3>
                <p class="text-sm text-ink-muted">{{ suggestion.reason }}</p>
                <p v-if="suggestion.adoptedAt" class="text-xs font-medium text-forest">
                  已采用。下次准备此儿童的课程时，沿用上一课的难度和显示设置。
                </p>
                <p v-if="suggestion.feedback" role="status" class="text-xs text-ink-muted">
                  你的反馈：{{
                    suggestion.feedback === 'helpful' ? '有帮助' : '没有帮助，已取消采用'
                  }}
                </p>
                <div class="flex flex-wrap gap-2">
                  <UiButton
                    v-if="suggestion.adoptedAt"
                    variant="secondary"
                    size="sm"
                    @click="updateSuggestion('clear')"
                  >
                    取消采用
                  </UiButton>
                  <UiButton v-else variant="primary" size="sm" @click="updateSuggestion('adopt')">
                    采用到下一课
                  </UiButton>
                  <UiButton variant="secondary" size="sm" @click="updateSuggestion('helpful')">
                    有帮助
                  </UiButton>
                  <UiButton variant="ghost" size="sm" @click="updateSuggestion('not_helpful')">
                    没帮助
                  </UiButton>
                </div>
              </UiCard>
            </template>
          </template>
        </section>

        <!-- Tab 3: Consents -->
        <section v-else-if="familyTab === 'consents'" class="space-y-4">
          <UiCard variant="subtle" padding="md">
            <label class="flex cursor-pointer items-start gap-3 text-sm font-semibold text-ink">
              <input
                v-model="guardian"
                type="checkbox"
                :disabled="busy || conflict || Boolean(pending)"
                class="mt-0.5 h-5 w-5 accent-forest"
              />
              <span>我是该儿童的监护人或已获监护人授权，并已阅读以下说明。</span>
            </label>
          </UiCard>

          <UiCard
            v-for="item in FAMILY_CONSENTS"
            :key="item.kind"
            :data-consent="item.kind"
            variant="default"
            padding="lg"
            as="article"
            class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"
          >
            <div class="max-w-2xl space-y-1.5 text-sm">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-bold text-ink">{{ item.title }}</h3>
                <UiBadge :tone="family.consents[item.kind].granted ? 'mint' : 'neutral'">
                  {{ family.consents[item.kind].granted ? '已开启' : '未开启' }}
                </UiBadge>
              </div>
              <p class="text-ink">{{ item.purpose }}</p>
              <p class="text-xs text-ink-muted">{{ item.service }}</p>
              <p class="text-xs text-ink-muted">{{ item.withdrawal }}</p>
              <p v-if="family.consents[item.kind].changedAt" class="text-xs text-ink-muted">
                最近确认：{{
                  new Date(family.consents[item.kind].changedAt!).toLocaleString('zh-CN', {
                    timeZone: 'Asia/Shanghai',
                  })
                }}
              </p>
            </div>
            <UiButton
              :variant="family.consents[item.kind].granted ? 'danger' : 'primary'"
              size="sm"
              class="shrink-0"
              :disabled="
                busy ||
                conflict ||
                Boolean(pending) ||
                (!family.consents[item.kind].granted && !guardian)
              "
              @click="changeConsent(item.kind, !family.consents[item.kind].granted)"
            >
              {{ family.consents[item.kind].granted ? '撤回' : '允许' }}{{ item.title }}
            </UiButton>
          </UiCard>

          <p class="text-xs text-ink-muted">说明版本：{{ FAMILY_POLICY_VERSION }}</p>
        </section>

        <!-- Tab 4: Sharing & Data Management -->
        <section v-else class="space-y-5">
          <UiAlert v-if="dataNotice" tone="success">{{ dataNotice }}</UiAlert>

          <UiCard v-if="selectedId" variant="default" padding="lg" class="space-y-4">
            <h2 class="text-base font-bold text-ink">创建指定分享</h2>
            <p v-if="!family.consents.artworkSharing.granted" class="text-xs text-ink-muted">
              请先在「逐项授权」开启作品分享授权。
            </p>
            <p v-else-if="!recordsOpen" class="text-xs text-ink-muted">
              请先在「学习记录与复习」验证并查看记录，再选择分享内容。
            </p>
            <div v-else class="space-y-4">
              <UiField label="分享内容" for-id="share-scope" :hint="shareSummary">
                <select
                  id="share-scope"
                  v-model="shareScope"
                  class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                >
                  <option value="course">指定课程</option>
                  <option value="artwork">一张已保存的绘本</option>
                  <option value="words">日期范围内的词语记录</option>
                </select>
              </UiField>

              <div v-if="shareScope === 'words'" class="grid grid-cols-2 gap-3">
                <UiField label="从">
                  <input
                    v-model="fromDate"
                    type="date"
                    :max="toDate || undefined"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                  />
                </UiField>
                <UiField label="到">
                  <input
                    v-model="toDate"
                    type="date"
                    :min="fromDate || undefined"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                  />
                </UiField>
              </div>
              <fieldset
                v-else
                class="max-h-60 space-y-2 overflow-y-auto rounded-xl border border-border bg-paper p-3.5"
              >
                <legend class="px-1 text-xs font-bold text-ink-muted">
                  {{ shareScope === 'artwork' ? '选择一节已保存绘本的课程' : '勾选想分享的课程' }}
                </legend>
                <label
                  v-for="record in visibleRecords"
                  :key="record.id"
                  class="flex cursor-pointer items-center gap-2.5 text-xs"
                >
                  <input
                    v-if="shareScope === 'artwork'"
                    v-model="artworkRecord"
                    name="book"
                    type="radio"
                    :value="record.id"
                    class="h-4 w-4 accent-forest"
                  />
                  <input
                    v-else
                    v-model="selectedRecords"
                    type="checkbox"
                    :value="record.id"
                    :disabled="selectedRecords.length >= 50 && !selectedRecords.includes(record.id)"
                    class="h-4 w-4 accent-forest"
                  />
                  <span>
                    {{ new Date(record.finishedAt).toLocaleString('zh-CN') }} ·
                    {{
                      record.wordEvidence
                        .slice(0, 3)
                        .map((w) => w.word)
                        .join(' / ') || '暂无词语'
                    }}
                  </span>
                </label>
              </fieldset>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <UiField label="接收人称呼（仅自己可见）" for-id="share-recipient">
                  <input
                    id="share-recipient"
                    v-model="shareRecipient"
                    maxlength="40"
                    autocomplete="off"
                    placeholder="例如：老师"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                  />
                </UiField>
                <UiField label="有效天数（1至30天）" for-id="share-days">
                  <input
                    id="share-days"
                    v-model.number="shareDays"
                    type="number"
                    min="1"
                    max="30"
                    class="min-h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm"
                  />
                </UiField>
              </div>

              <UiButton
                variant="primary"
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
              </UiButton>

              <UiAlert v-if="shareToken" tone="warning" title="凭证只显示一次">
                <div class="space-y-2 text-xs">
                  <UiField label="分享链接">
                    <input
                      :value="shareUrl"
                      readonly
                      class="w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 font-mono text-xs"
                      @focus="($event.target as HTMLInputElement).select()"
                    />
                  </UiField>
                  <UiField label="一次性接收码">
                    <input
                      :value="shareCode"
                      readonly
                      class="w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 font-mono text-xs"
                      @focus="($event.target as HTMLInputElement).select()"
                    />
                  </UiField>
                </div>
                <template #actions>
                  <UiButton variant="secondary" size="sm" @click="shareToken = shareCode = ''">
                    已转交，隐藏凭证
                  </UiButton>
                </template>
              </UiAlert>

              <ul v-if="shares.length" class="divide-y divide-border text-xs">
                <li
                  v-for="share in shares"
                  :key="share.id"
                  class="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span>
                    {{ share.recipientHint }} · {{ scopeLabel[share.scope ?? 'course'] }}
                    {{ share.objectIds.length }} 项 · 到期
                    {{ new Date(share.expiresAt).toLocaleString('zh-CN') }}
                    ({{
                      share.revokedAt
                        ? '已撤销'
                        : Date.parse(share.expiresAt) <= Date.now()
                          ? '已过期'
                          : '有效'
                    }})
                  </span>
                  <UiButton
                    v-if="!share.revokedAt"
                    variant="danger"
                    size="sm"
                    :disabled="dataBusy"
                    @click="revokeShare(share)"
                  >
                    撤销
                  </UiButton>
                </li>
              </ul>
            </div>
          </UiCard>

          <UiCard v-if="selectedId" variant="default" padding="md" class="space-y-3">
            <h2 class="text-base font-bold text-ink">导出当前儿童资料</h2>
            <p class="text-xs text-ink-muted">
              导出含所选儿童的审核版本、作答和词语记录、已保存的绘本 PNG 与文件校验清单。
            </p>
            <UiButton variant="secondary" :disabled="dataBusy" @click="exportChild">
              <UiIcon name="download" :size="16" />
              <span>生成并下载 ZIP</span>
            </UiButton>
          </UiCard>

          <UiCard variant="default" padding="md" class="space-y-4 border-danger/35">
            <h2 class="text-base font-bold text-danger">危险操作</h2>
            <div v-if="selectedId" class="space-y-2 border-b border-border pb-4">
              <p class="text-xs text-ink-muted">
                删除当前儿童档案会清除该儿童的记录、复习、建议、分享和导出，完成后不能恢复。
              </p>
              <UiButton variant="danger" size="sm" :disabled="dataBusy" @click="deleteChild">
                删除儿童档案
              </UiButton>
            </div>
            <div class="space-y-2">
              <p class="text-xs text-ink-muted">
                {{
                  family.adults.length > 1
                    ? '仅停用本人的登录、会话和邀请，关闭本人创建的课堂、分享与导出。其他成人和儿童资料保留。'
                    : '你是最后一位成人。注销会清理全部儿童档案、课程、记录、作品、分享及导出。'
                }}
              </p>
              <UiButton variant="danger" size="sm" :disabled="dataBusy" @click="deleteFamily">
                {{ family.adults.length > 1 ? '仅注销我的账号' : '注销账号并删除家庭资料' }}
              </UiButton>
            </div>
          </UiCard>
        </section>
      </template>
    </div>

    <UiModal
      :open="Boolean(confirmation)"
      title="请确认本次操作"
      :description="confirmation"
      @close="cancel"
    >
      <template #actions>
        <UiButton variant="secondary" @click="cancel">取消</UiButton>
        <UiButton variant="danger" @click="confirm">确认继续</UiButton>
      </template>
    </UiModal>
  </PublicShell>
</template>
