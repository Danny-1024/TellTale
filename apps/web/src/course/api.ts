import type {
  AsrResponse,
  CapabilitiesResponse,
  LessonData,
  LessonGenerateRequest,
  LessonImageRequest,
  LessonImageResponse,
  LessonPlanRequest,
  LessonPlanResponse,
  PilotImpactSummary,
  PilotMetaInput,
  PilotRecordInput,
} from '@telltale/contracts';

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function parseJsonResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  const raw = await response.text();
  let payload: { error?: { code?: string; message?: string } } | T | null = null;
  if (raw) {
    try {
      payload = JSON.parse(raw) as T;
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const err =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload as { error?: { code?: string; message?: string } }).error
        : undefined;
    throw new ApiError(
      err?.code ?? `HTTP_${response.status}`,
      err?.message ?? (response.status >= 500 ? '服务暂时不可用，请稍后重试。' : fallbackMessage),
      response.status,
    );
  }
  if (payload === null) {
    throw new ApiError('EMPTY_RESPONSE', '服务返回内容为空，请稍后重试。', response.status);
  }
  return payload as T;
}

function writeHeaders() {
  return {
    'Content-Type': 'application/json',
    'X-TellTale-Request': '1',
  };
}

export async function fetchCapabilities(signal?: AbortSignal): Promise<CapabilitiesResponse> {
  const response = await fetch('/api/v1/capabilities', {
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<CapabilitiesResponse>(response, '无法读取服务状态。');
}

export async function generateLesson(
  input: LessonGenerateRequest,
  signal?: AbortSignal,
): Promise<LessonData> {
  const response = await fetch('/api/v1/lesson/generate', {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<LessonData>(response, '生成故事失败，请检查内容后重试。');
}

export async function generatePlan(
  input: LessonPlanRequest,
  signal?: AbortSignal,
): Promise<LessonPlanResponse> {
  const response = await fetch('/api/v1/lesson/plan', {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<LessonPlanResponse>(response, '生成教案失败，请稍后重试。');
}

export async function generateAiCover(
  input: LessonImageRequest,
  signal?: AbortSignal,
): Promise<LessonImageResponse> {
  const response = await fetch('/api/v1/lesson/image', {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<LessonImageResponse>(response, '生成配图失败，请继续使用当前配图。');
}

export async function fetchTtsAudioUrl(
  text: string,
  slow = false,
  signal?: AbortSignal,
): Promise<string | null> {
  try {
    const response = await fetch('/api/v1/speech/tts', {
      method: 'POST',
      headers: writeHeaders(),
      body: JSON.stringify({ text, slow }),
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.size) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function transcribeWav(
  bytes: Uint8Array,
  durationMs: number,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch('/api/v1/speech/asr', {
    method: 'POST',
    headers: {
      'Content-Type': 'audio/wav',
      'X-Audio-Duration-Ms': String(durationMs),
      'X-TellTale-Request': '1',
    },
    body: bytes as BodyInit,
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  const data = await parseJsonResponse<AsrResponse>(response, '语音转写失败，请改用打字输入。');
  return data.text.trim();
}

export async function fetchImpactSummary(signal?: AbortSignal): Promise<PilotImpactSummary> {
  const response = await fetch('/api/v1/impact/summary', {
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<PilotImpactSummary>(response, '读取公益数据失败。');
}

export async function submitImpactRecord(
  input: PilotRecordInput,
  signal?: AbortSignal,
): Promise<PilotImpactSummary> {
  const response = await fetch('/api/v1/impact/records', {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<PilotImpactSummary>(response, '提交课后记录失败。');
}

export async function submitImpactMeta(
  input: PilotMetaInput,
  signal?: AbortSignal,
): Promise<PilotImpactSummary> {
  const response = await fetch('/api/v1/impact/meta', {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  return parseJsonResponse<PilotImpactSummary>(response, '更新统计信息失败。');
}
