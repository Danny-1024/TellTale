import { demoPages, demoWords } from './demo';
import { parkBook } from './teach/library';
import type { StoryBook } from '@telltale/contracts';
// Only the approved public recordings. An integration test compares each asset with the lesson.
const dinner = {
  sentences: [
    {
      en: 'Ana and Mom cook rice.',
      zh: '安娜和妈妈做米饭。',
      audioUrl:
        '/samples/narration/646c7239e58e480532929d1b75500d7fbb047fedbadd6cca5f8caa72a97dddeb.mp3',
      imageUrl: '/samples/family-dinner/scene.svg',
    },
    {
      en: 'The kitchen is warm.',
      zh: '厨房很温暖。',
      audioUrl:
        '/samples/narration/e652bf02365d3697f17d6a88c144ee297411a6d720c2ca1e916355f632f95076.mp3',
      imageUrl: '/samples/illustrations/family-dinner-line-2.svg',
    },
    {
      en: 'Dad sets the table.',
      zh: '爸爸摆好餐桌。',
      audioUrl:
        '/samples/narration/407c02ab0fc7e501e162495a615c75bce5561a37e4b0abe6452e62febc2821da.mp3',
      imageUrl: '/samples/illustrations/family-dinner-line-3.svg',
    },
    {
      en: 'Grandma tells a story.',
      zh: '奶奶讲了一个故事。',
      audioUrl:
        '/samples/narration/9fa3de35738a021eec141c8dac9248fa163d726f6070b69193d0bb120a48f146.mp3',
      imageUrl: '/samples/illustrations/family-dinner-line-4.svg',
    },
    {
      en: 'They eat and smile together.',
      zh: '他们一起吃饭，一起微笑。',
      audioUrl:
        '/samples/narration/000109df86510efc9be8d253775a4d577e32fda1ea513543316867f8fe40adf1.mp3',
      imageUrl: '/samples/illustrations/family-dinner-line-5.svg',
    },
  ],
  words: [
    {
      word: 'cook',
      meaning: '做饭',
      audioUrl:
        '/samples/narration/03fb94180aa0ff2c583d97bbb1fc6d84a6ba7df5bde3c267459bb9a9b8c9841b.mp3',
      imageUrl: '/samples/illustrations/family-dinner-word-1.svg',
    },
    {
      word: 'kitchen',
      meaning: '厨房',
      audioUrl:
        '/samples/narration/3171d89ad00530ffa19a244f040e9401a657903cbbbca724996b90a56df2c189.mp3',
      imageUrl: '/samples/illustrations/family-dinner-word-2.svg',
    },
    {
      word: 'table',
      meaning: '桌子',
      audioUrl:
        '/samples/narration/0d4fc4a78d3706edccafb665a8b2fdd9309e82c78625bb0f2b8e7bb9e1c4d21c.mp3',
      imageUrl: '/samples/illustrations/family-dinner-word-3.svg',
    },
    {
      word: 'story',
      meaning: '故事',
      audioUrl:
        '/samples/narration/c478361e6869af25970682a2c53967adbc8a46e9429efdc64b96351cfd52e13f.mp3',
      imageUrl: '/samples/illustrations/family-dinner-word-4.svg',
    },
    {
      word: 'smile',
      meaning: '微笑',
      audioUrl:
        '/samples/narration/fa1eadc4c6995667412681c69ce33adfc9302a2965f521c40908549e670e2e4e.mp3',
      imageUrl: '/samples/illustrations/family-dinner-word-5.svg',
    },
  ],
};
const supper: StoryBook = {
  title: 'A Warm Dinner',
  titleZh: '温暖的晚饭',
  lines: dinner.sentences.map(({ en, zh }) => ({ en, zh })),
  words: dinner.words.map(({ word, meaning }, line) => ({
    en: word,
    zh: meaning,
    line,
    example: dinner.sentences[line]!.en,
  })),
  focus: ['kitchen', 'story', 'smile'],
};
export const demoLessons = [
  {
    id: 'park-morning',
    book: parkBook(),
    pages: demoPages,
    words: demoWords,
    story: '我和妈妈去公园，看见一只小狗在追球。我替它捡起球，它高兴地摇起尾巴。',
    gloss: 'A walk with Mom, a playful dog and a ball to fetch.',
  },
  {
    id: 'family-dinner',
    book: supper,
    pages: dinner.sentences.map((s) => ({
      ...s,
      parts: s.en
        .split(/([a-zA-Z]+)/)
        .map((text) => ({ text, card: dinner.words.find((w) => w.word === text.toLowerCase()) })),
    })),
    words: dinner.words,
    story: '我和妈妈在暖暖的厨房里做饭。爸爸摆好餐桌，奶奶讲故事，我们一家吃得很开心。',
    gloss: 'A warm kitchen, a family meal and Grandma’s story.',
  },
];
export const demoSteps = [
  ['选故事', 'Choose', 20],
  ['看改编', 'Adapt', 25],
  ['听读', 'Read', 35],
  ['词卡', 'Words', 30],
  ['游戏', 'Play', 40],
  ['下载', 'Download', 20],
] as const;
