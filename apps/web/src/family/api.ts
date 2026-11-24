import type { FamilyCommand, FamilySnapshot } from '@telltale/contracts/family';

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
}
