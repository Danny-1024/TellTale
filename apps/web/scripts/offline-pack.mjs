import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../dist/offline/', import.meta.url);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const files = [];
for (const name of [
  'index.html',
  'kit.css',
  'kit.js',
  'worker.js',
  'app.webmanifest',
  'mark.svg',
  'lessons.json',
  ...Array.from({ length: 8 }, (_, i) => 'W0' + (i + 1) + '.svg'),
  ...Array.from({ length: 8 }, (_, i) =>
    ['L', 'M', 'H'].flatMap((g, k) =>
      Array.from({ length: k + 3 }, (_, j) => 'W0' + (i + 1) + '-' + g + '-' + (j + 1) + '.mp3'),
    ),
  ).flat(),
]) {
  const bytes = await readFile(new URL(name, root));
  if (!bytes.length) throw Error(name);
  files.push({
    url: '/offline/' + (name === 'index.html' ? '' : name),
    size: bytes.length,
    sha256: digest(bytes),
  });
}
const version = digest(JSON.stringify(files)).slice(0, 12);
await writeFile(new URL('pack.json', root), JSON.stringify({ version, files }));
console.log(
  'Offline lessons',
  version,
  files.length,
  files.reduce((n, f) => n + f.size, 0),
  'bytes',
);
