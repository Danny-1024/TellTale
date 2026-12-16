import { additionalGlyphs, prepareSampleIllustrations } from './sample-illustrations.mjs';
import { icons, info } from '@iconify-json/noto';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// 安装锁定版本后只选取课程所需的无文字插画。故事输入不能决定文件路径、标签或任意网络地址。
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const directory = path.join(project, 'apps/worker/.generated');
const files = path.join(project, 'apps/web/public');
const allow =
  `rabbit cat dog fox lion mouse turtle bird black-bird duck elephant monkey pig tiger fish panda bear frog butterfly penguin horse chicken koala cow snail lady-beetle parrot owl dolphin rooster chipmunk house school backpack soccer-ball basketball bicycle bus train airplane open-book pencil kite umbrella cloud sun rainbow snowflake cloud-with-rain deciduous-tree evergreen-tree palm-tree seedling sunflower tulip rose grapes red-apple banana tangerine carrot strawberry bread cooked-rice egg rice-ball cookie glass-of-milk birthday-cake ice-cream water-wave droplet beach-with-umbrella tent mountain sunrise star crescent-moon sparkles red-heart wrapped-gift balloon artist-palette musical-note drum guitar running-shoe boy girl man woman baby old-man old-woman hugging-face handshake person-running person-walking person-swimming cup-with-straw teapot fork-and-knife alarm-clock rocket sailboat ship snowman cheese-wedge honey-pot bone key crown books paintbrush fishing-pole house-with-garden automobile ewe`.split(
    ' ',
  );
assert.equal(info.license.spdx, 'Apache-2.0');
const library = {};
const names = new Set([...allow, ...additionalGlyphs]);
for (const name of names) {
  const glyph = icons.icons[name];
  assert(glyph, name);
  assert(
    !/script|foreignObject|<image|on[a-z]+=|(?:href|src)="(?!#)|url\((?!#)|https?:\/\//i.test(
      glyph.body,
    ),
    name,
  );
  library[name] = glyph.body;
}
const font = readFileSync(path.join(project, 'apps/web/src/assets/fonts/Nunito-800.ttf')).toString(
  'base64',
);
const samples = {};
for (const name of ['school-day', 'happy-weekend', 'family-dinner', 'after-rain', 'small-pet']
  .map((name) => 'samples/' + name + '/scene.svg')
  .concat(
    prepareSampleIllustrations(files, library),
    [1, 2, 3, 4, 5].map((n) => 'samples/park-morning/images/0' + n + '.svg'),
    ['hare-tortoise', 'lion-mouse', 'crow-pitcher', 'fox-grapes'].map(
      (name) => 'stories/' + name + '.jpg',
    ),
  )) {
  samples['/' + name] =
    'data:image/' +
    (name.endsWith('.svg') ? 'svg+xml' : 'jpeg') +
    ';base64,' +
    readFileSync(path.join(files, name)).toString('base64');
}
mkdirSync(directory, { recursive: true });
writeFileSync(
  path.join(directory, 'artwork.ts'),
  '// 由 prepare-artwork.mjs 从项目字体、示例和 Google Noto 授权素材构建。\nexport const font=' +
    JSON.stringify(font) +
    ';\nexport const library:Record<string,string>=' +
    JSON.stringify(library) +
    ';\nexport const samples:Record<string,string>=' +
    JSON.stringify(samples) +
    ';\n',
);
console.log(
  'Bundled',
  names.size,
  'illustrations and',
  Object.keys(samples).length,
  'sample images',
);
