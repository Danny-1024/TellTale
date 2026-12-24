import {
  checkNarrative,
  GRADE_BAND_DIFFICULTY,
  type LessonData,
  type LessonSentence,
} from '@telltale/contracts';
import { adventure, line } from './storyScenes';

export const friends = [
  { en: 'Mia', zh: '米娅' },
  { en: 'Pip', zh: '皮皮' },
  { en: 'Jo', zh: '乔' },
] as const;

interface Path {
  pivot: number;
  route: 0 | 1;
  friend: number;
  count: number;
  bonus?: LessonSentence;
}
type Book = LessonData & { storyPath?: Path };
export function pathOf(lesson: LessonData) {
  return (lesson as Book).storyPath;
}
function update(lesson: LessonData, sentences: LessonSentence[], path: Path): Book {
  return { ...lesson, sentences, storyPath: path };
}

function rewrite(original: LessonSentence, text: LessonSentence): LessonSentence {
  return {
    ...original,
    ...text,
    audioUrl: original.en === text.en ? original.audioUrl : undefined,
  };
}

function spottedBy(who: (typeof friends)[number], cue: LessonSentence) {
  return line(who.en + ': ' + cue.en, who.zh + '：' + cue.zh);
}

/** Keep all exercise and word links attached to the original illustrated lines. */
export function enrichLesson(lesson: LessonData): LessonData {
  if (pathOf(lesson)) return lesson;
  const spec = adventure(lesson);
  const difficulty = GRADE_BAND_DIFFICULTY[lesson.gradeBand];
  const low = difficulty === 'L',
    high = difficulty === 'H';
  const ball = lesson.sampleId === 'red-ball';
  const sentences: LessonSentence[] = [];
  const index: number[] = [];
  let pivot = 0;
  const lines = lesson.sentences;
  const insert = (text: LessonSentence, reference: number) => {
    sentences.push({ ...text, illustration: lines[reference]?.illustration });
  };
  if (ball) {
    lines.forEach((s, i) => {
      if (low && (i === 1 || i === 5)) {
        index[i] = sentences.length - 1;
        return;
      }
      if (high && i === 2) insert(spec.response, 1);
      if (high && i === 4) insert(spec.reflection, 3);
      if (i === 2) pivot = sentences.length;
      index[i] = sentences.length;
      if (low && (i === 0 || i === 4)) {
        const next = lines[i + 1]!;
        const joined =
          i === 0
            ? line('Mia’s red ball rolls away!', '米娅的红球滚走了！')
            : line('Something round! Is it my ball?', '圆圆的！会是我的球吗？');
        sentences.push(rewrite(i === 0 ? next : s, joined));
      } else sentences.push(s);
    });
  } else {
    const count = Math.max(
      0,
      Math.min((low ? 6 : high ? 12 : 8) - lines.length, low ? 1 : high ? 5 : 3),
    );
    const additions = [
      spottedBy(friends[0], spec.clues[0]),
      spec.response,
      spec.reflection,
      line('We listen carefully for a second clue.', '我们仔细听，寻找第二条线索。'),
      line('Which part would you change if you could go back?', '如果能重来，你想改变哪一段？'),
    ];
    lines.forEach((s, i) => {
      index[i] = sentences.length;
      sentences.push(s);
      if (i === spec.pivot - 1) {
        pivot = sentences.length;
        if (count > 0) insert(additions[0]!, i);
        if (count > 1) insert(additions[1]!, i);
        if (count > 3) insert(additions[3]!, i);
      }
    });
    if (count > 2) insert(additions[2]!, lines.length - 1);
    if (count > 4) insert(additions[4]!, lines.length - 1);
  }
  const remap = (i: number) => index[i] ?? i;
  const words = lesson.words.map((w) => ({ ...w, sentenceIndex: remap(w.sentenceIndex) }));
  // A three-line story still has five original word cards. New scenes never replace them.
  return update(
    {
      ...lesson,
      difficulty,
      words,
      cloze: { ...lesson.cloze, sentenceIndex: remap(lesson.cloze.sentenceIndex) },
    },
    sentences,
    { pivot, friend: 0, route: 0, count: sentences.length },
  );
}

