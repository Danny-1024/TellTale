import type { LessonData, LessonSentence } from '@telltale/contracts';

import { guideFor, line } from './readingGuide';
export { line };
export interface Adventure {
  pivot: number;
  question: string;
  clues: [LessonSentence, LessonSentence];
  endings: [LessonSentence, LessonSentence];
}

// Predictions are discussion choices. The original fable remains intact.
const adventures: Record<string, Adventure> = {
  'red-ball': {
    pivot: 2,
    question: '红球滚走了。我们先去哪里找？',
    clues: [
      line('Is it behind the tree?', '它在树后面吗？'),
      line('Is it behind the bench near the tree?', '它在树旁的长椅后面吗？'),
    ],
    endings: [
      line('Now the ball is behind the tree!', '这回球藏在树后面！'),
      line('A puppy brings the ball back.', '小狗把球叼回来了。'),
    ],
  },
  'hare-tortoise': {
    pivot: 2,
    question: '谁更有机会先到终点？请用动作投一票。',
    clues: [
      line('The hare can run fast.', '野兔跑得快。'),
      line('The tortoise can keep going.', '乌龟可以一直走。'),
    ],
    endings: [
      line('They run together the next day.', '第二天，它们一起跑步。'),
      line('The hare asks for a walking lesson.', '野兔请乌龟教它走路。'),
    ],
  },
  'lion-mouse': {
    pivot: 3,
    question: '遇到一张结实的网，你会先试哪种办法？',
    clues: [line('Pull the net.', '用力拉网。'), line('Bite the rope.', '咬断绳子。')],
    endings: [
      line('The lion gives the mouse a ride.', '狮子驮着老鼠走了一程。'),
      line('Together they remove the broken net.', '它们一起把破网收走了。'),
    ],
  },
  'crow-pitcher': {
    pivot: 2,
    question: '乌鸦够不到水，你建议它先试试哪种办法？',
    clues: [
      line('Reach down into the pitcher.', '把头伸进水罐。'),
      line('Drop a stone into the water.', '往水里放一颗石子。'),
    ],
    endings: [
      line('The crow shares water with a sparrow.', '乌鸦和麻雀分享了水。'),
      line('The crow teaches a friend this trick.', '乌鸦把办法教给了朋友。'),
    ],
  },
  'fox-grapes': {
    pivot: 1,
    question: '狐狸够不到葡萄，下一个动作会是什么？',
    clues: [line('Try another jump.', '换个姿势再跳一次。'), line('Walk away.', '转身走开。')],
    endings: [
      line('A bird drops a grape for him.', '小鸟丢给它一颗葡萄。'),
      line('He returns with a tall friend.', '它带着一个高个子朋友回来了。'),
    ],
  },
  'park-morning': {
    pivot: 3,
    question: '公园里的小狗会先做什么？',
    clues: [line('Run after the ball.', '跑去追球。'), line('Wag its tail.', '摇摇尾巴。')],
    endings: [
      line('Ming rolls it back to the dog.', '小明把球滚回小狗身边。'),
      line('Mom joins the game too.', '妈妈也加入了游戏。'),
    ],
  },
  'family-dinner': {
    pivot: 2,
    question: '快开饭了，下一位家人会做什么？',
    clues: [line('Set the table.', '摆好餐桌。'), line('Tell a story.', '讲个故事。')],
    endings: [
      line('Ana tells her own story next.', '接下来安娜讲了自己的故事。'),
      line('They save some rice for tomorrow.', '他们留了些米饭明天吃。'),
    ],
  },
  'school-day': {
    pivot: 2,
    question: '书里有只小动物，你会怎样告诉大家？',
    clues: [line('Read the book aloud.', '把书读出来。'), line('Draw the cat.', '把小猫画出来。')],
    endings: [
      line('They make a picture book together.', '她们一起做了一本绘本。'),
      line('Lily acts like the little cat.', '莉莉模仿起了小猫。'),
    ],
  },
  'small-pet': {
    pivot: 2,
    question: '轮到你照顾宠物了，先来猜哪只动物会动起来。',
    clues: [
      line('The cat drinks milk.', '小猫喝牛奶。'),
      line('The fish swims up.', '小鱼游上来。'),
    ],
    endings: [
      line('Ben draws both pets together.', '本把两只宠物画在一起。'),
      line('Ben sings a quiet bedtime song.', '本轻声唱了一首摇篮曲。'),
    ],
  },
  'after-rain': {
    pivot: 2,
    question: '下雨了，安娜在路上会做什么？',
    clues: [line('Open her umbrella.', '撑开雨伞。'), line('Jump over a puddle.', '跳过水坑。')],
    endings: [
      line('Ana paints the rainbow at home.', '安娜回家画下了彩虹。'),
      line('Ana counts the colors with a friend.', '安娜和朋友一起数彩虹的颜色。'),
    ],
  },
  'happy-weekend': {
    pivot: 1,
    question: '利奥来到奶奶家，谁先献上一个小节目？',
    clues: [
      line('Leo reads a story.', '利奥读故事。'),
      line('Grandma sings a song.', '奶奶唱歌。'),
    ],
    endings: [
      line('Grandma puts it on the wall.', '奶奶把画贴在墙上。'),
      line('They send the picture to Grandpa.', '他们把画寄给了爷爷。'),
    ],
  },
};

