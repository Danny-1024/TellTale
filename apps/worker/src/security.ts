import { z } from 'zod';

export const uuid = z.uuid();

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    private readonly retryAfter?: number,
  ) {
    super(message);
  }

  toResponse(headers: Record<string, string>) {
    return Response.json(
      { error: { code: this.code, message: this.message } },
      {
        status: this.status,
        headers:
          this.retryAfter === undefined
            ? headers
            : { ...headers, 'Retry-After': String(this.retryAfter) },
      },
    );
  }
}

export function requireQuota(retryAt: number, action: string, alternative = '') {
  if (retryAt === 0) return;
  const seconds = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
  const until = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(Math.ceil(retryAt / 1000) * 1000);
  throw new HttpError(
    429,
    'RATE_LIMITED',
    `${action}过于频繁，请在北京时间 ${until} 后重试。${alternative}`,
    seconds,
  );
}

export function requireCondition(
  value: unknown,
  status: number,
  code: string,
  message: string,
): asserts value {
  if (!value) throw new HttpError(status, code, message);
}

export async function digest(text: string): Promise<string> {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
}

export function equalToken(left: string, right: string): boolean {
  const encoder = new TextEncoder();
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  if (leftBytes.length !== rightBytes.length) return false;
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index++)
    difference |= leftBytes[index]! ^ rightBytes[index]!;
  return difference === 0;
}

export async function readJson(request: Request, byteLimit = 32_000): Promise<unknown> {
  requireCondition(
    request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() === 'application/json',
    415,
    'CONTENT_TYPE',
    '请使用 JSON 格式提交。',
  );
  const declared = Number(request.headers.get('content-length') ?? '0');
  requireCondition(!declared || declared <= byteLimit, 413, 'PAYLOAD_TOO_LARGE', '提交内容过大。');
  const reader = request.body?.getReader();
  requireCondition(reader, 400, 'INPUT_INVALID', '缺少请求内容。');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > byteLimit) {
        await reader.cancel();
        throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '提交内容过大。');
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    throw new HttpError(400, 'INPUT_INVALID', 'JSON 格式不正确。');
  }
}
