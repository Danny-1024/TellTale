import type { StoryLesson } from '@telltale/contracts';
import { COURSE_MEDIA_PATH } from '@telltale/contracts';
import { decode } from 'fast-png';
import { samples } from '../.generated/artwork';
import { paint } from './paint';
import { encodeBase64 } from './openai-images';
import { requireCondition } from './security';
import type { FamilyFiles } from './family-files';

export const BOOK_TEMPLATE = 'book-1';
export const bookVersion = (lesson: StoryLesson) =>
  [lesson.id, lesson.revision, BOOK_TEMPLATE].join(':');
export const imageVersion = (lesson: StoryLesson, url: string) =>
  [lesson.id, lesson.revision, url.slice(COURSE_MEDIA_PATH.length)].join(':');
export type ArchiveImage = { path: string; bytes: ArrayBuffer; sha256: string };

// 只读取已审核版本绑定的课程媒体或编译期示例。缺少的私有图不可替换成其他课堂或网络图片。
function image(
  files: FamilyFiles,
  childId: string,
  recordId: string,
  lesson: StoryLesson,
  url: string,
) {
  if (lesson.source === 'sample' && Object.hasOwn(samples, url)) return samples[url]!;
  const file = files.info(childId, 'image', recordId, imageVersion(lesson, url));
  requireCondition(
    url.startsWith(COURSE_MEDIA_PATH) && file,
    409,
    'ARTWORK_MEDIA_MISSING',
    '该审核版本缺少插图，无法生成绘本。',
  );
  const bytes = files.read(file);
  const png = decode(bytes, { checkCrc: true });
  requireCondition(
    png.width === 640 && png.height === 640,
    409,
    'ARTWORK_MEDIA_INVALID',
    '插图尺寸异常，无法生成绘本。',
  );
  return 'data:image/png;base64,' + encodeBase64(bytes);
}
function lines(text: string, max: number) {
  // 按英文单词换行，超长单词分段。保留所有字符，排版越界时明确拒绝。
  const rows: string[] = [];
  let row = '';
  for (const token of text.trim().split(/\s+/)) {
    if (row && row.length + 1 + token.length > max) {
      rows.push(row);
      row = '';
    }
    if (row) row += ' ';
    for (const c of token) {
      if (row.length >= max) {
        rows.push(row);
        row = '';
      }
      row += c;
    }
  }
  if (row) rows.push(row);
  return rows;
}
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function label(text: string, y: number, size: number, fill = '#183851') {
  return (
    '<text x="540" text-anchor="middle" y="' +
    y +
    '" fill="' +
    fill +
    '" font-family="Nunito" font-weight="800" font-size="' +
    size +
    '">' +
    escape(text) +
    '</text>'
  );
}
export async function renderBook(
  files: FamilyFiles,
  childId: string,
  recordId: string,
  lesson: StoryLesson,
) {
  const count = lesson.sentences.length;
  requireCondition(
    count >= 3 && count <= 5,
    409,
    'ARTWORK_LAYOUT',
    '当前课程的句子数量不适合绘本模板。',
  );
  const hasPictures = lesson.sentences.some((s) => s.imageUrl);
  const source =
    lesson.source === 'sample'
      ? lesson.classicStoryId
        ? 'Sample story / Art by Milo Winter, 1919'
        : 'Sample story'
      : !hasPictures
        ? 'AI-generated text / Text edition'
        : lesson.illustrationSource === 'local'
          ? 'AI-generated text / Art adapted from Google Noto Emoji'
          : 'AI-generated text and images';
  const body = [label('TellTale English', 94, 36, '#387761')];
  let y = 193;
  for (const row of lines(lesson.titleEn, 15)) {
    body.push(label(row, y, 57));
    y += 74;
  }
  body.push(label(source, y, 26, '#46667d'));
  y += 60;
  for (const [index, sentence] of lesson.sentences.entries()) {
    const url =
      sentence.imageUrl ?? (lesson.source === 'sample' ? lesson.sentences[0]?.imageUrl : null);
    requireCondition(url || !hasPictures, 409, 'ARTWORK_MEDIA_MISSING', '当前版本的句子缺少配图。');
    const text = lines(sentence.en, 24);
    const size = 112 + (url ? 548 : 0) + text.length * 53;
    body.push(
      '<rect x="56" y="' + y + '" width="968" height="' + size + '" rx="40" fill="#ffffff"/>',
    );
    body.push(label(String(index + 1).padStart(2, '0'), y + 54, 30, '#387761'));
    y += 76;
    if (url) {
      const uri = image(files, childId, recordId, lesson, url);
      body.push(
        '<image x="280" y="' +
          y +
          '" width="520" height="520" preserveAspectRatio="xMidYMid meet" xlink:href="' +
          uri +
          '"/>',
      );
      y += 548;
    }
    for (const row of text) {
      body.push(label(row, y + 32, 36));
      y += 53;
    }
    y += 68;
  }
  const height = y + 52;
  requireCondition(height <= 8000, 409, 'ARTWORK_LAYOUT', '绘本内容超过八千像素，请分课学习。');
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="' +
    height +
    '"><rect width="100%" height="100%" fill="#fcf5e6"/>' +
    body.join('') +
    '</svg>';
  const bytes = await paint(svg, 1080, height);
  const png = decode(bytes, { checkCrc: true });
  requireCondition(
    png.width === 1080 && png.height === height,
    500,
    'ARTWORK_DIMENSION',
    '绘本尺寸未通过检查。',
  );
  // 核对每个插图区域确有像素内容，避免 SVG 内嵌资源解码失败时留下整块空白。
  if (hasPictures) {
    let top = 193 + lines(lesson.titleEn, 15).length * 74 + 60;
    for (const line of lesson.sentences) {
      let painted = 0;
      for (let row = top + 76; row < top + 596; row += 10)
        for (let x = 280; x < 800; x += 10) {
          const p = (row * png.width + x) * png.channels;
          if (Math.min(png.data[p]!, png.data[p + 1]!, png.data[p + 2]!) < 235) painted++;
        }
      requireCondition(
        painted > 20,
        409,
        'ARTWORK_MEDIA_INVALID',
        '插图未能正确绘制，请稍后再试。',
      );
      top += 144 + 548 + lines(line.en, 24).length * 53;
    }
  }
  return bytes;
}
