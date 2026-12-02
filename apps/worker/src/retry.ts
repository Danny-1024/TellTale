// Retry-After 允许秒数或 HTTP 日期。超过任务剩余时间的值只用于拒绝重试，不传给定时器。
export function retryAfterMs(headers: Headers, now = Date.now()): number {
  const raw = headers.get('retry-after')?.trim();
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Number(raw) * 1000;
  const when = Date.parse(raw);
  return Number.isFinite(when) ? Math.max(0, when - now) : 0;
}

// 取消或关闭课堂时立即结束等待。调用方再次核对权限和剩余期限后才可发起新请求。
export async function waitForRetry(ms: number, deadline: number, signal: AbortSignal) {
  if (signal.aborted || Date.now() + ms >= deadline) return false;
  await new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener('abort', finish, { once: true });
  });
  return !signal.aborted && Date.now() < deadline;
}
