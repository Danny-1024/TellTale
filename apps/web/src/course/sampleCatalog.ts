import {
  CLASSIC_STORIES,
  CLASSIC_STORY_IDS,
  classicArtwork,
  isClassicStoryId,
  type GradeBand,
  type LessonData,
} from '@telltale/contracts';

export const SAMPLE_IDS = [
  ...CLASSIC_STORY_IDS,
  'red-ball',
  'park-morning',
  'family-dinner',
  'school-day',
  'small-pet',
  'after-rain',
  'happy-weekend',
] as const;

export type SampleId = (typeof SAMPLE_IDS)[number];

export interface SampleCard {
  id: SampleId;
  theme: string;
  title: string;
  titleEn: string;
  difficulty: 'L' | 'M' | 'H';
  difficultyLabel: string;
  preview: string;
  coverUrl: string;
}

export interface BuiltInPhoto {
  id: string;
  label: string;
  url: string;
  credit: string;
}

export const BUILT_IN_PHOTOS: readonly BuiltInPhoto[] = [
  {
    id: 'hare-tortoise',
    label: '龟兔赛跑插图',
    url: '/stories/hare-tortoise.jpg',
    credit: 'Milo Winter · 1919 公共领域插图',
  },
  {
    id: 'lion-mouse',
    label: '狮子和老鼠插图',
    url: '/stories/lion-mouse.jpg',
    credit: 'Milo Winter · 1919 公共领域插图',
  },
  {
    id: 'crow-pitcher',
    label: '乌鸦喝水插图',
    url: '/stories/crow-pitcher.jpg',
    credit: 'Milo Winter · 1919 公共领域插图',
  },
  {
    id: 'fox-grapes',
    label: '狐狸和葡萄插图',
    url: '/stories/fox-grapes.jpg',
    credit: 'Milo Winter · 1919 公共领域插图',
  },
  { id: 'valley', label: '山谷小路', url: '/valley.svg', credit: 'TellTale 本地插图' },
  { id: 'branch', label: '树枝小鸟', url: '/branch.svg', credit: 'TellTale 本地插图' },
  { id: 'cake', label: '暖心点心', url: '/cake.svg', credit: 'TellTale 本地插图' },
];

