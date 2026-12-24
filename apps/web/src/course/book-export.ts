import type { StoryBook } from '@telltale/contracts';
import { a4Pdf } from './pdf';

const width = 1440;
const height = 2037;
const margin = 86;
const inner = width - margin * 2;
const top = 172;
const bottom = height - 144;
const forest = '#164f43';
const ink = '#183e36';
const brown = '#96481e';
const body = '"PingFang SC", "Microsoft YaHei", sans-serif';
const heading = 'Georgia, "Songti SC", serif';

export type ArtworkBook = {
  book: StoryBook;
  artwork: string;
  pages?: string[] | undefined;
  credit: string;
  takeaway?: string | undefined;
};

export function localImage(src: string, origin: string) {
  if (/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(src)) return src;
  const url = new URL(src, origin);
  if (
    !src ||
    url.origin !== origin ||
    url.username ||
    url.password ||
    !['blob:', 'http:', 'https:'].includes(url.protocol)
  ) {
    throw new Error('请使用本课已确认的图片。');
  }
  return url.href;
}

async function load(src: string) {
  const picture = new Image();
  picture.referrerPolicy = 'no-referrer';
  picture.src = localImage(src, location.origin);
  await picture.decode();
  if (!picture.naturalWidth || !picture.naturalHeight) throw new Error('插图无法读取。');
  return picture;
}

export function wrap(text: string, max: number, measure: (s: string) => number) {
  const lines: string[] = [];
  let row = '';
  const parts = text.trim().match(/(?:[A-Za-z0-9'’-]+|\S)[，。！？、；：,.!?”’）》]*|\s+/gu);
  for (const part of parts ?? []) {
    if (row && measure(row + part) > max) {
      lines.push(row.trimEnd());
      row = '';
    }
    if (!row && !part.trim()) continue;
    for (const char of part) {
      if (row && measure(row + char) > max) {
        lines.push(row);
        row = '';
      }
      row += char;
    }
  }
  if (row) lines.push(row.trimEnd());
  return lines;
}

type Block = { height: number; draw: (y: number) => void };
export function paginate<T extends { height: number }>(blocks: T[], limit: number) {
  const pages: T[][] = [];
  let remaining = 0;
  for (const block of blocks) {
    if (block.height > limit) throw new Error('单段文字过长，请缩短后重试。');
    if (block.height > remaining) {
      pages.push([]);
      remaining = limit;
    }
    pages[pages.length - 1]!.push(block);
    remaining -= block.height;
  }
  return pages;
}

function encode(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('请重试下载。'))), type, 0.94);
  });
}

