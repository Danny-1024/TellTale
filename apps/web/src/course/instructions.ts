// 固定步骤只包含公共操作说明，录音与页面文字成对发布。短文件名依次取文字和 MP3 的摘要。
// 修改步骤时须重新核对音频与文案，学习时不把儿童页面内容传给语音服务。
export const INSTRUCTION_TRACKS = {
  choose: {
    text: '先选一个故事，再按开始。请成人陪你一起准备。',
    audioUrl: '/samples/instructions/c0823ec74358b6bce5ee4348-e049761dc9616a40e9fdea46.mp3',
  },
  cover: {
    text: '准备好了，按开始读故事。',
    audioUrl: '/samples/instructions/d13ff7bad385d8a8253c367f-f750592a25ec57a502af876b.mp3',
  },
  listen: {
    text: '点播放听一句英语。点词语看意思，再按下一句或去做练习。',
    audioUrl: '/samples/instructions/5c538993ae6cc51ae9cc7040-4e387985697ad447a5a0ea7c.mp3',
  },
  done: {
    text: '这道题已经做完了。准备好后，按下一题或完成本课。',
    audioUrl: '/samples/instructions/6f6bd6bc813ab5b01a497f4e-c24c7058d2f25036d71c6e13.mp3',
  },
  match: {
    text: '先点英文，再点对应的中文，最后按确认选择。',
    audioUrl: '/samples/instructions/b6173fe4febedd4945ae554f-0dc37bb7c4b3d70d40419238.mp3',
  },
  cloze: {
    text: '先读有空格的句子，再选一个词，最后按确认选择。',
    audioUrl: '/samples/instructions/4cfd88326b1c9152bec005c5-41a94c956f92b83074bacc0b.mp3',
  },
  choice: {
    text: '先看题目，再点一个选项，最后按确认选择。',
    audioUrl: '/samples/instructions/d749470e95368d1d1e9ca490-af6fc10da210fc7181e725ae.mp3',
  },
  rest: {
    text: '可以先喝口水。准备好后，按继续，回到刚才的地方。',
    audioUrl: '/samples/instructions/ef1dd2dc78fd8fe42905c92e-d617ae33321dd8cff98a4322.mp3',
  },
  summary: {
    text: '看看你刚刚完成了什么。可以打开故事书，请成人帮你保存。',
    audioUrl: '/samples/instructions/0dfc4c2bd420b3530b4440ee-7b1650030b8fc6518dd3f001.mp3',
  },
  book: {
    text: '向下看完整的故事书。可以回到本课结果，或请成人帮你下载。',
    audioUrl: '/samples/instructions/b20135406aebbea41215939d-0667d02a2b15584a2725a0d8.mp3',
  },
  report: {
    text: '向下看本课练习报告。可以回到本课结果，或请成人帮你下载。',
    audioUrl: '/samples/instructions/0505e2b5a006d8a65f0d57fa-9f1649dd304c4aad646fb7c8.mp3',
  },
  default: {
    text: '请身边的成人陪你一起看。',
    audioUrl: '/samples/instructions/09eafecbcb32c34fbb27086c-15d2381939e7e2d946ff19b5.mp3',
  },
} as const;

export type InstructionTrack = (typeof INSTRUCTION_TRACKS)[keyof typeof INSTRUCTION_TRACKS];

export function instructionFor(stage: string, type?: string, done = false): InstructionTrack {
  switch (stage) {
    case 'choose':
    case 'cover':
    case 'listen':
    case 'rest':
    case 'summary':
    case 'book':
    case 'report':
      return INSTRUCTION_TRACKS[stage];
    case 'practice':
      if (done) return INSTRUCTION_TRACKS.done;
      if (type === 'match') return INSTRUCTION_TRACKS.match;
      if (type === 'cloze') return INSTRUCTION_TRACKS.cloze;
      return INSTRUCTION_TRACKS.choice;
    default:
      return INSTRUCTION_TRACKS.default;
  }
}