const NARRATION_HASHES: Record<string, string> = {
  'A hare laughs at a slow tortoise.':
    '888f17d689ebc7acaf12eea29af28f2c9bf72697a660ea6abf7762d90589421f',
  'They start a race together.': '4241ef7c70b15ce4bdc6bd43a611d48c3ac80f329e8bfab6c3c53c8e99af8198',
  'The hare stops to take a nap.':
    'b80472f270945b4765fadc1167d25de533c7369bb352040036c9a920b9a3c07d',
  'The tortoise walks past him.':
    '8bc2bcf8f17e563ad059607b650efab731a29747c995c9063cbdea1ba6dc76cc',
  'The tortoise reaches the finish first.':
    '08aedc059e5729bf17f76d78180c23df53850772b1c3c7dc6a2f00869464fcf1',
  'A mouse wakes a sleeping lion.':
    '622dbff0ae87998bed7fccd847c48bd6127a44be1cd23fefb39be0c01420a659',
  'The lion lets the mouse go.': '203ae1a266b66192aab185c4dc1a98715909348dc55ae892d1b3ef4dba73dc68',
  'Later, the lion gets caught in a net.':
    '65678f7179cec2fd161d1986217709ac47339d5dbb5995ce4705fdf442ae8754',
  'The mouse bites through the rope.':
    'fb33f297980c0f83b523e5e4f7eadd7a236f9c0584aa0019dbadb8ca0f39ba07',
  'The lion is free again.': '1eff680cfce41456213eeb4e5573c0cf43260d77cb152b3ff45e4956884c2787',
  'A thirsty crow finds a pitcher.':
    'e10f4f13a486111e9ed6dc110db5dea46d8efc5144270fbaa3df7d17fc3c9e4f',
  'The water is too low to reach.':
    '4a70def851b2b9b88061945c7f731aa7fd802b982c553a67b6c6a0fd8149bde4',
  'The crow drops pebbles into the pitcher.':
    'f9135a8a6e391002b563284e91b10d5a897e9a96dd10d92ad77fa283875dc632',
  'With each pebble, the water rises.':
    '94e79bf5142a69725c5c06b92ceacfea650ad063c9d7e39cb6cb1235b2e0ad82',
  'At last, the crow can drink.':
    'c40ea0850d0c93cea74bd5c68bbc526ba2576dc9e709dc590003ec0f934b5ce6',
  'A fox sees grapes high on a vine.':
    '7a3f3bb96a4d9e3d7951a52c04c6797eea2b166ac16f8f2479e1acd9ed2ca095',
  'The fox jumps to reach them.':
    '6d37235c3ff5e0200beb66559bebc62e5357af67c668bd67b97902b3669f9aa7',
  'He tries again and lands on the ground.':
    '8e06f9a67cc1583e4c55fda4203d189202b0f131d8fe78b1340f5b06a91da3b7',
  'The fox says the grapes are sour.':
    'ea529fed65697fb8efbce516b3e4c352c075fbce71fc0355753d20ae244906a5',
  'Then he walks away without tasting them.':
    'b8a6bf740ffd64d7351c58816b15c97df732a1826f4e618ae2626675ee461f08',
  'Ming and Mom go to the park.':
    '06c942804ce755d2e03a520fdb3f60cf61a07976cb4e37b7afaf7e044f7e204b',
  'They see a little dog.': '9d28f6944a0d67ee904741a28694dfd950d3500555df88dd6bc78e84542c9764',
  'The dog runs after a ball.': '06963c76ebd6632f5de20c1adf5e26693b3e095483dd85c10ea4e8a547a1843c',
  'Ming picks up the ball.': 'db656dc60d7278911408149ba11fda87f018815470cebb2d70221150ecd8a18f',
  'The dog wags its tail.': 'a7867b44c6b45f4d544dd0c50a65856647e126cf1d88e1c75f7727cee54c852c',
  'Ana and Mom cook rice.': '646c7239e58e480532929d1b75500d7fbb047fedbadd6cca5f8caa72a97dddeb',
  'The kitchen is warm.': 'e652bf02365d3697f17d6a88c144ee297411a6d720c2ca1e916355f632f95076',
  'Dad sets the table.': '407c02ab0fc7e501e162495a615c75bce5561a37e4b0abe6452e62febc2821da',
  'Grandma tells a story.': '9fa3de35738a021eec141c8dac9248fa163d726f6070b69193d0bb120a48f146',
  'They eat and smile together.':
    '000109df86510efc9be8d253775a4d577e32fda1ea513543316867f8fe40adf1',
  'Lily walks to school.': '2d25be75cdf8c9425510c472f74b89116cc2b39e003e9c37f238e3d0d64a1b4f',
  'She reads a new book.': '9d50356fc94b2cdfe4561e663092c5862729915cc44e1d05478a5ff076e101e4',
  'Her friend draws a cat.': '59a95fe24411955a2f10caf115d67e0186016b0d7420b25660601b8adfff0dc4',
  'The teacher says, "Good job!"':
    'd13ef0dc829d20a994d5d6c10b53431d83091a2acc0668490f59b0824c56b002',
  'They play in the yard.': 'ab8e36c92e637415a1b00f7d801c2d4fb5d316bf0c756f6c4d80ddd8385d7554',
  'Ben has a small cat.': '36d5def33add3457250f1077e3c7a7f0498fc0c877c8d550f490375c1e78b47d',
  'The cat drinks milk.': 'ae683f36f82eed52824eabc6a3c7b5ad35bba5b32ff90527c570ac7510c9671e',
  'Ben feeds the fish.': 'c956cb0dd25d36c75e67123cce461e6229a16ee784b65ef68c31999d7f6de61a',
  'The cat sleeps on the bed.': '102365bdff7b2c5f2c84c27b68dcdbf3d52dfb7cc165b09bbbd2aa4ac10dbbf9',
  'Ben gives it a soft hug.': 'b00e5e4757b50f8ed672679592dea168d6fb1e8c4733118cce1d326132a2ef4c',
  'It rains in the morning.': '877095bf42d15ecf3c8394b2bd2b219931bee19bbea77d13a9b9b94bd61eb26d',
  'Ana opens her umbrella.': 'd3498d4e583e7946527926e09fcdfe41bce62f1ce8e87fbfb36f2458744209d2',
  'She jumps over a puddle.': '9c98da21bd2e58565172d9e64d93713737660adfe4d1edb89c0b7934586a9f67',
  'The sun comes out.': '7c7c2822c3a7b3b2db8b709ad50831077aab697ac0226b94e28e7e12c3cf6df6',
  'She sees a rainbow.': '771d3145046d857f74e0ba272c04abccc1578a045bf10cf16d2fa3c827d938bc',
  'Leo visits Grandma.': 'b9d1e833b5bb7b0ec874c3ec42758699ac9b83b94f63c6eda7947d12867b4254',
  'They make a cake.': 'e84bd5b34a9619f058bc81b58d0def1e3be37dc1200d783150a03cacfcc45092',
  'Leo reads a story.': 'fed814d8a0a1c51f53725500088883e0dd51d6114972711f78e27cb78637259f',
  'Grandma sings a song.': 'dc416101335f4c32e9b28769307b56f98bb53817e1ffc7d4c10477d43790a9dd',
  'Leo draws a picture.': 'd50e2dc0d5085c3f669fe145c0c3fc68d7f5d3f0baf971000a029b8928984091',
  hare: 'e39f1cde9e9c4fac32cdd2c6772fe79c2f9fdce918679462009de1887c5ac4d7',
  tortoise: '224ec67c8947961173b43122f0b4e387052be28030332330e78df631b342d48e',
  race: '129ce50dd90bf244858763d3f10932a9f6d8a521ad4f2c946574e9a566e04054',
  nap: '82ebadafdeec2df737e59b762a3c868e5884731addc8cd687e78b5de93fd061c',
  finish: '42af43e3616eba4a133a755540a88e6c61085dfe66c6e49e6ab8eaf9daf0c0da',
  mouse: '47c5c28cae2574cdf5a194fe7717de68f8276f4bf83e653830925056aeb32a48',
  lion: 'fc59487712bbe89b488847b77b5744fb6b815b8fc65ef2ab18149958edb61464',
  net: 'a08a0fcbdeafd3c1b3a4b495b9a9c9d96850f08946b52bc0622347d3b6e73b78',
  rope: 'fe4d55b9ffa53044e44726118058bfa77c7a2156b6db92d8b6954a37d82ae0fd',
  free: 'ad95d5fa651ba86d8923fe1238d24a4f1988a752acfe426ac72ac7c04471bc17',
  thirsty: '03f3ef306333f494f7a9a2029f4f01da0084423275c3cbba970cb7624d76ab28',
  pitcher: 'f9eb325d0d132de4d5489c595bc5834e7f7b12cd6700bf6abbaeeaba315fb70d',
  water: '0f4168490e38b8447e11ba4bd656aa11b925bd22af30bac464bc153fdb608501',
  pebbles: '36e6abf7ccb469f72d9b2ced171d6f62181e1f82eef6af8e36a3603a464c1248',
  drink: '218ae6b44966c8a9913e78ef950ea5d047ac7c3d73341f9867d760cc38c3fc1f',
  grapes: '8286ee4ea8f54f0276bcd4a125de6fd38a58534eebe24df396f05febeee3a91a',
  vine: '3958765b23d8a51d3445d91f98c1e76f62b896d615011d132b4ae85e4331d2fe',
  jumps: 'ef30940a2d1b943c8007b8a15e45935dc01902b7c0534dc7e27fda30a9b81aef',
  ground: 'dbb3b50e59c7326b2ff7d6619430257b9188cf3c0b8d778f7275ffd3bf4998a2',
  sour: '0d4268591d78dcf6d5d9d61f2f0b34bbd36adcfd633da75fd91835708725f7b6',
  park: '4d3971de62245c94cd3dd8d4d3a72b8ff527d902832eedc8529a9717a969f1d1',
  mom: 'bcb9dae6ea88dbf28c262998e6661ec60f32a760faa5aef96745b39c38dbf235',
  dog: 'cd6357efdd966de8c0cb2f876cc89ec74ce35f0968e11743987084bd42fb8944',
  ball: 'e9de08263f4ad49131d3dd1dc28694d26baa1e9c3033f39a4885d7690b06d5b3',
  tail: '0c62f876ef1dea830de9f32c2f4b46dd6d74d50d15896e09ef5a2fcd4ac7e1d7',
  cook: '03fb94180aa0ff2c583d97bbb1fc6d84a6ba7df5bde3c267459bb9a9b8c9841b',
  kitchen: '3171d89ad00530ffa19a244f040e9401a657903cbbbca724996b90a56df2c189',
  table: '0d4fc4a78d3706edccafb665a8b2fdd9309e82c78625bb0f2b8e7bb9e1c4d21c',
  story: 'c478361e6869af25970682a2c53967adbc8a46e9429efdc64b96351cfd52e13f',
  smile: 'fa1eadc4c6995667412681c69ce33adfc9302a2965f521c40908549e670e2e4e',
  school: 'd64debd942d7dc26a851231583b1721f43ea936fa41932b6dad7556e5f8cd24a',
  book: '92719fe0cf8cd51592af31ee8a5736d79f7273777fa3f7b70bfe993a4cd32180',
  cat: '77af778b51abd4a3c51c5ddd97204a9c3ae614ebccb75a606c3b6865aed6744e',
  teacher: '1057a9604e04b274da5a4de0c8f4b4868d9b230989f8c8c6a28221143cc5a755',
  play: 'aba4cc9b8af82df5d4efaade764d6a77466453f3e4156bb0b4e489710516b1c3',
  milk: '8825e76530f87ff5c737b3254c6936bc0a90bba3a10a91bbba739268208d378a',
  fish: 'b474a99a2705e23cf905a484ec6d14ef58b56bbe62e9292783466ec363b5072d',
  bed: 'c5052532c2206140dfdc3b0d756cce0831ac00fd978f2bfd150858e7ee217a8c',
  hug: '628fecb264d2e97260acac7da9be7651fe85f64c85334e8026a30eeed7ee460d',
  rains: 'da4249d06500284fd1a528c0c2350553d9182cef7d06b2064a6d5ce102f5ef29',
  umbrella: '2974744982f08b2077515f1e0dd62fd94b70d805831c994ad0a55b187ecdd1f9',
  puddle: '2b8ccf19000daade807337b547c7a449114b0a113528fcbfc5332d1f3e481d13',
  sun: '27756f050e14a1cb1c1ee867f0eace9ea4d9fcb81b8bee089469f1ebd5fd7b17',
  rainbow: '8fced00b6ce281456d69daef5f2b33eaf1a4a29b5923ebe5f1f2c54f5886c7a3',
  grandma: 'ba8d3e6a2d8b5ed67ba21927de648785e0dccf8fdf6efacde32b8456f534f70b',
  cake: '32cdb619196200050ab0af581a10fb83cfc63b1a20f58d4bafb6313d55a3f0e9',
  song: '63f75c890b05405e6e1f047072642b40949dab5912aa9c0ae6f2e654dff943dd',
  picture: '2cea274d0bedc39ec4ab6ba9e59ec889e3ed6fb56a1cf088a64d9b383378dc97',
};

