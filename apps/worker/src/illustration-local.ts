import { paint } from './paint';
import { library } from '../.generated/artwork';
import { bytesToHex } from '@noble/hashes/utils.js';

export interface LocalImageTarget {
  id: string;
  kind: 'sentence' | 'word';
  position: number;
  description: string;
}

// 句子和词卡仅触发编译期白名单内的素材选择；未知词语取所在例句的场景。
const themes: Record<string, string> = {
  bunny: 'rabbit',
  bunnies: 'rabbit',
  tortoise: 'turtle',
  hare: 'rabbit',
  kitten: 'cat',
  puppy: 'dog',
  crow: 'black-bird',
  squirrel: 'chipmunk',
  sheep: 'ewe',
  ball: 'soccer-ball',
  football: 'soccer-ball',
  car: 'automobile',
  plane: 'airplane',
  bike: 'bicycle',
  book: 'open-book',
  read: 'open-book',
  apple: 'red-apple',
  orange: 'tangerine',
  rice: 'cooked-rice',
  dinner: 'fork-and-knife',
  milk: 'glass-of-milk',
  cake: 'birthday-cake',
  birthday: 'birthday-cake',
  water: 'droplet',
  sea: 'water-wave',
  beach: 'beach-with-umbrella',
  home: 'house-with-garden',
  mother: 'woman',
  mom: 'woman',
  dad: 'man',
  father: 'man',
  grandpa: 'old-man',
  grandma: 'old-woman',
  friend: 'handshake',
  friends: 'handshake',
  flower: 'sunflower',
  park: 'deciduous-tree',
  tree: 'deciduous-tree',
  forest: 'evergreen-tree',
  grass: 'seedling',
  garden: 'tulip',
  leaf: 'seedling',
  rain: 'cloud-with-rain',
  rains: 'cloud-with-rain',
  rainy: 'cloud-with-rain',
  sky: 'cloud',
  snow: 'snowflake',
  summer: 'sun',
  sunny: 'sun',
  night: 'crescent-moon',
  morning: 'sunrise',
  moon: 'crescent-moon',
  walk: 'person-walking',
  walks: 'person-walking',
  run: 'person-running',
  runs: 'person-running',
  swim: 'person-swimming',
  music: 'musical-note',
  sing: 'musical-note',
  paint: 'artist-palette',
  draw: 'paintbrush',
  time: 'alarm-clock',
  gift: 'wrapped-gift',
  boat: 'sailboat',
  love: 'red-heart',
  happy: 'hugging-face',
  cheese: 'cheese-wedge',
  bag: 'backpack',
  play: 'soccer-ball',
  plays: 'soccer-ball',
  jump: 'running-shoe',
};
export function scene(description: string, position: number, card: boolean) {
  const tokens = description.toLowerCase().match(/[a-z]+/g) ?? [];
  const choices = tokens.map((t) =>
    [t, t.replace(/s$/, '')]
      .map((k) => (Object.hasOwn(themes, k) ? themes[k]! : k))
      .find((k) => Object.hasOwn(library, k)),
  );
  const items = [...new Set(choices.filter((item): item is string => Boolean(item)))];
  const night = /night|moon|dark|evening/.test(description.toLowerCase());
  const color = night ? '#55609a' : position % 2 ? '#c8edfa' : '#fce5c8';
  const place = (name: string, x: number, y: number, size: number, id: number) => {
    const body = library[name]!.replace(/id="/g, 'id="g' + id + '-')
      .replace(/url\(#/g, 'url(#g' + id + '-')
      .replace(/href="#/g, 'href="#g' + id + '-');
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + size / 128 + ')">' + body + '</g>'
    );
  };
  const main = items[0] ?? 'open-book',
    second = items[1] ?? (card ? 'sparkles' : 'deciduous-tree');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">' +
    '<rect width="640" height="640" rx="42" fill="' +
    color +
    '"/>' +
    '<path d="M0 376Q150 295 315 374T640 361V640H0Z" fill="' +
    (night ? '#65838c' : '#9cd4b1') +
    '"/>' +
    '<path d="M0 463Q239 541 640 425V640H0Z" fill="' +
    (night ? '#4b6c79' : '#72b995') +
    '"/>' +
    place(night ? 'crescent-moon' : 'sun', 448, 36, 133, 1) +
    place('cloud', 41, 52, 178, 2) +
    '<ellipse cx="302" cy="525" rx="229" ry="28" fill="#26483b" opacity=".14"/>' +
    (card
      ? place(main, 122, 131, 393, 3)
      : place(second, 326, 201, 236, 4) +
        place(main, 58, 176, 366, 3) +
        (items[2] ? place(items[2], 391, 385, 158, 5) : place('tulip', 414, 405, 112, 5))) +
    '</svg>'
  );
}
export function localSvgDataUrl(description: string, position: number, card: boolean): string {
  const svg = scene(description, position, card);
  const bytes = new TextEncoder().encode(svg);
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 8192)
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  return `data:image/svg+xml;base64,${btoa(chunks.join(''))}`;
}

export async function localImage(target: LocalImageTarget) {
  const bytes = await paint(
    scene(target.description, target.position, target.kind === 'word'),
    640,
    640,
  );
  return {
    id: crypto.randomUUID(),
    target,
    bytes,
    width: 640,
    height: 640,
    model: 'noto-local-v1',
    safetyModel: 'curated-library',
    safetyId: 'noto-1.2.10',
    requestId: null,
    sha256: bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))),
  };
}
