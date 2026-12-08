// 只复制公开示范所需的内容，访客不依赖课堂会话或 Worker。测试逐项比对原课。
const sentences = [
  [
    'Ming and Mom go to the park.',
    '小明和妈妈去公园。',
    '06c942804ce755d2e03a520fdb3f60cf61a07976cb4e37b7afaf7e044f7e204b',
  ],
  [
    'They see a little dog.',
    '他们看见一只小狗。',
    '9d28f6944a0d67ee904741a28694dfd950d3500555df88dd6bc78e84542c9764',
  ],
  [
    'The dog runs after a ball.',
    '小狗去追球。',
    '06963c76ebd6632f5de20c1adf5e26693b3e095483dd85c10ea4e8a547a1843c',
  ],
  [
    'Ming picks up the ball.',
    '小明把球捡起来。',
    'db656dc60d7278911408149ba11fda87f018815470cebb2d70221150ecd8a18f',
  ],
  [
    'The dog wags its tail.',
    '小狗摇摇尾巴。',
    'a7867b44c6b45f4d544dd0c50a65856647e126cf1d88e1c75f7727cee54c852c',
  ],
] as const;

const vocabulary = [
  ['park', '公园', '4d3971de62245c94cd3dd8d4d3a72b8ff527d902832eedc8529a9717a969f1d1'],
  ['mom', '妈妈', 'bcb9dae6ea88dbf28c262998e6661ec60f32a760faa5aef96745b39c38dbf235'],
  ['dog', '狗', 'cd6357efdd966de8c0cb2f876cc89ec74ce35f0968e11743987084bd42fb8944'],
  ['ball', '球', 'e9de08263f4ad49131d3dd1dc28694d26baa1e9c3033f39a4885d7690b06d5b3'],
  ['tail', '尾巴', '0c62f876ef1dea830de9f32c2f4b46dd6d74d50d15896e09ef5a2fcd4ac7e1d7'],
] as const;

export const demoWords = vocabulary.map(([word, meaning, recording]) => ({
  word,
  meaning,
  audioUrl: '/samples/narration/' + recording + '.mp3',
  imageUrl: '/spots/' + word + '.svg',
}));

export const demoPages = sentences.map(([en, zh, recording], index) => ({
  en,
  zh,
  audioUrl: '/samples/narration/' + recording + '.mp3',
  imageUrl: '/samples/park-morning/images/0' + (index + 1) + '.svg',
  parts: en.split(/([a-zA-Z]+)/).map((text) => ({
    text,
    card: demoWords.find((item) => item.word === text.toLowerCase()),
  })),
}));
