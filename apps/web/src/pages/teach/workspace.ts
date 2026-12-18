import type { OrgMember } from '@telltale/contracts';
import { reactive } from 'vue';

export interface Budget {
  voice?: { used: number; limit: number; remaining: number; resetAt: number };
  period: string;
  limitFen: number;
  usedFen: number;
  actualFen: number;
  pendingFen: number;
  reservedFen: number;
  level: number;
  enabled: boolean;
  configured: boolean;
  version: number;
}

export interface Credentials {
  member: OrgMember;
  token: string;
  loginCode?: string;
}

export function createWorkspace() {
  // 凭据只在当前标签页内有效。切换身份会丢弃未完成请求的响应。
  let token = '';
  let epoch = 0;
  let pending: AbortController | undefined;
  const retries = new Map<string, { digest: string; id: string }>();
  const state = reactive({
    member: null as OrgMember | null,
    busy: false,
    error: '',
    notice: '',
    issued: '',
    budget: null as Budget | null,
    locked: false,
  });
  const clear = () => {
    epoch++;
    pending?.abort();
    retries.clear();
    token = '';
    Object.assign(state, {
      member: null,
      busy: false,
      error: '',
      notice: '',
      issued: '',
      budget: null,
      locked: false,
    });
  };

  async function request<T>(
    action: string,
    data: object = {},
    expectedVersion = 0,
    signal?: AbortSignal,
  ): Promise<T> {
    const current = epoch;
    const controller = new AbortController();
    pending = controller;
    let operationId: string = crypto.randomUUID();
    const retryable = [
      'generate',
      'book-approve',
      'book-reset',
      'photo-save',
      'photo-revoke',
      'edit',
      'start',
      'advance',
      'consent',
      'switch',
      'invite',
      'revoke',
      'reconcile',
      'impact-scores',
      'impact-note',
      'impact-review',
      'service-train',
      'service-independent',
      'service-feedback',
      'service-change',
      'service-verify',
    ].includes(action);
    if (retryable) {
      const bytes = new TextEncoder().encode(JSON.stringify([expectedVersion, data]));
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).join(
        '.',
      );
      const prior = retries.get(action);
      if (current !== epoch) throw new Error('工作台已退出。');
      if (prior?.digest === digest) operationId = prior.id;
      retries.set(action, { digest, id: operationId });
    }
    const response = await fetch('/api/v1/org/' + action, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'X-Telltale-Request': '1',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify({ operationId, expectedVersion, data }),
      signal: AbortSignal.any([
        controller.signal,
        ...(signal ? [signal] : []),
        AbortSignal.timeout(
          action === 'book-image'
            ? 135000
            : action === 'generate' || action.startsWith('book-')
              ? 60_000
              : 15_000,
        ),
      ]),
    });
    const result = await response.json();
    if (current !== epoch) throw new Error('工作台已退出。');
    if (response.ok || (response.status < 500 && result.error?.code !== 'PLAN_PENDING'))
      retries.delete(action);
    if (!response.ok) {
      const message = result.error?.message || '请求未完成，请重试。';
      if (
        token &&
        (response.status === 401 ||
          result.error?.code === 'FAMILY_ACTIVE' ||
          result.error?.code === 'CLASS_ACTIVE')
      ) {
        clear();
        state.error = '登录已失效，请重新登录。';
      }
      throw new Error(response.status === 409 ? message + ' 请重新读取后再试。' : message);
    }
    return result as T;
  }

  async function run(operation: () => Promise<void>) {
    if (state.busy) return;
    const current = epoch;
    state.busy = true;
    state.error = state.notice = '';
    try {
      await operation();
    } catch (cause) {
      if (current !== epoch) return;
      state.error =
        cause instanceof TypeError || cause instanceof DOMException || cause instanceof SyntaxError
          ? '暂时没有收到结果，请检查网络后重试。'
          : cause instanceof Error
            ? cause.message
            : '操作未完成。';
    } finally {
      if (current === epoch) state.busy = false;
    }
  }
  function enter(auth: Credentials) {
    token = auth.token;
    state.member = auth.member;
    state.issued = auth.loginCode ?? '';
  }
  function exit() {
    const prior = token;
    clear();
    if (prior) {
      void fetch('/api/v1/org/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'X-Telltale-Request': '1',
          Authorization: 'Bearer ' + prior,
        },
        body: JSON.stringify({ operationId: crypto.randomUUID(), expectedVersion: 0, data: {} }),
      }).catch(() => {});
    }
  }
  async function loadBudget() {
    state.budget = await request<Budget>('budget');
  }
  return { state, run, request, enter, exit, loadBudget };
}

export type Workspace = ReturnType<typeof createWorkspace>;