export function choosePath(input: LessonData, route: 0 | 1, friend: number): LessonData {
  const lesson = enrichLesson(input);
  const path = pathOf(lesson)!;
  if (route === path.route && friend === path.friend) return lesson;
  const name = friends[friend] ?? friends[0];
  const previous = friends[path.friend] ?? friends[0];
  const sentences = lesson.sentences.slice();
  const before = sentences[path.pivot]!;
  const candidate = adventure(lesson).clues[route];
  if (lesson.sampleId === 'red-ball') {
    const first = sentences[0]!;
    sentences[0] = rewrite(
      first,
      line(first.en.replace(previous.en, name.en), first.zh.replace(previous.zh, name.zh)),
    );
    if (path.route !== route) {
      sentences[path.pivot] = rewrite(before, candidate);
      const hat = sentences[path.pivot + 1]!;
      sentences[path.pivot + 1] = rewrite(
        hat,
        route === 0
          ? {
              ...line('No, it is a red hat.', '不，那是一顶红帽子。'),
              illustration: '/playground/hat.svg',
            }
          : {
              ...line('A red hat is behind the bench!', '长椅后面是一顶红帽子！'),
              illustration: '/playground/hat-bench.svg',
            },
      );
    }
  } else {
    // The children choose the storyteller who spots the clue.
    sentences[path.pivot] = rewrite(before, spottedBy(name, candidate));
  }
  // Both paths use the same target words on the same pages.
  return update(lesson, sentences, { ...path, route, friend });
}

/** A closing page belongs to the group, while the original story remains readable. */
export function groupEnding(input: LessonData, ending?: LessonSentence): LessonData {
  const lesson = enrichLesson(input);
  const path = pathOf(lesson)!;
  const pages = lesson.sentences.slice(0, path.count);
  const clean = { pivot: path.pivot, friend: path.friend, route: path.route, count: path.count };
  if (!ending) return update(lesson, pages, clean);
  pages.push({ ...ending, zh: '我们续写：' + ending.zh });
  return update(lesson, pages, { ...clean, bonus: ending });
}

export function writtenEnding(en: string, zh: string, lesson: LessonData): LessonSentence {
  const english = en.trim().replace(/[’‘]/g, "'");
  const chinese = zh.trim();
  const limit = lesson.gradeBand === '1-2' ? 8 : lesson.gradeBand === '3-4' ? 12 : 16;
  if (!/^[A-Za-z][A-Za-z,' -]*[!?.]?$/.test(english) || english.split(/\s+/).length > limit)
    throw Error('请写一句英文，不超过 ' + limit + ' 个词。');
  if (!/\p{Script=Han}/u.test(chinese) || chinese.length > 50)
    throw Error('请写一句对应的中文，不超过 50 字。');
  checkNarrative(english + ' ' + chinese);
  return line(english, chinese);
}

export function readingPrompt(lesson: LessonData, page: number): string {
  const path = pathOf(lesson);
  const length = path?.count ?? lesson.sentences.length;
  if (page < 0 || page >= length) return '';
  const ball = lesson.sampleId === 'red-ball';
  const low = lesson.gradeBand === '1-2',
    high = lesson.gradeBand === '5-6';
  const pivot = path?.pivot ?? 1;
  if (page === 0)
    return ball
      ? '用手比出一个球。猜猜它会往哪边滚？'
      : '先不翻页。用动作表演这一幕，让伙伴猜出一个词。';
  if (!low && page === pivot)
    return ball
      ? '先别看答案！用手把 behind 摆给同伴看。'
      : '请伙伴找出这条新线索。它会让故事发生什么变化？';
  if (high && page === pivot + 1)
    return ball
      ? '只知道它是红色就足够了吗？用 because 说说理由。'
      : '换一个角色说这句话。语气改变后，意思有什么变化？';
  if (page === (length < 5 ? length - 2 : length - 3))
    return ball
      ? '球到底在哪里？用 It’s … 猜位置，再翻页验证。'
      : '先停下来，让下一位伙伴猜一猜接下来会发生什么。';
  if (!low && page === length - 1)
    return high
      ? '如果能回到第一幕，你会改变什么？请用 because 解释。'
      : '合上书，用一句英文把结局讲给伙伴听。';
  return '';
}
