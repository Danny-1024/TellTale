import { reactive } from 'vue';
import { demoPages, demoWords } from '../demo';
import type { PhotoEntry, StoryBook } from '@telltale/contracts';
export type Entry = 'life' | 'picture' | 'fiction';
export interface Edition {
  photoId?: string;
  version: number;
  book: StoryBook | null;
  entry: Entry | null;
}
export interface Photo {
  photoId?: string;
  metadata?: PhotoEntry;
  url: string;
  credit: string;
  question: string;
}
export function createLibrary() {
  const records = reactive(
    new Map<
      string,
      { version: number; audio: string[]; pages: string[]; photo?: Photo; cover: string }
    >(),
  );
  function clear(id: string) {
    const assets = records.get(id);
    if (assets)
      for (const url of [assets.cover, assets.photo?.url, ...assets.audio, ...assets.pages])
        if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    records.delete(id);
  }
  function assets(id: string, version: number) {
    if (records.get(id)?.version !== version) {
      clear(id);
      records.set(id, { version, audio: [], pages: [], cover: '' });
    }
    return records.get(id)!;
  }
  return { assets, clear, dispose: () => Array.from(records.keys()).forEach(clear) };
}
export type Library = ReturnType<typeof createLibrary>;
export function parkBook(): StoryBook {
  const lines = demoPages.map(({ en, zh }) => ({ en, zh }));
  return {
    title: 'A Morning in the Park',
    titleZh: '公园的早晨',
    lines,
    words: demoWords.map(({ word: en, meaning: zh }) => {
      const line = lines.findIndex((item) =>
        item.en
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(en),
      );
      return { en, zh, line, example: lines[line]!.en };
    }),
    focus: ['dog', 'ball', 'tail'],
  };
}
export function clips(book: StoryBook, media: ReturnType<Library['assets']>) {
  return book.lines.map(
    ({ en }, i) => media.audio[i] || demoPages.find((page) => page.en === en)?.audioUrl || '',
  );
}
export function illustration(book: StoryBook, media: ReturnType<Library['assets']>) {
  return (
    media.cover ||
    media.photo?.url ||
    (book.title === 'A Morning in the Park' ? demoPages[0]!.imageUrl : '') ||
    (book.title === 'Red Peach Cakes'
      ? '/cake.svg'
      : book.title === 'A Bird in the Tree'
        ? '/branch.svg'
        : '/valley.svg')
  );
}
export function objectUrl(data: string, mime: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}
