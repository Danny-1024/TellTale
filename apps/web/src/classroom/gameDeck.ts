import type { GradeBand, LessonData, PlanDuration, StoryBook } from '@telltale/contracts';
import { shuffled, splitSentence } from './rounds';

export const titles = {
  hunt: '图片寻宝',
  listen: '听音选图',
  pair: '单词配对',
  memory: '记忆翻牌',
  gap: '消失的单词',
  spell: '单词拼拼乐',
  order: '故事排序',
  clue: '故事小侦探',
  truth: '真假挑战',
  command: '听指令做动作',
  mime: '你演我猜',
  relay: '故事接龙',
} as const;
export type Game = keyof typeof titles;
export const games = Object.keys(titles) as Game[];
export interface Round {
  kind: Game;
  count: number;
}
const sequences: Record<GradeBand, Game[]> = {
  '1-2': ['hunt', 'command', 'pair', 'memory', 'mime'],
  '3-4': ['listen', 'order', 'gap', 'mime', 'relay'],
  '5-6': ['clue', 'spell', 'truth', 'order', 'relay'],
};
export function gamePlan(minutes: PlanDuration, grade: GradeBand): Round[] {
  const counts = { 20: [2, 2, 2], 25: [2, 3, 2, 2], 30: [3, 3, 2, 2, 2] }[minutes];
  return counts.map((count, i) => ({ kind: sequences[grade][i]!, count }));
}

const actions = [
  ['Clap twice, then say', '拍两次手，再说'],
  ['Point up and say', '往上指，说'],
  ['Draw a circle and say', '用手指画个圆，说'],
  ['Touch your nose and say', '摸摸鼻子，说'],
  ['Wave and whisper', '挥挥手，轻声说'],
] as const;

export function gameWords(book: StoryBook, lesson?: LessonData) {
  const used = new Set<string>();
  return book.words.flatMap((w) => {
    const en = w.en.trim(),
      zh = w.zh.trim(),
      key = en.toLowerCase();
    if (!en || !zh || used.has(key)) return [];
    used.add(key);
    const media = lesson?.words.find((x) => x.word.toLowerCase() === key);
    const matches = (s: string) => splitSentence(s, book.words).some((part) => part.card === w);
    const source = book.lines[w.line];
    const line = source && matches(source.en) ? source : book.lines.find((s) => matches(s.en));
    const text = line?.en ?? en;
    const parts = splitSentence(text, book.words);
    const blank = parts.some((p) => p.card === w)
      ? parts.map((p) => (p.card === w ? '____' : p.text)).join('')
      : '____';
    return [
      {
        en,
        zh,
        blank,
        example: text,
        translation: line?.zh ?? zh,
        audio: media?.audioUrl,
        image: media?.illustration,
      },
    ];
  });
}
export type Word = ReturnType<typeof gameWords>[number];

function cycle<T>(list: T[], start: number) {
  const i = start % list.length;
  return [...list.slice(i), ...list.slice(0, i)];
}

function shuffledAwayFromAnswer<T>(cards: T[]) {
  const copy = shuffled(cards);
  return copy.every((c, i) => c === cards[i]) ? cycle(copy, 1) : copy;
}

export function makeGame(
  book: StoryBook,
  lesson: LessonData | undefined,
  round: Round,
  grade: GradeBand,
  turn: number,
) {
  const all = gameWords(book, lesson);
  if (!all.length || !book.lines.length) return null;
  const byFocus = [...all].sort(
    (a, b) => Number(book.focus.includes(b.en)) - Number(book.focus.includes(a.en)),
  );
  const rotated = cycle(byFocus, turn);
  // Repeated meanings would make matching and guessing ambiguous.
  const words = rotated.filter((w, i) => rotated.findIndex((c) => c.zh === w.zh) === i);
  const word = words[0]!;
  const incorrect = shuffled(words.slice(1));
  const choices = shuffled([
    word,
    ...incorrect.slice(0, grade === '1-2' ? 1 : grade === '3-4' ? 2 : 3),
  ]);
  const pairs = words.slice(0, round.count);
  const deck = shuffled(
    pairs.flatMap((card, i) => [
      { pair: i, lang: 'en', text: card.en },
      { pair: i, lang: 'zh', text: card.zh },
    ]),
  );
  const sentence = book.lines[turn % book.lines.length]!;
  const original = sentence.en.trim();
  const altered = incorrect.length > 0 && turn % 2 === 1;
  const action = actions[turn % actions.length]!;
  const start = turn % Math.max(1, book.lines.length - round.count + 1);
  const frames = book.lines.slice(start, start + round.count).map((line, i) => ({
    ...line,
    position: i,
    image: lesson?.sentences[start + i]?.illustration,
  }));
  const letters = [...word.en.toLowerCase()];
  const tokens = original.split(/\s+/);
  return {
    word,
    choices,
    pairs,
    deck,
    meanings: shuffled(pairs),
    frames: shuffledAwayFromAnswer(frames),
    letters: shuffledAwayFromAnswer(letters),
    tokens,
    original,
    translation: sentence.zh,
    assertion: altered ? incorrect[0]!.zh : word.zh,
    truth: !altered,
    command: action[0] + ' “' + word.en + '”.',
    action: action[1] + '“' + word.en + '”。',
  };
}

export type Puzzle = NonNullable<ReturnType<typeof makeGame>>;

export function helpFor(kind: Game, p: Puzzle) {
  const w = p.word;
  switch (kind) {
    case 'order':
      return '第一幕是「' + p.frames.find((f) => f.position === 0)!.zh + '」';
    case 'spell':
      return '每个字母都要用到。试着按这个顺序拼 ' + w.en;
    case 'memory':
      return '一起记住每张卡片的位置。词卡有 ' + p.pairs.map((c) => c.en + ' · ' + c.zh).join('，');
    case 'pair':
      return p.pairs.map((c) => c.en + ' · ' + c.zh).join('，');
    case 'command':
      return p.action;
    case 'relay':
      return p.translation;
    case 'mime':
      return '想想哪一个词和伙伴的动作最像。' + w.translation;
    case 'listen':
    case 'hunt':
      return w.en + ' · ' + w.zh;
    case 'truth':
      return w.example + ' ' + w.translation;
    case 'gap':
    case 'clue':
      return w.zh + '，开头的字母是 ' + w.en[0];
  }
}
