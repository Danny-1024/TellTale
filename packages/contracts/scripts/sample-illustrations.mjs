import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// 公开示例的首图使用原有插图。其余句图与词卡按教材逐项选材，不把故事正文、题目或答案写入 SVG。
const layouts = {
  'family-dinner': [
    ['cooking teapot', 'man chair', 'old-woman open-book', 'family steaming-bowl'],
    ['cooking', 'cook teapot', 'chair fork-and-knife', 'open-book', 'smiling-face'],
  ],
  'school-day': [
    ['girl open-book', 'cat pencil', 'teacher clapping-hands', 'soccer-ball school'],
    ['school', 'open-book', 'cat', 'teacher', 'soccer-ball'],
  ],
  'small-pet': [
    ['cat glass-of-milk', 'boy fish', 'cat bed sleeping-face', 'boy cat red-heart'],
    ['cat', 'glass-of-milk', 'fish', 'bed', 'hugging-face'],
  ],
  'after-rain': [
    ['girl umbrella', 'running-shoe sweat-droplets', 'sun cloud', 'rainbow girl'],
    ['cloud-with-rain', 'umbrella', 'sweat-droplets running-shoe', 'sun', 'rainbow'],
  ],
  'happy-weekend': [
    [
      'birthday-cake old-woman',
      'boy open-book',
      'old-woman musical-note',
      'artist-palette boy pencil',
    ],
    ['old-woman', 'birthday-cake', 'open-book', 'musical-note', 'artist-palette'],
  ],
  'hare-tortoise': [
    [
      'turtle rabbit triangular-flag',
      'rabbit deciduous-tree sleeping-face',
      'turtle rabbit sleeping-face',
      'turtle chequered-flag',
    ],
    ['rabbit', 'turtle', 'running-shoe triangular-flag', 'sleeping-face', 'chequered-flag'],
  ],
  'lion-mouse': [
    ['lion mouse waving-hand', 'lion spider-web knot', 'mouse knot', 'lion mouse sparkles'],
    ['mouse', 'lion', 'spider-web', 'knot', 'lion sparkles'],
  ],
  'crow-pitcher': [
    [
      'amphora droplet',
      'black-bird amphora rock',
      'amphora rock sweat-droplets',
      'black-bird amphora droplet',
    ],
    ['black-bird droplet', 'amphora', 'droplet', 'rock', 'cup-with-straw'],
  ],
  'fox-grapes': [
    ['fox grapes', 'fox seedling', 'fox grapes lemon', 'fox deciduous-tree waving-hand'],
    ['grapes', 'potted-plant grapes', 'running-shoe', 'seedling', 'lemon'],
  ],
};
export const additionalGlyphs = new Set(
  Object.values(layouts)
    .flat(2)
    .flatMap((row) => row.split(' ')),
);

function draw(icons, entry, card, index) {
  const [main, other, detail] = entry.split(' ');
  // 单张图可能重复使用带渐变的字形，独立编号避免跨图层引用。
  const add = (name, x, y, size, part) => {
    assert(Object.hasOwn(icons, name), name);
    const prefix = 'p' + part + '-';
    const body = icons[name]
      .replaceAll('id="', 'id="' + prefix)
      .replaceAll('url(#', 'url(#' + prefix)
      .replaceAll('href="#', 'href="#' + prefix);
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + size / 128 + ')">' + body + '</g>'
    );
  };
  const palette = ['#FDEBD5', '#E3F3FF', '#E6F5E2', '#FBE6EF', '#EDE8FF'];
  const sky = palette[index % palette.length];
  const art = card
    ? '<circle cx="320" cy="320" r="252" fill="#fff" opacity=".76"/>' +
      add(main, 116, 116, 408, 1) +
      (other ? add(other, 392, 363, 145, 2) : '')
    : '<path d="M0 375Q148 290 325 366T640 351V640H0Z" fill="#a7dec5"/><path d="M0 479Q173 510 344 435T640 427V640H0Z" fill="#77c0aa"/><ellipse cx="310" cy="512" rx="253" ry="27" fill="#253849" opacity=".15"/>' +
      add(other, 326, 175, 267, 2) +
      add(main, 37, 163, 365, 1) +
      (detail ? add(detail, 365, 49, 139, 3) : add('cloud', 56, 27, 159, 3));
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" rx="44" fill="' +
    sky +
    '"/>' +
    art +
    '</svg>'
  );
}

export function prepareSampleIllustrations(files, library) {
  const paths = [];
  mkdirSync(join(files, 'samples/illustrations'), { recursive: true });
  for (const [storyId, [lines, words]] of Object.entries(layouts)) {
    assert(lines.length === 4 && words.length === 5);
    for (const rows of [lines, words]) {
      const card = rows === words;
      rows.forEach((entry, index) => {
        const name =
          'samples/illustrations/' +
          storyId +
          (card ? '-word-' : '-line-') +
          (index + (card ? 1 : 2)) +
          '.svg';
        writeFileSync(join(files, name), draw(library, entry, card, index));
        if (!card) paths.push(name);
      });
    }
  }
  return paths;
}