function wordIsHere(text: string, word: string) {
  const tokens = (s: string) =>
    s
      .toLowerCase()
      .replaceAll('’', "'")
      .replace(/[^a-z0-9']+/g, ' ')
      .trim();
  const target = tokens(word);
  return !!target && (' ' + tokens(text) + ' ').includes(' ' + target + ' ');
}

export function readingFocus(lesson: LessonData, page: number) {
  const row = lesson.sentences[page];
  if (!row) return undefined;
  return (
    lesson.words.find((w) => w.sentenceIndex === page && wordIsHere(row.en, w.word)) ??
    lesson.words.find((w) => wordIsHere(row.en, w.word))
  );
}

// Use actual visible words, even after a volunteer edits the story or the word cards.
export function anchors(lesson: LessonData) {
  const cards = lesson.words
    .flatMap((w) => {
      const index = lesson.sentences.findIndex((s) => wordIsHere(s.en, w.word));
      return index === -1 ? [] : [{ ...w, index }];
    })
    .sort((a, b) => a.index - b.index);
  const valid = cards.length
    ? cards
    : lesson.sentences.flatMap((s) => {
        const word = s.en
          .match(/[a-zA-Z]+(?:['’][a-zA-Z]+)?/g)
          ?.sort((a, b) => b.length - a.length)[0];
        return word ? [{ word, meaning: word }] : [];
      });
  const fallback = { word: lesson.titleEn, meaning: lesson.title };
  return [valid[0] ?? fallback, valid.at(-1) ?? fallback] as const;
}

export function lessonObjective(lesson: LessonData): string {
  const [first, last] = anchors(lesson);
  const goal =
    guideFor(lesson)?.objective ??
    (lesson.source === 'sample' && lesson.sampleId === 'red-ball'
      ? '听懂方位词，找到小红球。'
      : '用自己的话介绍《' + lesson.title + '》。');
  const task =
    lesson.gradeBand === '1-2'
      ? '听到 ' + first.word + ' 时做一个动作。'
      : lesson.gradeBand === '3-4'
        ? '用 ' + first.word + ' 和 ' + last.word + ' 各说一句。'
        : '用 because 说明从 ' + first.word + ' 到 ' + last.word + ' 之间发生了什么。';
  return goal + task;
}
export function adventure(lesson: LessonData): Adventure {
  if (lesson.source === 'sample' && lesson.sampleId && Object.hasOwn(adventures, lesson.sampleId))
    return adventures[lesson.sampleId]!;
  const [a, b] = anchors(lesson);
  return {
    pivot: Math.floor(lesson.sentences.length / 2),
    question: '用一个词介绍《' + lesson.title + '》，你会选哪个？用原文或动作说说理由。',
    clues: [line(a.word, a.meaning), line(b.word, b.meaning)],
    endings: [
      line(
        'A note arrives with one word: “' + a.word + '”.',
        '收到一张纸条，上面只有一个词“' + a.meaning + '”。',
      ),
      line(
        'Our next story starts with “' + b.word + '”.',
        '我们的下个故事从“' + b.meaning + '”开始。',
      ),
    ],
  };
}
