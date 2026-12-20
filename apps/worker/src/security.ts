import { z } from 'zod';

// Dokploy 在容器外终止 TLS，容器明确强制 Secure。只有本地开发的回环 HTTP 地址允许普通 Cookie。
export function secureCookies(request: Request, env: Env) {
  const url = new URL(request.url);
  return (
    ('TELLTALE_SECURE_COOKIES' in env && env.TELLTALE_SECURE_COOKIES === '1') ||
    url.protocol === 'https:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  );
}
export const settingsSchema = z.strictObject({
  gradeBand: z.enum(['1-2', '3-4', '5-6']).optional(),
  showChinese: z.boolean(),
  volume: z.number().min(0).max(1),
  reduceMotion: z.boolean(),
});
export const createSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('class'),
    settings: settingsSchema,
    adultCode: z.string().regex(/^\d{6}$/),
    groupSize: z.number().int().min(1).max(1000).optional(),
  }),
  z.strictObject({
    // 个人不留档体验不收集小组人数，也不接受儿童档案编号或复习记录。
    kind: z.literal('sample'),
    settings: settingsSchema,
    adultCode: z.string().regex(/^\d{6}$/),
  }),
  z.strictObject({
    kind: z.literal('family'),
    settings: settingsSchema,
    childId: z.uuid(),
    reviewKeys: z
      .array(z.string().min(1).max(400))
      .max(3)
      .refine((keys) => new Set(keys).size === keys.length)
      .default([]),
  }),
]);
export const uuid = z.uuid();
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function requireCondition(
  value: unknown,
  status: number,
  code: string,
  message: string,
): asserts value {
  if (!value) throw new HttpError(status, code, message);
}
export const randomToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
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
  // Web Crypto在Node与workerd的扩展方法不一致，使用固定长度字节比较保持跨运行时行为一致。
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index++)
    difference |= leftBytes[index]! ^ rightBytes[index]!;
  return difference === 0;
}
export async function readJson(request: Request): Promise<unknown> {
  requireCondition(
    request.headers.get('content-type')?.split(';')[0] === 'application/json',
    415,
    'CONTENT_TYPE',
    '请使用 JSON 提交。',
  );
  const reader = request.body?.getReader();
  requireCondition(reader, 400, 'INPUT_INVALID', '缺少请求内容。');
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32_000) {
        await reader.cancel();
        throw new HttpError(413, 'INPUT_TOO_LARGE', '提交内容超过大小限制。');
      }
      chunks.push(value);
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
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    if (error instanceof SyntaxError) throw new HttpError(400, 'INPUT_INVALID', 'JSON 格式无效。');
    throw error;
  }
}
