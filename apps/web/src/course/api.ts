import { invalidateTabs } from '../entry/session-events';
import type {
  CourseSnapshot,
  CourseReview,
  CourseAttempt,
  PracticeReport,
  MistakeReview,
} from '@telltale/contracts';
import { COURSE_MEDIA_PATH, COURSE_AUDIO_PATH } from '@telltale/contracts';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export interface CourseResult {
  session: CourseSnapshot;
  csrf?: string;
  runtime?: string;
}
let csrf = '';
let runtime = '';
const operations = new Map<string, string>();

async function request<T>(path: string, body?: unknown, adultCode = ''): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-Telltale-Request': '1',
      'X-CSRF-Token': csrf,
      'X-Runtime-Token': runtime,
      ...(adultCode ? { 'X-Adult-Code': adultCode } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  let data: {
    error?: { code?: string; message?: string };
    csrf?: string;
    runtime?: string;
  } | null = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok)
    throw new ApiError(
      response.status,
      data?.error?.code ?? 'REQUEST_FAILED',
      data?.error?.message ??
        (response.status >= 500
          ? '课程服务暂时不可用，请稍后重试。'
          : `请求失败（${response.status}）。`),
    );
  if (!data)
    throw new ApiError(response.status, 'INVALID_RESPONSE', '课程服务返回异常，请稍后重试。');
  if (
    body !== undefined &&
    ['session', 'course/approve', 'course/unlock', 'course/close'].includes(path)
  )
    invalidateTabs('mode');
  if (data.csrf) csrf = data.csrf;
  if (data.runtime) runtime = data.runtime;
  return data as T;
}
export const loadSession = () => request<CourseResult>('session');
export const createSession = (
  settings: CourseSnapshot['settings'],
  adultCode: string,
  groupSize?: number,
) => request<CourseResult>('session', { kind: 'class', settings, adultCode, groupSize });
// 家庭不留档体验只发送本课设置与口令，不接受档案或小组信息。
export const createSampleSession = (settings: CourseSnapshot['settings'], adultCode: string) =>
  request<CourseResult>('session', { kind: 'sample', settings, adultCode });
export const getReview = () => request<CourseReview>('course/review');
export async function getCourseImage(path: string) {
  if (!path.startsWith(COURSE_MEDIA_PATH)) throw new Error('课程图片地址无效。');
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-Runtime-Token': runtime },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok || response.headers.get('content-type') !== 'image/png')
    throw new ApiError(response.status, 'MEDIA_LOAD_FAILED', '本课图片加载失败，请重试。');
  return response.blob();
}
export async function getCourseAudio(path: string, signal: AbortSignal) {
  if (
    !path.startsWith(COURSE_AUDIO_PATH) ||
    !/^[a-f0-9-]{36}$/.test(path.slice(COURSE_AUDIO_PATH.length))
  )
    throw new Error('无效的课堂音频。');
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-Runtime-Token': runtime },
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok || response.headers.get('content-type') !== 'audio/mpeg')
    throw new ApiError(response.status, 'AUDIO_LOAD_FAILED', '朗读加载失败，请重试。');
  return response.blob();
}
export const getReport = () => request<PracticeReport>('course/report');
export const heartbeat = () => request<{ expiresAt: number }>('course/heartbeat', {});
export async function unlock(code = ''): Promise<CourseResult> {
  const result = await request<CourseResult>('course/unlock', {}, code);
  runtime = '';
  return result;
}
export const adoptCourse = () => request<{ childId: string }>('course/adopt', {});
export async function closeSession() {
  await request('course/close', {});
  csrf = '';
  runtime = '';
  operations.clear();
}
export async function command<T = CourseResult>(
  action: string,
  data: Record<string, unknown> = {},
): Promise<T> {
  const key = JSON.stringify({ action, data });
  const operationId = operations.get(key) ?? crypto.randomUUID();
  operations.set(key, operationId);
  const result = await request<T>(`course/${action}`, { ...data, operationId });
  operations.delete(key);
  return result;
}
export const recordEvent = (kind: string, targetId: string) =>
  command<{ recorded?: boolean; hint?: string }>('event', { kind, targetId });
export const submitAnswer = (data: Record<string, unknown>) =>
  command<{ attempt: CourseAttempt; message: string; mistakes: MistakeReview[] }>('answer', data);
