import { type GradeBand, type LessonData } from '@telltale/contracts';

const characters = ['一只小狗', '一只松鼠', '一只小猫', '一只熊猫', '一只小象', '一只小狐狸'];
const places = ['公园里', '树林里', '小河边', '草地上', '花园里', '果园里'];
const surprises = [
  { event: '找不到心爱的球了', endings: ['朋友帮它从草丛里找到了球。', '球从树上掉了下来。'] },
  {
    event: '发现一封没有名字的信',
    endings: ['它把信送到了小鸟家。', '原来是朋友送给它的生日邀请。'],
  },
  { event: '听见一阵咚咚声', endings: ['原来是朋友们在敲鼓。', '一颗松果落在了空桶里。'] },
  {
    event: '遇见一只迷路的蜗牛',
    endings: ['它陪着蜗牛回到了家。', '它叫来萤火虫照亮了回家的路。'],
  },
  {
    event: '看见一个会动的盒子',
    endings: ['一群蝴蝶从盒子里飞了出来。', '一只小兔从里面探出了头。'],
  },
  {
    event: '突然下起了大雨',
    endings: ['它和朋友们躲在一片大叶子下面。', '雨停了，天上出现了一道彩虹。'],
  },
] as const;

export type Inspiration = { hero: string; place: string; surprise: (typeof surprises)[number] };
export type Choice = 0 | 1;
export type Poll = { question: string; choices: readonly [string, string] };

function pick<T>(pool: readonly T[], avoid: T | undefined, random: () => number) {
  const options = pool.filter((item) => item !== avoid);
  return options[Math.floor(random() * options.length)]!;
}

export function drawInspiration(prev?: Inspiration, random = Math.random): Inspiration {
  return {
    hero: pick(characters, prev?.hero, random),
    place: pick(places, prev?.place, random),
    surprise: pick(surprises, prev?.surprise, random),
  };
}

export const prompts: Record<GradeBand, readonly [string, string, string]> = {
  '1-2': ['谁在哪里？指一指。', '发生了什么？做个动作吧。', '最后怎么样了？'],
  '3-4': ['主角在哪里做什么？', '出了什么意外？主角怎么想？', '谁想出了办法？结果如何？'],
  '5-6': [
    '主角想做什么？为什么？',
    '遇到了什么意外？第一次尝试成功了吗？',
    '换个办法会怎样？用一句话收尾。',
  ],
};

export function combineLines(lines: string[]) {
  return lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/[。！？!?….”」]$/u.test(line) ? line : line + '。'))
    .join('');
}

export function storySeed(seed: Inspiration, choice?: Choice) {
  return [
    seed.hero + '在' + seed.place + '散步。',
    '这时，' + seed.surprise.event + '。',
    choice === undefined ? '' : seed.surprise.endings[choice],
  ];
}

export function tally(ballots: readonly Choice[], choices: Poll['choices']) {
  const a = ballots.filter((v) => v === 0).length;
  const b = ballots.length - a;
  const winner: Choice | undefined = a === b ? undefined : a > b ? 0 : 1;
  const note =
    winner !== undefined
      ? '大家猜「' + choices[winner] + '」 · ' + Math.max(a, b) + '/' + ballots.length + ' 票'
      : ballots.length
        ? '两种猜想各有 ' + a + ' 票，读完再对照。'
        : '';
  return { votes: [a, b], winner, note };
}

const classicPolls: Partial<Record<string, Poll>> = {
  'hare-tortoise': { question: '谁会先到终点？', choices: ['跑得快的兔子', '不停步的乌龟'] },
  'lion-mouse': {
    question: '如果狮子被网困住，谁有办法？',
    choices: ['狮子能自己挣脱', '小老鼠能咬开绳子'],
  },
  'crow-pitcher': {
    question: '瓶里的水太低，乌鸦要怎么喝到水？',
    choices: ['推倒瓶子', '往瓶里放小石子'],
  },
  'fox-grapes': {
    question: '狐狸跳了几次都够不到葡萄，它会怎么做？',
    choices: ['找朋友帮忙', '说葡萄是酸的'],
  },
  'red-ball': { question: '红球藏在哪里？', choices: ['大树后面', '长椅下面'] },
};

// Predictions never rewrite the source text or reveal the ending.
export function prediction(book: LessonData): Poll {
  if (book.source === 'sample' && book.sampleId && Object.hasOwn(classicPolls, book.sampleId))
    return classicPolls[book.sampleId]!;
  const clues = [...new Set(book.words.map((w) => w.meaning.trim()).filter(Boolean))];
  const question = '《' + book.title + '》里，哪个词会先出现？听到时拍拍手。';
  if (clues.length > 1) return { question, choices: [clues[0]!, clues[1]!] };
  return {
    question: '听完《' + book.title + '》的开头，下一幕会怎样？',
    choices: ['事情很顺利', '有意外发生'],
  };
}

export function teamRoles(size: number) {
  const tasks = ['讲开头', '接着讲', '想结局', '找线索', '演动作'];
  return Array.from({ length: size }, (_, i) => ({
    seat: i + 1,
    task: tasks.filter((_, t) => t % size === i).join('、') || tasks[i % tasks.length]!,
  }));
}
