import type { PhotoEntry } from '@telltale/contracts';
export {
  photoBand as band,
  photoThemes as themes,
  photoOwners as owners,
  photoCredit,
  type PhotoEntry,
} from '@telltale/contracts';

export type PhotoSource = {
  url: string;
  credit: string;
  question: string;
  metadata?: PhotoEntry;
};

// Only re-encoded PNG pixels leave this module. Reject optional metadata chunks,
// including text, XMP and EXIF, even if the browser's encoder adds them.
const png = [137, 80, 78, 71, 13, 10, 26, 10];
function isPng(bytes: Uint8Array) {
  return png.every((x, i) => bytes[i] === x);
}
export function pixelChunksOnly(bytes: Uint8Array) {
  if (!isPng(bytes)) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let pixels = false;
  for (let pos = 8; pos + 12 <= bytes.length;) {
    const name = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    if (pos === 8 && name !== 'IHDR') return false;
    pos += 12 + view.getUint32(pos);
    if (name === 'IEND') return pixels && pos === bytes.length;
    if (name === 'IDAT') pixels = true;
    else if (
      !['IHDR', 'PLTE', 'tRNS', 'cHRM', 'gAMA', 'sRGB', 'pHYs', 'cICP', 'iCCP', 'sBIT'].includes(
        name,
      )
    )
      return false;
  }
  return false;
}

export async function localDerivative(file: Blob) {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (
    file.size > 12 * 1024 * 1024 ||
    !(
      (file.type === 'image/png' && isPng(header)) ||
      (file.type === 'image/jpeg' && header[0] === 255 && header[1] === 216 && header[2] === 255)
    )
  ) {
    throw new Error('请选择 12 MB 以内的 JPEG 或 PNG 照片。');
  }
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const c = canvas.getContext('2d');
    if (!c) throw new Error('请换一张照片。');
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error('请换一张照片。'))),
        'image/png',
      ),
    );
    if (!pixelChunksOnly(new Uint8Array(await blob.arrayBuffer())))
      throw new Error('无法确认已去除定位信息，请改用安全素材。');
    return blob;
  } finally {
    img.close();
  }
}
