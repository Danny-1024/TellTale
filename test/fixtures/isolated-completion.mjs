// 测试专用且始终通过隔离的供应商适配层提供，不参与公用示例素材的构建。
const generated = {
  title: '公园游戏',
  titleEn: 'Park Play',
  sentences: [
    { en: 'A cat plays.', zh: '一只猫在玩。' },
    { en: 'A dog runs.', zh: '一只狗在跑。' },
    { en: 'The park is green.', zh: '公园是绿色的。' },
    { en: 'A ball rolls.', zh: '一个球滚动。' },
    { en: 'A tree grows.', zh: '一棵树在生长。' },
  ],
  words: ['cat', 'dog', 'park', 'ball', 'tree'].map((word, sentenceIndex) => ({
    word,
    meaning: ['猫', '狗', '公园', '球', '树'][sentenceIndex],
    sentenceIndex,
  })),
  choice: {
    prompt: '选择表示猫的英语。',
    options: ['cat', 'dog', 'ball'],
    correct: 0,
    wordIndex: 0,
    hint: '回想故事里的小动物。',
  },
  match: { wordIndices: [0, 1], hint: '看看两种动物。' },
  cloze: {
    sentenceIndex: 1,
    wordIndex: 1,
    sentence: 'A ____ runs.',
    options: ['cat', 'dog', 'ball'],
    correct: 1,
    hint: '回想第二句话。',
  },
};
export const completion = (Reply = Response) =>
  Reply.json({
    id: 'isolated-completion',
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(generated) } }],
  });
