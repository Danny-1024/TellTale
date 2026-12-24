import type { GradeBand, LessonData, PlanDuration, StoryBook } from '@telltale/contracts';
import { shuffled, splitSentence } from './rounds';
import { buildSampleLesson, sampleById } from '../course/sampleCatalog';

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
// Duration changes how long we discuss an answer, never the number of formal questions.
export const gamePlan: (minutes: PlanDuration, grade: GradeBand) => Round[] = () => [
  { kind: 'listen', count: 1 },
  { kind: 'pair', count: 3 },
  { kind: 'gap', count: 1 },
];

export interface QuizStats {
  firstCorrect: number;
  completed: number;
  hints: number;
  retries: number;
  skipped: number;
  extras: number;
}

export function emptyQuiz(): QuizStats {
  return { firstCorrect: 0, completed: 0, hints: 0, retries: 0, skipped: 0, extras: 0 };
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
  const sample = sampleById(lesson?.sampleId);
  const originals = sample && buildSampleLesson(sample.id).words;
  return book.words.flatMap((w) => {
    const en = w.en.trim(),
      zh = w.zh.trim(),
      key = en.toLowerCase();
    if (!en || !zh || used.has(key)) return [];
    used.add(key);
    const media = lesson?.words.find((x) => x.word.trim().toLowerCase() === key);
    // A teacher can edit a word independently of its old sentence and media.
    const authentic = originals?.find((x) => x.word.toLowerCase() === key && x.meaning === zh);
    const matches = (sentence: string) => splitSentence(sentence, [w]).some((p) => p.card === w);
    const source = book.lines[w.line];
    const line = source && matches(source.en) ? source : book.lines.find((s) => matches(s.en));
    const text = line?.en ?? en;
    const parts = splitSentence(text, [w]);
    const slot = parts.find((p) => p.card === w);
    const blank = parts.map((p) => (p === slot ? '____' : p.text)).join('');
    return [
      {
        en,
        zh,
        blank,
        example: text,
        translation: line?.zh ?? zh,
        inStory: !!line,
        audio: originals ? authentic?.audioUrl : media?.audioUrl,
        image:
          authentic?.illustration === media?.illustration ? authentic?.illustration : undefined,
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
  const target = (index?: number) =>
    byFocus.find((w) => w.en.toLowerCase() === lesson?.words[index ?? -1]?.word.toLowerCase());
  const vocab = target(lesson?.choice.wordIndex) ?? byFocus[0]!;
  const cloze = target(lesson?.cloze.wordIndex);
  const contextual = byFocus.filter((w) => w.inStory);
  const gap =
    cloze?.inStory && cloze.en !== vocab.en
      ? cloze
      : (contextual.find((w) => w.en !== vocab.en) ?? contextual[0]);
  let word =
    round.kind === 'gap'
      ? (gap ?? words[0]!)
      : round.kind === 'listen' && turn === 0
        ? vocab
        : words[0]!;
  // Do not use a word outside the current page as the key to a sentence.
  if (round.kind === 'gap' && !gap) {
    const sentence = book.lines.find((s) => /[a-zA-Z]+/.test(s.en));
    if (!sentence) return null;
    const token = [...sentence.en.matchAll(/[a-zA-Z]+(?:[-'][a-zA-Z]+)*/g)].sort(
      (a, b) => b[0].length - a[0].length,
    )[0]!;
    const answer = token[0];
    word = {
      en: answer,
      zh: sentence.zh,
      example: sentence.en,
      translation: sentence.zh,
      blank:
        sentence.en.slice(0, token.index) +
        '____' +
        sentence.en.slice(token.index! + answer.length),
      audio: undefined,
      image: undefined,
      inStory: true,
    };
  }
  const incorrect = shuffled(
    words.filter((w) => w.en.toLowerCase() !== word.en.toLowerCase() && w.zh !== word.zh),
  );
  const choices = shuffled([
    word,
    ...incorrect.slice(0, grade === '1-2' ? 1 : grade === '3-4' ? 2 : 3),
  ]);
  const priority = (w: Word) => Number(w.en === vocab.en || w.en === gap?.en);
  const pairs = (
    round.kind === 'pair' ? [...words].sort((a, b) => priority(a) - priority(b)) : words
  ).slice(0, round.count);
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
    meanings: shuffledAwayFromAnswer(pairs),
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
