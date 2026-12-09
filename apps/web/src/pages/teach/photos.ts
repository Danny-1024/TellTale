import { onBeforeUnmount, watch, type Ref } from 'vue';
import { photoSide, type PhotoPixels } from '@telltale/contracts';
import type { Workspace } from './workspace';
import type { Edition, Library } from './library';

function canvas(width: number, height: number) {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  const ctx = el.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('图片处理不可用。');
  return ctx;
}
export async function samples(url: string): Promise<PhotoPixels> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const scale = Math.min(1, photoSide / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas(width, height);
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const bytes = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < data.length; i += 4) {
    bytes[j++] = data[i]!;
    bytes[j++] = data[i + 1]!;
    bytes[j++] = data[i + 2]!;
  }
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { width, height, rgb: btoa(raw) };
}
export async function picture({ width, height, rgb }: PhotoPixels) {
  const ctx = canvas(width, height);
  const pixels = ctx.createImageData(width, height);
  const bytes = atob(rgb);
  for (let i = 0, j = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = bytes.charCodeAt(j++);
    pixels.data[i + 1] = bytes.charCodeAt(j++);
    pixels.data[i + 2] = bytes.charCodeAt(j++);
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return new Promise<string>((resolve, reject) =>
    ctx.canvas.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('图片处理不可用。'))),
      'image/png',
    ),
  );
}

// A group image is borrowed only while this edition is on screen. It is never
// re-used from the in-memory lesson cache between the studio and child view.
export function useEditionPhoto(
  desk: Workspace,
  sessionId: string,
  edition: Ref<Edition | undefined>,
  media: Ref<ReturnType<Library['assets']>>,
) {
  let cycle = 0;
  let timer: number | undefined;
  function clear() {
    cycle++;
    window.clearTimeout(timer);
    if (edition.value && media.value.photo?.photoId) {
      URL.revokeObjectURL(media.value.photo.url);
      delete media.value.photo;
    }
  }
  function fail() {
    clear();
    desk.state.notice = '未能确认图库授权，已切换至基础素材。';
  }
  async function verify() {
    const before = edition.value;
    const seen = cycle;
    try {
      const result = await desk.request<Edition>('book', { sessionId });
      if (seen !== cycle) return false;
      if (result.version === before?.version && result.book && result.photoId === before.photoId)
        return true;
      if (result.version === before?.version && result.book && before.photoId && !result.photoId) {
        edition.value = result;
        desk.state.notice = '图库图片已撤回，请核对基础素材后重新导出。';
        return false;
      }
    } catch {
      /* Do not continue to display a borrowed image without fresh authorization. */
    }
    if (seen === cycle && before?.photoId) fail();
    return false;
  }
  async function refresh() {
    clear();
    const seen = cycle;
    const photoId = edition.value?.photoId;
    if (!photoId || document.hidden) return;
    try {
      const result = await desk.request<PhotoPixels & { credit: string }>(
        'book-photo',
        { sessionId, photoId },
        edition.value!.version,
      );
      const url = await picture(result);
      if (seen !== cycle) return URL.revokeObjectURL(url);
      media.value.photo = { photoId, url, credit: result.credit, question: '' };
      const check = async () => {
        if (seen === cycle && (await verify())) timer = window.setTimeout(check, 15000);
      };
      timer = window.setTimeout(check, 15000);
    } catch {
      if (seen === cycle) fail();
    }
  }
  watch(edition, refresh, { flush: 'sync' });
  document.addEventListener('visibilitychange', refresh);
  onBeforeUnmount(() => {
    clear();
    document.removeEventListener('visibilitychange', refresh);
  });
  return verify;
}
