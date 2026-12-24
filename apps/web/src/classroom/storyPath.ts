import {
  checkNarrative,
  GRADE_BAND_DIFFICULTY,
  type LessonData,
  type LessonSentence,
} from '@telltale/contracts';
import { adventure, anchors, line, readingFocus } from './storyScenes';
import { guideFor } from './readingGuide';
export { readingFocus };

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

/**
 * Older cached stories have 3–5 lines. Insert short, grounded prompts as
 * dialogue before the original ending without inventing events or characters.
 * Current full-length generated stories pass through without additions.
 */
function shortStoryQuestions(lesson: LessonData): LessonSentence[] {
  const [first, last] = anchors(lesson);
  const middle = readingFocus(lesson, Math.floor(lesson.sentences.length / 2)) ?? last;
  return [
    line('Can you find “' + first.word + '”?', '你能找到“' + first.meaning + '”吗？'),
    line(
      'What happens before “' + last.word + '”?',
      '在“' + last.meaning + '”出现之前，发生了什么？',
    ),
    line(
      'How would you act out “' + middle.word + '”?',
      '换成你，会怎样演出“' + middle.meaning + '”？',
    ),
    line(
      'What does “' + first.word + '” make you think of?',
      '“' + first.meaning + '”让你想到了什么？',
    ),
    line(
      'Why might “' + middle.word + '” matter here?',
      '为什么“' + middle.meaning + '”在这里可能很重要？',
    ),
    line(
      'Will “' + last.word + '” be in the last picture?',
      '最后一幅画里会有“' + last.meaning + '”吗？',
    ),
  ];
}

/** Keep all exercise and word links attached to the original illustrated lines. */
export function enrichLesson(lesson: LessonData): LessonData {
  if (pathOf(lesson)) return lesson;
  const guide = guideFor(lesson);
  const difficulty = GRADE_BAND_DIFFICULTY[lesson.gradeBand];
  const low = difficulty === 'L',
    high = difficulty === 'H';
  const ball = lesson.source === 'sample' && lesson.sampleId === 'red-ball';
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
      if (high && i === 2) insert(line('I see something red!', '我看到了红色的东西！'), 1);
      if (high && i === 4)
        insert(
          line(
            'A hat is red too, so we need another clue.',
            '帽子也是红的，我们还需要另一条线索。',
          ),
          3,
        );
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
  } else if (guide && lines.length === 5) {
    lines.forEach((row, i) => {
      index[i] = sentences.length;
      sentences.push(row);
      if (i === 2) pivot = index[i]!;
      // The first and third gaps are reserved for the oldest group.
      if (i < 4 && (high || (!low && i % 2 === 1))) insert(guide.bridges[i]!, i);
    });
  } else {
    const needed = Math.max(0, (low ? 5 : high ? 9 : 7) - lines.length);
    const prompts = needed ? shortStoryQuestions(lesson).slice(0, needed) : [];
    const gaps = Math.max(1, lines.length - 1);
    lines.forEach((row, i) => {
      index[i] = sentences.length;
      sentences.push(row);
      if (i === Math.floor(lines.length / 2)) pivot = index[i]!;
      if (i === lines.length - 1) return;
      const start = Math.floor((i * prompts.length) / gaps);
      const end = Math.floor(((i + 1) * prompts.length) / gaps);
      for (const cue of prompts.slice(start, end)) insert(cue, i);
    });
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
  if (lesson.source === 'sample' && lesson.sampleId === 'red-ball') {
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
  }
  // Votes change the discussion and reader's theatre, never a fable's text.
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
  const low = lesson.gradeBand === '1-2',
    high = lesson.gradeBand === '5-6';
  const pivot = path?.pivot ?? Math.floor(length / 2);
  const guide = guideFor(lesson);
  const ball = lesson.source === 'sample' && lesson.sampleId === 'red-ball';
  const focus = readingFocus(lesson, page);
  const excerpt = focus?.word ?? lesson.sentences[page]!.en;
  const picked = adventure(lesson).clues[path?.route ?? 0];
  if (page === 0) {
    if (ball) return '用手比出一个球。猜猜它会往哪边滚？';
    return (
      guide?.cues[0] ??
      '读一读 “' + excerpt + '”。用一个动作演出《' + lesson.title + '》的开头，请伙伴来猜。'
    );
  }
  if (page === pivot) {
    if (ball) return '先别看答案！用手把 behind 摆给同伴看。';
    const cue = guide?.cues[1] ?? '这一页的 “' + excerpt + '” 和开头有什么联系？请接着猜下一幕。';
    return low ? cue : cue + ' 再看看“' + picked.en + '”，故事里有证据吗？';
  }
  if (high && page === pivot + 1) {
    return ball
      ? '只知道它是红色就足够了吗？用 because 说说理由。'
      : '如果把 “' + excerpt + '” 这一幕删掉，后面的故事还说得通吗？请用 because 解释。';
  }
  if (ball && page === length - 3) return '球到底在哪里？用 It’s … 猜位置，再翻页验证。';
  if (!low && page === length - 1) {
    return (
      guide?.cues[2] ??
      '试着用 “' + anchors(lesson)[0].word + '” 和 “' + excerpt + '” 把开头和结局连起来。'
    );
  }
  return '';
}
