import type { StoryBook } from '@telltale/contracts';

export function splitSentence(sentence: string, words: StoryBook['words']) {
  return sentence
    .split(/([a-zA-Z]+(?:[-'][a-zA-Z]+)*)/)
    .filter(Boolean)
    .map((text) => ({
      text,
      card: words.find((w) => w.en.toLowerCase() === text.toLowerCase()),
    }));
}

export function rolesFor(size: number, round: number) {
  const count = Math.max(1, Math.min(20, Math.trunc(size) || 1));
  const roles =
    count === 3 ? ['主讲', '找词', '配对和复述'] : ['主讲', '找词', '配对', '复述', '观察'];
  const groups = Math.ceil(count / 5);
  return Array.from({ length: count }, (_, i) => {
    const seat = (i + count - (round % count)) % count;
    if (groups === 1) return roles[seat]!;
    // Keep the teams fixed, with a rotating spokesperson in each team.
    const team = i % groups;
    const members = Math.ceil((count - team) / groups);
    const leader = Math.floor(round / groups) % members;
    const role = (Math.floor(i / groups) + members - leader) % members;
    return `第${team + 1}组·${roles[role]}`;
  });
}

export function shuffled<T>(array: T[]) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function rounds(book: StoryBook) {
  const focus = book.focus
    .map((en) => book.words.find((w) => w.en.toLowerCase() === en.toLowerCase()))
    .filter((w): w is StoryBook['words'][number] => Boolean(w));
  const pool = focus.length >= 2 ? focus : book.words.slice(0, 3);
  const first = pool[0]!;
  const last = pool[pool.length - 1]!;
  const sentence = book.lines[last.line]?.en ?? book.lines[0]?.en ?? '';
  const parts = splitSentence(sentence, book.words);
  const gap = parts.find((p) => p.card === last);
  const choices = (answer: string) =>
    shuffled([
      answer,
      ...shuffled(
        book.words.map((w) => w.en).filter((w) => w.toLowerCase() !== answer.toLowerCase()),
      ).slice(0, 2),
    ]);
  return {
    first,
    options: choices(first.en),
    pairs: pool,
    meanings: shuffled(pool.map((w) => w.zh)),
    blank: gap ? parts.map((p) => (p === gap ? '____' : p.text)).join('') : `${sentence} ____`,
    original: gap?.text ?? last.en,
    last,
    endings: choices(last.en),
  };
}