export async function renderBook(input: ArtworkBook, alias: string, format: 'pdf' | 'png') {
  const { book, artwork, credit, pages } = input;
  const [logo, cover, illustrations] = await Promise.all([
    load('/telli.svg'),
    load(artwork),
    Promise.all(book.lines.map((_, i) => (pages?.[i] ? load(pages[i]!) : undefined))),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('当前设备无法生成图片。');
  const c = ctx;

  function shape(x: number, y: number, w: number, h: number, color: string, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function image(img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const sw = img.naturalWidth * scale;
    const sh = img.naturalHeight * scale;
    c.drawImage(img, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh);
  }
  function text(
    value: string,
    x: number,
    max: number,
    size: number,
    color = ink,
    heavy = false,
    face = body,
  ): Block {
    const font = `${heavy ? 700 : 400} ${size}px ${face}`;
    const leading = Math.ceil(size * 1.36);
    c.font = font;
    const rows = wrap(value, max, (s) => c.measureText(s).width);
    return {
      height: rows.length * leading,
      draw(y) {
        c.font = font;
        c.fillStyle = color;
        c.textBaseline = 'middle';
        rows.forEach((row, i) => c.fillText(row, x, y + (i + 0.5) * leading));
      },
    };
  }
  const makeTitle = (size: number) =>
    text(book.title, margin + 46, 700, size, forest, true, heading);
  const largeTitle = makeTitle(60);
  const title = largeTitle.height > 600 ? makeTitle(44) : largeTitle;
  const zh = text(book.titleZh, margin + 46, 700, 40, ink, true);
  const name = text(
    alias ? '小作者  ·  ' + alias : '我们的双语绘本',
    margin + 46,
    700,
    28,
    brown,
    true,
  );
  const coverHeight = Math.max(410, title.height + zh.height + name.height + 116);
  const blocks: Block[] = [
    {
      height: coverHeight + 28,
      draw(y) {
        shape(margin, y, inner, coverHeight, '#f9efd8', 38);
        const y0 = y + (coverHeight - title.height - zh.height - name.height - 36) / 2;
        title.draw(y0);
        zh.draw(y0 + title.height + 8);
        name.draw(y0 + title.height + zh.height + 36);
        image(cover, margin + 764, y + 24, inner - 794, coverHeight - 48);
      },
    },
  ];
  book.lines.forEach((pair, i) => {
    const art = illustrations[i];
    const avail = inner - 106 - (art ? 242 : 0);
    const en = text(pair.en, margin + 106, avail, 43, ink, true, heading);
    const cn = text(pair.zh, margin + 106, avail, 34, forest);
    const h = Math.max(en.height + cn.height + 60, art ? 196 : 166);
    blocks.push({
      height: h,
      draw(y) {
        const y0 = y + (h - en.height - cn.height - 10) / 2;
        shape(margin, y0, 70, 60, '#e1efe6', 22);
        text(String(i + 1).padStart(2, '0'), margin + 17, 55, 30, forest, true).draw(y0 + 9);
        en.draw(y0);
        cn.draw(y0 + en.height + 10);
        if (art) image(art, width - margin - 218, y + 18, 218, h - 36);
        shape(margin, y + h - 2, inner, 2, '#dce8de');
      },
    });
  });
  const col = inner / Math.max(1, book.words.length);
  c.font = '700 35px ' + heading;
  const wide = book.words.some(
    (word) => c.measureText(word.en).width > col - 44 || word.zh.length > 12,
  );
  const words = book.words.map((word, i) => {
    const x = margin + (wide ? 0 : col * i) + 22;
    return {
      en: text(word.en, x, wide ? 670 : col - 44, 35, forest, true, heading),
      zh: text(word.zh, wide ? x + 696 : x, wide ? inner - 740 : col - 44, 29, ink),
    };
  });
  const rowHeights = words.map((w) => Math.max(w.en.height, w.zh.height) + 34);
  const wordH = wide
    ? rowHeights.reduce((a, b) => a + b, 0)
    : Math.max(...words.map((w) => w.en.height + w.zh.height)) + 62;
  const source = text(credit ? '画面来源  ·  ' + credit : '', margin, inner, 25, forest);
  blocks.push({
    height: wordH + 146 + source.height,
    draw(y) {
      text('本课词卡   /   OUR WORDS', margin, inner, 28, brown, true).draw(y + 34);
      let row = y + 88;
      words.forEach(({ en, zh }, i) => {
        const bg = i % 2 ? '#f9efd8' : '#e1efe6';
        if (wide) {
          const h = rowHeights[i]!;
          shape(margin, row, inner, h - 8, bg, 22);
          en.draw(row + (h - 8 - en.height) / 2);
          zh.draw(row + (h - 8 - zh.height) / 2);
          row += h;
        } else {
          shape(margin + i * col, row, col - 9, wordH, bg, 22);
          en.draw(row + 26);
          zh.draw(row + 36 + en.height);
        }
      });
      source.draw(y + wordH + 118);
    },
  });

  if (input.takeaway) {
    const takeaway = text(input.takeaway, margin + 36, inner - 72, 39, forest, true, heading);
    blocks.push({
      height: takeaway.height + 118,
      draw(y) {
        shape(margin, y, inner, takeaway.height + 118, '#e1efe6', 28);
        text('带走一句话  /  TAKE IT HOME', margin + 36, inner - 72, 25, brown, true).draw(y + 21);
        takeaway.draw(y + 70);
      },
    });
  }
  // Keep the takeaway with the word cards whenever they fit on one sheet.
  if (input.takeaway) {
    const summary = blocks[blocks.length - 2]!;
    const favorite = blocks[blocks.length - 1]!;
    const combined = summary.height + favorite.height + 24;
    if (combined <= bottom - top)
      blocks.splice(-2, 2, {
        height: combined,
        draw(y) {
          summary.draw(y);
          favorite.draw(y + summary.height + 24);
        },
      });
  }
  const sheets = paginate(blocks, bottom - top);
  if (format === 'png') canvas.height = height * sheets.length;
  const images: Blob[] = [];
  for (const [index, sheet] of sheets.entries()) {
    c.save();
    if (format === 'png') c.translate(0, index * height);
    shape(0, 0, width, height, '#fffdf7');
    image(logo, margin, 48, 94, 94);
    text('TellTale English', margin + 104, 650, 42, forest, true, heading).draw(65);
    text('S T O R Y    B O O K', width - margin - 280, 280, 25, brown, true).draw(80);
    const gap = Math.min(
      100,
      (bottom - top - sheet.reduce((total, b) => total + b.height, 0)) /
        Math.max(1, sheet.length - 1),
    );
    let y = top;
    for (const block of sheet) {
      block.draw(y);
      y += block.height + gap;
    }
    shape(margin, bottom + 18, inner, 3, forest);
    text('TellTale  ·  我们的故事课', margin, 800, 26, forest, true).draw(bottom + 44);
    text(`${index + 1}  /  ${sheets.length}`, width - margin - 90, 90, 27, forest, true).draw(
      bottom + 44,
    );
    c.restore();
    if (format === 'pdf') images.push(await encode(canvas, 'image/jpeg'));
  }
  return format === 'pdf' ? a4Pdf(images, width, height) : encode(canvas, 'image/png');
}
