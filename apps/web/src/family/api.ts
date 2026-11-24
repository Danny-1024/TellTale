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
  createShare?(input: ShareCreateInput): Promise<{ share: FamilyShare; token: string }>;
  revokeShare?(shareId: string): Promise<FamilyShare>;
  createDataTask?(input: DataTaskCreateInput): Promise<{ task: DataTask; export?: FamilyExport }>;
  downloadExport?(exportId: string): Promise<Blob>;
}
export class FamilyApi implements FamilyClient {
  #csrf = '';
  #generation = 0;
  // 浏览器原生fetch要求Window接收者，不能把原函数直接作为实例方法调用。
  constructor(
    private readonly transport: typeof fetch = (input, init) => globalThis.fetch(input, init),
  ) {}
  clear() {
    this.#generation++;
    this.#csrf = '';
  }
  async #request(command?: FamilyCommand) {
    const generation = this.#generation;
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
      if ([401, 403].includes(response.status)) this.clear();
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
    return this.#request(input);
  }
  async records(childId: string): Promise<LearningRecord[]> {
    return this.#requestPath(`/api/v1/family/records?childId=${encodeURIComponent(childId)}`);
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
    return this.#requestPath('/api/v1/family/suggestions', input);
  }
  async shares(childId: string): Promise<FamilyShare[]> {
    return this.#requestPath(`/api/v1/family/shares?childId=${encodeURIComponent(childId)}`);
  }
  async createShare(input: ShareCreateInput): Promise<{ share: FamilyShare; token: string }> {
    return this.#requestPath('/api/v1/family/shares', input);
  }
  async revokeShare(shareId: string): Promise<FamilyShare> {
    return this.#requestPath(
      `/api/v1/family/shares/${encodeURIComponent(shareId)}`,
      undefined,
      'DELETE',
    );
  }
  async createDataTask(
    input: DataTaskCreateInput,
  ): Promise<{ task: DataTask; export?: FamilyExport }> {
    return this.#requestPath('/api/v1/family/data-tasks', input);
  }
  async downloadExport(exportId: string): Promise<Blob> {
    const generation = this.#generation;
    let response: Response;
    try {
      response = await this.transport(
        `/api/v1/family/exports/${encodeURIComponent(exportId)}/download`,
        {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          signal: AbortSignal.timeout(15_000),
        },
      );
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
      if ([401, 403].includes(response.status)) this.clear();
      throw new FamilyApiError(
        response.status,
        data.error?.code ?? 'SERVICE_ERROR',
        data.error?.message ?? '导出没有完成，请重新发起。',
      );
    }
    if (generation !== this.#generation)
      throw new FamilyApiError(0, 'STALE_RESPONSE', '页面已更新，请重新读取。');
    return response.blob();
  }
  async #requestPath<T>(path: string, input?: unknown, method?: 'DELETE'): Promise<T> {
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
      if ([401, 403].includes(response.status)) this.clear();
      throw new FamilyApiError(
        response.status,
        data.error?.code ?? 'SERVICE_ERROR',
        data.error?.message ?? '操作没有完成，请重新读取。',
      );
    }
    if (generation !== this.#generation)
      throw new FamilyApiError(0, 'STALE_RESPONSE', '页面已更新，请重新读取。');
    return data as T;
  }
}
