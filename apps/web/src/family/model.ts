import { computed, ref } from 'vue';
import type {
  ChildProfile,
  ConsentKind,
  FamilyCommand,
  FamilySuggestion,
  FamilySnapshot,
  FamilyExport,
  FamilyShare,
  DataTask,
  DataTaskCreateInput,
  LearningRecord,
  ReviewCompletionInput,
  ReviewItem,
  SuggestionActionInput,
  ShareCreateInput,
} from '@telltale/contracts/family';
import { FAMILY_POLICY_VERSION } from '@telltale/contracts/family-options';
import { FamilyApi, FamilyApiError, type FamilyClient } from './api';

export type ProfileDraft = Pick<
  ChildProfile,
  'nickname' | 'gradeBand' | 'englishStart' | 'avatarId'
>;
const emptyProfile = (): ProfileDraft => ({
  nickname: '',
  gradeBand: '1-2',
  englishStart: 'new',
  avatarId: 'cat',
});
const profileOf = (child: ChildProfile): ProfileDraft => ({
  nickname: child.nickname,
  gradeBand: child.gradeBand,
  englishStart: child.englishStart,
  avatarId: child.avatarId,
});

export function familyModel(api: FamilyClient = new FamilyApi()) {
  const family = ref<FamilySnapshot | null>(null),
    selectedId = ref(''),
    draft = ref(emptyProfile());
  const busy = ref(false),
    ready = ref(false),
    error = ref(''),
    errorCode = ref(''),
    notice = ref('');
  const guardian = ref(false),
    conflict = ref(false),
    pending = ref<FamilyCommand | null>(null);
  let generation = 0;
  const selected = computed(() =>
    family.value?.children.find((child) => child.id === selectedId.value),
  );
  const dirty = computed(
    () =>
      JSON.stringify(draft.value) !==
      JSON.stringify(selected.value ? profileOf(selected.value) : emptyProfile()),
  );
  function resetDraft(id = '') {
    selectedId.value = id;
    const child = family.value?.children.find((item) => item.id === id);
    draft.value = child ? profileOf(child) : emptyProfile();
  }
  function clear() {
    // 离页、隐藏或身份失效后，迟到响应不能把私人资料重新放回页面。
    generation++;
    family.value = null;
    resetDraft();
    pending.value = null;
    guardian.value = false;
    ready.value = false;
    busy.value = false;
    conflict.value = false;
    error.value = '';
    errorCode.value = '';
    notice.value = '';
    api.clear();
  }
  function failure(value: unknown) {
    if (!(value instanceof FamilyApiError)) throw value;
    if (value.status === 401 || (value.status === 403 && value.code !== 'REVERIFY_REQUIRED'))
      clear();
    error.value = value.message;
    errorCode.value = value.code;
    conflict.value = value.status === 409;
    // 断网或服务端故障时写入结果可能未知，保留原操作编号，避免重试生成重复档案。
    if (value.status !== 0 && value.status < 500) pending.value = null;
  }
  async function load() {
    if (busy.value) return;
    const token = ++generation;
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
      const result = await api.read();
      if (token !== generation) return;
      family.value = result;
      resetDraft();
      ready.value = true;
      conflict.value = false;
      pending.value = null;
      errorCode.value = '';
      guardian.value = false;
    } catch (value) {
      if (token === generation) failure(value);
    } finally {
      if (token === generation) busy.value = false;
    }
  }
  async function send(command: FamilyCommand, success: string) {
    if (busy.value || conflict.value) return;
    const token = ++generation;
    busy.value = true;
    error.value = '';
    notice.value = '';
    pending.value = command;
    try {
      const result = await api.command(command);
      if (token !== generation) return;
      family.value = result.family;
      // 其他分项授权不能抹掉正在编辑的昵称；撤回记录授权后才随档案一起清除草稿。
      if (command.action !== 'setConsent' || !result.family.consents.learningRecords.granted)
        resetDraft(
          result.childId ??
            (result.family.children.some((child) => child.id === selectedId.value)
              ? selectedId.value
              : ''),
        );
      ready.value = true;
      pending.value = null;
      errorCode.value = '';
      notice.value = success;
    } catch (value) {
      if (token === generation) failure(value);
    } finally {
      if (token === generation) busy.value = false;
    }
  }
  const operation = () => ({
    operationId: crypto.randomUUID(),
    expectedRevision: family.value!.revision,
  });
  function create() {
    if (!pending.value)
      return send(
        { action: 'createFamily', operationId: crypto.randomUUID() },
        '家庭资料已建立，三项授权均未开启。',
      );
  }
  function save() {
    if (!family.value || pending.value || !family.value.consents.learningRecords.granted) return;
    // 联系方式和未知字段由服务端再次校验；客户端只发送四个允许编辑的字段。
    const profile = { ...draft.value, nickname: draft.value.nickname.trim() };
    if (Array.from(profile.nickname).length < 1 || Array.from(profile.nickname).length > 20) {
      error.value = '请填写1至20个字的昵称。';
      return;
    }
    return send(
      selectedId.value
        ? { ...operation(), action: 'updateChild', childId: selectedId.value, profile }
        : { ...operation(), action: 'createChild', profile },
      '儿童档案已保存。',
    );
  }
  function consent(kind: ConsentKind, granted: boolean) {
    if (!family.value || pending.value) return;
    if (granted && !guardian.value) {
      error.value = '请先确认监护关系声明。';
      return;
    }
    return send(
      {
        ...operation(),
        action: 'setConsent',
        kind,
        granted,
        guardianDeclared: guardian.value,
        policyVersion: FAMILY_POLICY_VERSION,
      },
      granted ? '本项授权已开启。' : '本项授权已撤回。',
    );
  }
  function retry() {
    if (pending.value) return send(pending.value, '操作已确认完成。');
  }
  async function records(childId = selectedId.value): Promise<LearningRecord[]> {
    if (!childId || !api.records) return [];
    return api.records(childId);
  }
  async function reviews(childId = selectedId.value): Promise<ReviewItem[]> {
    if (!childId || !api.reviews) return [];
    return api.reviews(childId);
  }
  async function suggestion(childId = selectedId.value): Promise<FamilySuggestion | null> {
    if (!childId || !api.suggestion) return null;
    return api.suggestion(childId);
  }
  async function completeReview(input: ReviewCompletionInput) {
    if (!api.completeReview) return null;
    return api.completeReview(input);
  }
  async function actSuggestion(input: SuggestionActionInput) {
    if (!api.actSuggestion) return null;
    return api.actSuggestion(input);
  }
  async function shares(childId = selectedId.value): Promise<FamilyShare[]> {
    if (!childId || !api.shares) return [];
    return api.shares(childId);
  }
  async function createShare(input: ShareCreateInput) {
    if (!api.createShare) return null;
    return api.createShare(input);
  }
  async function revokeShare(shareId: string) {
    if (!api.revokeShare) return null;
    return api.revokeShare(shareId);
  }
  async function createDataTask(
    input: DataTaskCreateInput,
  ): Promise<{ task: DataTask; export?: FamilyExport; downloadToken?: string } | null> {
    if (!api.createDataTask) return null;
    return api.createDataTask(input);
  }
  async function downloadExport(exportId: string, downloadToken: string) {
    if (!api.downloadExport) return null;
    return api.downloadExport(exportId, downloadToken);
  }
  return {
    family,
    selectedId,
    selected,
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
    resetDraft,
    clear,
    load,
    create,
    save,
    consent,
    retry,
    records,
    reviews,
    suggestion,
    completeReview,
    actSuggestion,
    shares,
    createShare,
    revokeShare,
    createDataTask,
    downloadExport,
  };
}
