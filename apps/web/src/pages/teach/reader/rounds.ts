import type { StoryBook } from '@telltale/contracts';

export function splitSentence(sentence: string, words: StoryBook['words']) {
  return sentence
    .split(/([a-zA-Z]+(?:[-'][a-zA-Z]+)*)/)
    .filter(Boolean)
    .map((text) => ({
      text,
      card: words.find((w) => w.en === text.toLowerCase()),
    }));
}

export function rolesFor(size: number, round: number) {
  const roles =
    size === 3 ? ['主讲', '找词', '配对和复述'] : ['主讲', '找词', '配对', '复述', '观察'];
  return Array.from({ length: size }, (_, i) => roles[(i + size - (round % size)) % size]);
}

function shuffled<T>(array: T[]) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function rounds(book: StoryBook) {
  const focus = book.focus.map((en) => book.words.find((w) => w.en === en)!);
  const first = focus[0]!;
  const last = focus[focus.length - 1]!;
  const parts = splitSentence(book.lines[last.line]!.en, book.words);
  const gap = parts.find((p) => p.card === last);
  if (!gap) throw new Error('请老师重新检查重点词。');
  const choices = (answer: string) =>
    shuffled([
      answer,
      ...shuffled(book.words.map((w) => w.en).filter((w) => w !== answer)).slice(0, 2),
    ]);
  return {
    first,
    options: choices(first.en),
    pairs: focus,
    meanings: shuffled(focus.map((w) => w.zh)),
    blank: parts.map((p) => (p === gap ? '____' : p.text)).join(''),
    original: gap.text,
    last,
    endings: choices(last.en),
  };
}
