import { invalidateTabs } from '../entry/session-events';
import type {
  FamilyCommand,
  FamilySnapshot,
  FamilySuggestion,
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

export class FamilyApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export interface FamilyClient {
  read(): Promise<FamilySnapshot | null>;
  command(input: FamilyCommand): Promise<{ family: FamilySnapshot; childId: string | null }>;
  clear(): void;
  records?(childId: string): Promise<LearningRecord[]>;
  reviews?(childId: string): Promise<ReviewItem[]>;
  suggestion?(childId: string): Promise<FamilySuggestion | null>;
  completeReview?(input: ReviewCompletionInput): Promise<ReviewItem>;
  actSuggestion?(input: SuggestionActionInput): Promise<FamilySuggestion>;
  shares?(childId: string): Promise<FamilyShare[]>;
  createShare?(
    input: ShareCreateInput,
  ): Promise<{ share: FamilyShare; token: string; code: string }>;
  revokeShare?(shareId: string): Promise<FamilyShare>;
  createDataTask?(
    input: DataTaskCreateInput,
  ): Promise<{ task: DataTask; export?: FamilyExport; downloadToken?: string }>;
  downloadExport?(exportId: string, downloadToken: string): Promise<Blob>;
}
export class FamilyApi implements FamilyClient {
  #csrf = '';
  #view = '';
  confirmCode?: (purpose: string) => Promise<string>;
  async #proof(purpose: string) {
    const code = await this.confirmCode?.(purpose);
    if (!code) throw new FamilyApiError(400, 'CANCELLED', '已取消本次操作。');
    return { 'X-Adult-Code': code };
  }
  async authenticate(action: 'register' | 'login' | 'join', code: string) {
    this.clear();
    const result = await this.#requestPath<{ csrf: string; code?: string }>(
      '/api/v1/family/session',
      action === 'register' ? { action } : { action, code },
    );
    this.#csrf = result.csrf;
    return result.code ?? '';
  }
  async startCourse(childId: string, reviewKeys: string[]) {
    // 由服务端绑定儿童，标签跳转不在地址栏留下儿童标识或令牌。
    return this.#requestPath('/api/v1/session', {
      kind: 'family',
      childId,
      reviewKeys,
      settings: { showChinese: true, volume: 0.8, reduceMotion: true },
    });
  }
  async logout() {
    await this.#requestPath('/api/v1/family/session', undefined, 'DELETE');
    this.clear();
  }
  async invitation(revoke: boolean) {
    const headers = await this.#proof(
      revoke
        ? '撤销尚未使用的邀请码'
        : '邀请新的成人成员。对方加入后可以查看和管理整个家庭的资料。',
    );
    return this.#requestPath<{ code?: string }>(
      '/api/v1/family/invitations',
      revoke ? undefined : {},
      revoke ? 'DELETE' : undefined,
      headers,
    );
  }
  async openRecords(childId: string) {
    const generation = this.#generation;
    const result = await this.#requestPath<{ view: string }>(
      '/api/v1/family/record-access',
      { childId },
      undefined,
      await this.#proof('查看所选儿童的记录，十分钟后自动关闭。'),
    );
    if (generation !== this.#generation) return;
    this.#view = result.view;
  }
  closeRecords() {
    this.#view = '';
  }
  #generation = 0;
  // 浏览器原生fetch要求Window接收者，不能把原函数直接作为实例方法调用。
  constructor(
    private readonly transport: typeof fetch = (input, init) => globalThis.fetch(input, init),
  ) {}
  clear() {
    this.#generation++;
    this.#csrf = '';
    this.closeRecords();
  }
  async #request(command?: FamilyCommand) {
    const generation = this.#generation;
    const proof =
      command &&
      (command.action === 'deleteChild' || (command.action === 'setConsent' && !command.granted))
        ? await this.#proof('确认删除档案或撤回授权。')
        : {};
    let response: Response;
    try {
      response = await this.transport(command ? '/api/v1/family/commands' : '/api/v1/family', {
        method: command ? 'POST' : 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Telltale-Request': '1',
          'X-CSRF-Token': this.#csrf,
          ...proof,
        },
        ...(command ? { body: JSON.stringify(command) } : {}),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      if (
        error instanceof TypeError ||
        (error instanceof DOMException && ['TimeoutError', 'AbortError'].includes(error.name))
      )
        throw new FamilyApiError(
          0,
          'NETWORK_ERROR',
          '连接没有完成，请重试。已填写的内容仍保留在本页。',
        );
      throw error;
    }
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new FamilyApiError(
        response.status,
        'SERVICE_ERROR',
        '家庭服务暂时无法读取，请稍后重试。',
      );
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401 || data.error?.code === 'ADULT_REQUIRED') this.clear();
      throw new FamilyApiError(
        response.status,
        data.error?.code ?? 'SERVICE_ERROR',
        data.error?.message ?? '操作没有完成，请重新读取。',
      );
    }
    if (generation === this.#generation && typeof data.csrf === 'string') this.#csrf = data.csrf;
    return data;
  }
  async read(): Promise<FamilySnapshot | null> {
    return (await this.#request()).family;
  }
  async command(input: FamilyCommand): Promise<{ family: FamilySnapshot; childId: string | null }> {
    const result = await this.#request(input);
    if (input.action === 'deleteChild' || (input.action === 'setConsent' && !input.granted))
      invalidateTabs('permission');
    return result;
  }
  async records(childId: string): Promise<LearningRecord[]> {
    const records: LearningRecord[] = [];
    const params = new URLSearchParams({ childId });
    const view = this.#view;
    for (;;) {
      const page = await this.#requestPath<LearningRecord[]>('/api/v1/family/records?' + params);
      if (view !== this.#view) throw new FamilyApiError(0, 'STALE_RESPONSE', '记录视图已关闭。');
      records.push(...page);
      if (page.length < 100) return records;
      const next = page.at(-1)!.id;
      if (next === params.get('before')) throw new Error('记录没有翻页，请重新打开。');
      params.set('before', next);
    }
  }
  async reviews(childId: string): Promise<ReviewItem[]> {
    return this.#requestPath(`/api/v1/family/reviews?childId=${encodeURIComponent(childId)}`);
  }
  async suggestion(childId: string): Promise<FamilySuggestion | null> {
    return this.#requestPath(`/api/v1/family/suggestion?childId=${encodeURIComponent(childId)}`);
  }
  async completeReview(input: ReviewCompletionInput): Promise<ReviewItem> {
    return this.#requestPath('/api/v1/family/reviews/complete', input);
  }
  async actSuggestion(input: SuggestionActionInput): Promise<FamilySuggestion> {
    return this.#requestPath('/api/v1/family/suggestions', input, undefined, {
      'X-Record-View': this.#view,
    });
  }
  async shares(childId: string): Promise<FamilyShare[]> {
    return this.#requestPath(`/api/v1/family/shares?childId=${encodeURIComponent(childId)}`);
  }
  async createShare(
    input: ShareCreateInput,
  ): Promise<{ share: FamilyShare; token: string; code: string }> {
    return this.#requestPath(
      '/api/v1/family/shares',
      input,
      undefined,
      await this.#proof('为当前儿童创建指定范围的分享。'),
    );
  }
  async revokeShare(shareId: string): Promise<FamilyShare> {
    return this.#requestPath(
      `/api/v1/family/shares/${encodeURIComponent(shareId)}`,
      undefined,
      'DELETE',
      await this.#proof('撤销此次分享。'),
    );
  }
  async createDataTask(
    input: DataTaskCreateInput,
  ): Promise<{ task: DataTask; export?: FamilyExport; downloadToken?: string }> {
    return this.#requestPath(
      '/api/v1/family/data-tasks',
      input,
      undefined,
      await this.#proof(
        input.kind === 'export'
          ? '导出当前儿童资料。'
          : input.kind === 'childDeletion'
            ? '删除当前儿童的全部资料。'
            : input.kind === 'adultDeletion'
              ? '仅注销我的成人账号，终止本人会话、邀请、分享及导出。'
              : '注销最后一位成人并删除家庭全部资料。',
      ),
    );
  }
  async downloadArtwork(childId: string, recordId: string) {
    const params = new URLSearchParams({ childId, recordId });
    return this.#download(
      '/api/v1/family/artwork?' + params,
      { 'X-Record-View': this.#view },
      'image/png',
    );
  }
  async downloadExport(exportId: string, downloadToken: string): Promise<Blob> {
    return this.#download(
      '/api/v1/family/exports/' + encodeURIComponent(exportId) + '/download',
      { 'X-Download-Token': downloadToken },
      'application/zip',
    );
  }
  async #download(path: string, headers: Record<string, string>, type: string) {
    const generation = this.#generation;
    let response: Response;
    try {
      response = await this.transport(path, {
        method: 'GET',
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      if (
        error instanceof TypeError ||
        (error instanceof DOMException && ['TimeoutError', 'AbortError'].includes(error.name))
      )
        throw new FamilyApiError(0, 'NETWORK_ERROR', '连接没有完成，请重试。');
      throw error;
    }
    if (!response.ok) {
      const data = await response.json();
      if (response.status === 401 || data.error?.code === 'ADULT_REQUIRED') this.clear();
      throw new FamilyApiError(
        response.status,
        data.error?.code ?? 'SERVICE_ERROR',
        data.error?.message ?? '导出没有完成，请重新发起。',
      );
    }
    if (generation !== this.#generation)
      throw new FamilyApiError(0, 'STALE_RESPONSE', '页面已更新，请重新读取。');
    if (response.headers.get('Content-Type')?.split(';')[0] !== type)
      throw new FamilyApiError(0, 'FILE_TYPE', '下载内容格式异常。');
    const file = await response.blob();
    if (!file.size || generation !== this.#generation)
      throw new FamilyApiError(0, 'STALE_RESPONSE', '文件已失效，请重新读取。');
    return file;
  }
  async #requestPath<T>(
    path: string,
    input?: unknown,
    method?: 'DELETE',
    extra: Record<string, string> = {},
  ): Promise<T> {
    const generation = this.#generation;
    let response: Response;
    try {
      response = await this.transport(path, {
        method: method ?? (input ? 'POST' : 'GET'),
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Telltale-Request': '1',
          'X-CSRF-Token': this.#csrf,
          ...(this.#view && !input && !method ? { 'X-Record-View': this.#view } : {}),
          ...extra,
        },
        ...(input ? { body: JSON.stringify(input) } : {}),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      if (
        error instanceof TypeError ||
        (error instanceof DOMException && ['TimeoutError', 'AbortError'].includes(error.name))
      )
        throw new FamilyApiError(
          0,
          'NETWORK_ERROR',
          '连接没有完成，请重试。已填写的内容仍保留在本页。',
        );
      throw error;
    }
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401 || data.error?.code === 'ADULT_REQUIRED') this.clear();
      throw new FamilyApiError(
        response.status,
        data.error?.code ?? 'SERVICE_ERROR',
        data.error?.message ?? '操作没有完成，请重新读取。',
      );
    }
    if (generation !== this.#generation)
      throw new FamilyApiError(0, 'STALE_RESPONSE', '页面已更新，请重新读取。');
    if (path === '/api/v1/family/session' && (input || method)) invalidateTabs('account');
    if (path === '/api/v1/session' && input) invalidateTabs('mode');
    if (path === '/api/v1/family/record-access' && input) invalidateTabs('records');
    if (
      path === '/api/v1/family/data-tasks' &&
      input &&
      (input as DataTaskCreateInput).kind !== 'export'
    )
      invalidateTabs('permission');
    if (method === 'DELETE' && path.includes('/shares/')) invalidateTabs('share');
    return data as T;
  }
}