function audioUrl(text: string): string | undefined {
  const hash = NARRATION_HASHES[text];
  return hash ? `/samples/narration/${hash}.mp3` : undefined;
}

const RAW_SAMPLES: Record<SampleId, Omit<LessonData, 'gradeBand' | 'difficulty' | 'source'>> = {
  'red-ball': {
    title: '小红球去哪了？',
    titleEn: 'Where Is the Red Ball?',
    sampleId: 'red-ball',
    coverIllustration: '/playground/start.svg',
    sentences: [
      { en: 'Mia has a red ball.', zh: '米娅有一个红球。' },
      { en: 'The ball rolls away.', zh: '球滚走了。' },
      { en: 'Is it behind the tree?', zh: '它在树后面吗？' },
      { en: 'No, it is a red hat.', zh: '不，那是一顶红帽子。' },
      { en: 'I see something round.', zh: '我看见一个圆圆的东西。' },
      { en: 'Where is my ball?', zh: '我的球在哪里？' },
      { en: 'It is under the bench!', zh: '它在长椅下面！' },
      { en: 'Let’s play together!', zh: '我们一起玩吧！' },
    ],
    words: [
      { word: 'ball', meaning: '球', sentenceIndex: 0 },
      { word: 'tree', meaning: '树', sentenceIndex: 2 },
      { word: 'bench', meaning: '长椅', sentenceIndex: 6 },
      { word: 'under', meaning: '在……下面', sentenceIndex: 6 },
      { word: 'behind', meaning: '在……后面', sentenceIndex: 2 },
    ],
    choice: {
      prompt: '哪一个词是球？',
      options: ['tree', 'ball', 'bench'],
      correct: 1,
      wordIndex: 0,
      hint: '可以滚动。',
    },
    match: { wordIndices: [1, 2], hint: '一种会长高，一种可以坐。' },
    cloze: {
      sentenceIndex: 6,
      wordIndex: 3,
      sentence: 'It is ____ the bench!',
      options: ['under', 'tree', 'bench'],
      correct: 0,
      hint: '看看长椅下面。',
    },
  },
  'hare-tortoise': {
    title: '龟兔赛跑',
    titleEn: 'The Hare and the Tortoise',
    sampleId: 'hare-tortoise',
    coverIllustration: '/stories/hare-tortoise.jpg',
    sentences: [
      { en: 'A hare laughs at a slow tortoise.', zh: '一只野兔嘲笑走得慢的乌龟。' },
      { en: 'They start a race together.', zh: '它们一起开始赛跑。' },
      { en: 'The hare stops to take a nap.', zh: '野兔停下来打了个盹。' },
      { en: 'The tortoise walks past him.', zh: '乌龟从野兔身旁走过去。' },
      { en: 'The tortoise reaches the finish first.', zh: '乌龟第一个到达终点。' },
    ],
    words: [
      { word: 'hare', meaning: '野兔', sentenceIndex: 0 },
      { word: 'tortoise', meaning: '乌龟', sentenceIndex: 0 },
      { word: 'race', meaning: '赛跑', sentenceIndex: 1 },
      { word: 'nap', meaning: '小睡', sentenceIndex: 2 },
      { word: 'finish', meaning: '终点', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「乌龟」用英语怎么说？',
      options: ['hare', 'tortoise', 'race'],
      correct: 1,
      wordIndex: 1,
      hint: '想想哪只动物背着壳，走得比较慢。',
    },
    match: { wordIndices: [0, 1, 2], hint: '找出两位选手和它们参加的活动。' },
    cloze: {
      sentenceIndex: 1,
      wordIndex: 2,
      sentence: 'They start a ____ together.',
      options: ['nap', 'race', 'finish'],
      correct: 1,
      hint: '它们想比一比谁先到终点。',
    },
  },
  'lion-mouse': {
    title: '狮子和老鼠',
    titleEn: 'The Lion and the Mouse',
    sampleId: 'lion-mouse',
    coverIllustration: '/stories/lion-mouse.jpg',
    sentences: [
      { en: 'A mouse wakes a sleeping lion.', zh: '一只小老鼠吵醒了熟睡的狮子。' },
      { en: 'The lion lets the mouse go.', zh: '狮子让小老鼠离开了。' },
      { en: 'Later, the lion gets caught in a net.', zh: '后来，狮子被一张网困住了。' },
      { en: 'The mouse bites through the rope.', zh: '小老鼠咬断了绳子。' },
      { en: 'The lion is free again.', zh: '狮子又自由了。' },
    ],
    words: [
      { word: 'mouse', meaning: '老鼠', sentenceIndex: 0 },
      { word: 'lion', meaning: '狮子', sentenceIndex: 0 },
      { word: 'net', meaning: '网', sentenceIndex: 2 },
      { word: 'rope', meaning: '绳子', sentenceIndex: 3 },
      { word: 'free', meaning: '自由的', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '哪个词指困住狮子的「网」？',
      options: ['net', 'rope', 'mouse'],
      correct: 0,
      wordIndex: 2,
      hint: '它有许多网眼，把狮子罩住了。',
    },
    match: { wordIndices: [0, 1, 2], hint: '想想故事里的两只动物和困住狮子的东西。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 2,
      sentence: 'Later, the lion gets caught in a ____.',
      options: ['rope', 'net', 'mouse'],
      correct: 1,
      hint: '第三句说的是狮子怎样被困住的。',
    },
  },
  'crow-pitcher': {
    title: '乌鸦喝水',
    titleEn: 'The Crow and the Pitcher',
    sampleId: 'crow-pitcher',
    coverIllustration: '/stories/crow-pitcher.jpg',
    sentences: [
      { en: 'A thirsty crow finds a pitcher.', zh: '一只口渴的乌鸦找到一个水罐。' },
      { en: 'The water is too low to reach.', zh: '水位太低，乌鸦够不着。' },
      { en: 'The crow drops pebbles into the pitcher.', zh: '乌鸦把小石子放进水罐。' },
      { en: 'With each pebble, the water rises.', zh: '每放进一颗小石子，水就升高一点。' },
      { en: 'At last, the crow can drink.', zh: '乌鸦终于喝到了水。' },
    ],
    words: [
      { word: 'thirsty', meaning: '口渴的', sentenceIndex: 0 },
      { word: 'pitcher', meaning: '水罐', sentenceIndex: 0 },
      { word: 'water', meaning: '水', sentenceIndex: 1 },
      { word: 'pebbles', meaning: '小石子', sentenceIndex: 2 },
      { word: 'drink', meaning: '喝', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「水罐」用英语怎么说？',
      options: ['pebbles', 'water', 'pitcher'],
      correct: 2,
      wordIndex: 1,
      hint: '这是乌鸦找到的容器。',
    },
    match: { wordIndices: [1, 2, 3], hint: '区分容器、里面的水和放进去的小石子。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 3,
      sentence: 'The crow drops ____ into the pitcher.',
      options: ['pebbles', 'water', 'pitcher'],
      correct: 0,
      hint: '乌鸦放进去的是一颗又一颗的小东西。',
    },
  },
  'fox-grapes': {
    title: '狐狸和葡萄',
    titleEn: 'The Fox and the Grapes',
    sampleId: 'fox-grapes',
    coverIllustration: '/stories/fox-grapes.jpg',
    sentences: [
      { en: 'A fox sees grapes high on a vine.', zh: '一只狐狸看见葡萄藤高处挂着葡萄。' },
      { en: 'The fox jumps to reach them.', zh: '狐狸跳起来想够到葡萄。' },
      { en: 'He tries again and lands on the ground.', zh: '它又试了一次，还是落回了地上。' },
      { en: 'The fox says the grapes are sour.', zh: '狐狸说那些葡萄是酸的。' },
      { en: 'Then he walks away without tasting them.', zh: '接着，它一颗也没尝就走了。' },
    ],
    words: [
      { word: 'grapes', meaning: '葡萄', sentenceIndex: 0 },
      { word: 'vine', meaning: '藤', sentenceIndex: 0 },
      { word: 'jumps', meaning: '跳起来', sentenceIndex: 1 },
      { word: 'ground', meaning: '地面', sentenceIndex: 2 },
      { word: 'sour', meaning: '酸的', sentenceIndex: 3 },
    ],
    choice: {
      prompt: '狐狸用哪个词说葡萄是「酸的」？',
      options: ['grapes', 'vine', 'sour'],
      correct: 2,
      wordIndex: 4,
      hint: '回想第四句，找描述味道的词。',
    },
    match: { wordIndices: [0, 1, 4], hint: '找出果实、长出果实的藤，以及狐狸说的味道。' },
    cloze: {
      sentenceIndex: 0,
      wordIndex: 0,
      sentence: 'A fox sees ____ high on a vine.',
      options: ['leaves', 'flowers', 'grapes'],
      correct: 2,
      hint: '狐狸想吃的是藤上挂着的果实。',
    },
  },
  'park-morning': {
    title: '公园的早晨',
    titleEn: 'A Morning at the Park',
    sampleId: 'park-morning',
    coverIllustration: '/samples/park-morning/images/01.svg',
    sentences: [
      { en: 'Ming and Mom go to the park.', zh: '小明和妈妈去公园。' },
      { en: 'They see a little dog.', zh: '他们看见一只小狗。' },
      { en: 'The dog runs after a ball.', zh: '小狗去追球。' },
      { en: 'Ming picks up the ball.', zh: '小明把球捡起来。' },
      { en: 'The dog wags its tail.', zh: '小狗摇摇尾巴。' },
    ],
    words: [
      { word: 'park', meaning: '公园', sentenceIndex: 0 },
      { word: 'mom', meaning: '妈妈', sentenceIndex: 0 },
      { word: 'dog', meaning: '狗', sentenceIndex: 1 },
      { word: 'ball', meaning: '球', sentenceIndex: 2 },
      { word: 'tail', meaning: '尾巴', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「公园」用英语怎么说？',
      options: ['ball', 'park', 'tail'],
      correct: 1,
      wordIndex: 0,
      hint: '想想故事开头有草地和树的地方。',
    },
    match: { wordIndices: [2, 3], hint: '可以先找追着球跑的小动物。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 3,
      sentence: 'The dog runs after a ____.',
      options: ['dog', 'ball', 'park'],
      correct: 1,
      hint: '小狗追着一个可以滚动的玩具。',
    },
  },
  'family-dinner': {
    title: '温暖的晚饭',
    titleEn: 'A Warm Dinner',
    sampleId: 'family-dinner',
    coverIllustration: '/samples/family-dinner/scene.svg',
    sentences: [
      { en: 'Ana and Mom cook rice.', zh: '安娜和妈妈做米饭。' },
      { en: 'The kitchen is warm.', zh: '厨房很温暖。' },
      { en: 'Dad sets the table.', zh: '爸爸摆好餐桌。' },
      { en: 'Grandma tells a story.', zh: '奶奶讲了一个故事。' },
      { en: 'They eat and smile together.', zh: '他们一起吃饭，一起微笑。' },
    ],
    words: [
      { word: 'cook', meaning: '做饭', sentenceIndex: 0 },
      { word: 'kitchen', meaning: '厨房', sentenceIndex: 1 },
      { word: 'table', meaning: '桌子', sentenceIndex: 2 },
      { word: 'story', meaning: '故事', sentenceIndex: 3 },
      { word: 'smile', meaning: '微笑', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「厨房」用英语怎么说？',
      options: ['table', 'kitchen', 'smile'],
      correct: 1,
      wordIndex: 1,
      hint: '做饭的地方就是它。',
    },
    match: { wordIndices: [0, 2], hint: '先找做饭的动作，再找吃饭用的桌子。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 2,
      sentence: 'Dad sets the ____.',
      options: ['story', 'table', 'kitchen'],
      correct: 1,
      hint: '吃饭前要先把桌子放好。',
    },
  },
  'school-day': {
    title: '上学的一天',
    titleEn: 'A School Day',
    sampleId: 'school-day',
    coverIllustration: '/samples/school-day/scene.svg',
    sentences: [
      { en: 'Lily walks to school.', zh: '莉莉走去学校。' },
      { en: 'She reads a new book.', zh: '她读一本新书。' },
      { en: 'Her friend draws a cat.', zh: '她的朋友画了一只猫。' },
      { en: 'The teacher says, "Good job!"', zh: '老师说：“做得很好！”' },
      { en: 'They play in the yard.', zh: '他们在院子里玩耍。' },
    ],
    words: [
      { word: 'school', meaning: '学校', sentenceIndex: 0 },
      { word: 'book', meaning: '书', sentenceIndex: 1 },
      { word: 'cat', meaning: '猫', sentenceIndex: 2 },
      { word: 'teacher', meaning: '老师', sentenceIndex: 3 },
      { word: 'play', meaning: '玩耍', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「老师」用英语怎么说？',
      options: ['teacher', 'book', 'school'],
      correct: 0,
      wordIndex: 3,
      hint: '课堂里帮助我们学习的人。',
    },
    match: { wordIndices: [1, 2], hint: '一本可以读的书，一只会画出来的猫。' },
    cloze: {
      sentenceIndex: 1,
      wordIndex: 1,
      sentence: 'She reads a new ____.',
      options: ['cat', 'book', 'play'],
      correct: 1,
      hint: '可以一页一页读的东西。',
    },
  },
  'small-pet': {
    title: '我的小宠物',
    titleEn: 'My Small Pet',
    sampleId: 'small-pet',
    coverIllustration: '/samples/small-pet/scene.svg',
    sentences: [
      { en: 'Ben has a small cat.', zh: '本有一只小猫。' },
      { en: 'The cat drinks milk.', zh: '小猫喝牛奶。' },
      { en: 'Ben feeds the fish.', zh: '本喂小鱼。' },
      { en: 'The cat sleeps on the bed.', zh: '小猫在床上睡觉。' },
      { en: 'Ben gives it a soft hug.', zh: '本轻轻地抱抱它。' },
    ],
    words: [
      { word: 'cat', meaning: '猫', sentenceIndex: 0 },
      { word: 'milk', meaning: '牛奶', sentenceIndex: 1 },
      { word: 'fish', meaning: '鱼', sentenceIndex: 2 },
      { word: 'bed', meaning: '床', sentenceIndex: 3 },
      { word: 'hug', meaning: '拥抱', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「牛奶」用英语怎么说？',
      options: ['milk', 'fish', 'bed'],
      correct: 0,
      wordIndex: 1,
      hint: '小猫喝的白色饮品。',
    },
    match: { wordIndices: [2, 3], hint: '一条水里的小鱼，一个软软的睡觉地方。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 2,
      sentence: 'Ben feeds the ____.',
      options: ['milk', 'fish', 'bed'],
      correct: 1,
      hint: '本喂的是水里的小动物。',
    },
  },
  'after-rain': {
    title: '雨后的一天',
    titleEn: 'After the Rain',
    sampleId: 'after-rain',
    coverIllustration: '/samples/after-rain/scene.svg',
    sentences: [
      { en: 'It rains in the morning.', zh: '早上下雨了。' },
      { en: 'Ana opens her umbrella.', zh: '安娜打开雨伞。' },
      { en: 'She jumps over a puddle.', zh: '她跳过一个水坑。' },
      { en: 'The sun comes out.', zh: '太阳出来了。' },
      { en: 'She sees a rainbow.', zh: '她看见一道彩虹。' },
    ],
    words: [
      { word: 'rains', meaning: '下雨', sentenceIndex: 0 },
      { word: 'umbrella', meaning: '雨伞', sentenceIndex: 1 },
      { word: 'puddle', meaning: '水坑', sentenceIndex: 2 },
      { word: 'sun', meaning: '太阳', sentenceIndex: 3 },
      { word: 'rainbow', meaning: '彩虹', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「彩虹」用英语怎么说？',
      options: ['sun', 'rainbow', 'puddle'],
      correct: 1,
      wordIndex: 4,
      hint: '雨后天上有七种颜色。',
    },
    match: { wordIndices: [1, 3], hint: '下雨时打开，天晴时出现。' },
    cloze: {
      sentenceIndex: 3,
      wordIndex: 3,
      sentence: 'The ____ comes out.',
      options: ['umbrella', 'rainbow', 'sun'],
      correct: 2,
      hint: '雨停以后，天上亮起来。',
    },
  },
  'happy-weekend': {
    title: '开心的周末',
    titleEn: 'A Happy Weekend',
    sampleId: 'happy-weekend',
    coverIllustration: '/samples/happy-weekend/scene.svg',
    sentences: [
      { en: 'Leo visits Grandma.', zh: '利奥去看奶奶。' },
      { en: 'They make a cake.', zh: '他们做了一个蛋糕。' },
      { en: 'Leo reads a story.', zh: '利奥读了一个故事。' },
      { en: 'Grandma sings a song.', zh: '奶奶唱了一首歌。' },
      { en: 'Leo draws a picture.', zh: '利奥画了一幅画。' },
    ],
    words: [
      { word: 'grandma', meaning: '奶奶', sentenceIndex: 0 },
      { word: 'cake', meaning: '蛋糕', sentenceIndex: 1 },
      { word: 'story', meaning: '故事', sentenceIndex: 2 },
      { word: 'song', meaning: '歌', sentenceIndex: 3 },
      { word: 'picture', meaning: '画', sentenceIndex: 4 },
    ],
    choice: {
      prompt: '「蛋糕」用英语怎么说？',
      options: ['cake', 'song', 'picture'],
      correct: 0,
      wordIndex: 1,
      hint: '甜甜的、可以分享的食物。',
    },
    match: { wordIndices: [2, 3], hint: '可以读的故事，也可以唱一首歌。' },
    cloze: {
      sentenceIndex: 2,
      wordIndex: 2,
      sentence: 'Leo reads a ____.',
      options: ['cake', 'story', 'song'],
      correct: 1,
      hint: '可以一页一页读的东西。',
    },
  },
};

export const SAMPLE_CATALOG: SampleCard[] = [
  ...CLASSIC_STORY_IDS.map<SampleCard>((id) => ({
    id,
    theme: '经典故事',
    title: CLASSIC_STORIES[id].title,
    titleEn: CLASSIC_STORIES[id].titleEn,
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: RAW_SAMPLES[id].sentences[0]!.en,
    coverUrl: classicArtwork(id),
  })),
  {
    id: 'red-ball',
    theme: '找线索',
    title: '小红球去哪了？',
    titleEn: 'Where Is the Red Ball?',
    difficulty: 'M',
    difficultyLabel: '合作探秘',
    preview: 'Where is my ball?',
    coverUrl: '/playground/start.svg',
  },
  {
    id: 'park-morning',
    theme: '户外',
    title: '公园的早晨',
    titleEn: 'A Morning at the Park',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'Ming and Mom go to the park.',
    coverUrl: '/samples/park-morning/images/01.svg',
  },
  {
    id: 'family-dinner',
    theme: '家人',
    title: '温暖的晚饭',
    titleEn: 'A Warm Dinner',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'Ana and Mom cook rice.',
    coverUrl: '/samples/family-dinner/scene.svg',
  },
  {
    id: 'school-day',
    theme: '学校',
    title: '上学的一天',
    titleEn: 'A School Day',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'Lily walks to school.',
    coverUrl: '/samples/school-day/scene.svg',
  },
  {
    id: 'small-pet',
    theme: '动物',
    title: '我的小宠物',
    titleEn: 'My Small Pet',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'Ben has a small cat.',
    coverUrl: '/samples/small-pet/scene.svg',
  },
  {
    id: 'after-rain',
    theme: '天气',
    title: '雨后的一天',
    titleEn: 'After the Rain',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'It rains in the morning.',
    coverUrl: '/samples/after-rain/scene.svg',
  },
  {
    id: 'happy-weekend',
    theme: '家人',
    title: '开心的周末',
    titleEn: 'A Happy Weekend',
    difficulty: 'L',
    difficultyLabel: '短句起步',
    preview: 'Leo visits Grandma.',
    coverUrl: '/samples/happy-weekend/scene.svg',
  },
];

export function sampleById(id: string | null | undefined): SampleCard | null {
  return SAMPLE_CATALOG.find((item) => item.id === id) ?? null;
}

export function buildSampleLesson(id: SampleId, gradeBand: GradeBand = '1-2'): LessonData {
  const raw = RAW_SAMPLES[id];
  const classic = isClassicStoryId(id);
  return {
    ...raw,
    gradeBand,
    difficulty: 'L',
    source: 'sample',
    sentences: raw.sentences.map((s, index) => ({
      en: s.en,
      zh: s.zh,
      audioUrl: audioUrl(s.en),
      illustration:
        id === 'red-ball'
          ? '/playground/' +
            ['start', 'roll', 'park', 'hat', 'peek', 'peek', 'found', 'play'][index] +
            '.svg'
          : classic
            ? index === 0
              ? classicArtwork(id)
              : `/samples/illustrations/${id}-line-${index + 1}.svg`
            : id === 'park-morning'
              ? `/samples/park-morning/images/0${index + 1}.svg`
              : index === 0
                ? `/samples/${id}/scene.svg`
                : `/samples/illustrations/${id}-line-${index + 1}.svg`,
    })),
    words: raw.words.map((w, index) => ({
      word: w.word,
      meaning: w.meaning,
      sentenceIndex: w.sentenceIndex,
      audioUrl: audioUrl(w.word),
      illustration:
        id === 'red-ball'
          ? '/playground/' + ['start', 'tree', 'bench', 'found', 'hat'][index] + '.svg'
          : id === 'park-morning'
            ? `/spots/${w.word}.svg`
            : `/samples/illustrations/${id}-word-${index + 1}.svg`,
    })),
  };
}
