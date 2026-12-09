import { checkNarrative } from './storybook.js';

export const photoThemes = ['家乡', '城市', '节日', '食物', '自然', '日常', '旅行'];
export const photoOwners = ['合成样例', 'Danny 摄影', '本机构授权摄影'];
export type PhotoEntry = {
  owner: string;
  permit: string;
  theme: string;
  gradeBand: string;
  title: string;
  titleZh: string;
  words: string;
  background: string;
  lesson: string;
  question: string;
};

export function photoBand(grade: number) {
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) throw new Error('请先选择年级。');
  return ['1–2 年级', '3–4 年级', '5–6 年级'][Math.floor((grade - 1) / 2)]!;
}
export function photoCredit(data: PhotoEntry, grade: number, permitted: boolean) {
  if (
    !permitted ||
    !photoOwners.includes(data.owner) ||
    !/^[A-Z][A-Z0-9-]{2,23}$/i.test(data.permit) ||
    /\d{7}/.test(data.permit)
  )
    throw new Error('请核对照片权属，填写不含身份信息的授权代号。');
  if (!photoThemes.includes(data.theme) || data.gradeBand !== photoBand(grade))
    throw new Error('请核对主题与本课适龄段。');
  if (
    !/^[A-Za-z][A-Za-z ,'.!?-]{0,63}$/.test(data.title) ||
    !/\p{Script=Han}/u.test(data.titleZh) ||
    data.titleZh.length > 24
  )
    throw new Error('请填写简短的中英文标题。');
  if (!/^[A-Za-z'-]+(?:[、,， ]+[A-Za-z'-]+){0,4}$/.test(data.words))
    throw new Error('请填写 1–5 个英文词，用空格或逗号隔开。');
  for (const value of [data.lesson, data.background, data.question]) {
    if (!value.trim() || value.length > 60)
      throw new Error('请填写配套课、背景和观察问题，各不超过 60 字。');
  }
  checkNarrative(
    [data.title, data.titleZh, data.lesson, data.words, data.background, data.question].join(' '),
  );
  // Never put the original filename, permit or storage key into the printed credit.
  return `${data.owner} · ${data.titleZh} / ${data.title}`;
}

// Group assets contain RGB samples only. File names and EXIF never cross the API.
export const photoSide = 512;
export type PhotoPixels = { width: number; height: number; rgb: string };
export type PhotoCard = { photoId: string; metadata: PhotoEntry; credit: string };
