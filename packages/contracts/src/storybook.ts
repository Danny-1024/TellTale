import { englishWords } from './review-validation.js';
import { hasContactInformation, inspectStoryInput } from './story-input.js';

export interface StoryBook {
  title: string;
  titleZh: string;
  lines: { en: string; zh: string }[];
  /** line 是关联原句的下标，从 0 开始。 */
  words: { en: string; zh: string; example: string; line: number }[];
  focus: string[];
  culture?: { name: string; description: string; source: string };
}

// 本地拦截明显身份线索。不能仅靠规则判断生活细节是否可定位，仍需成人看过最终内容。
const identity =
  /姓名|我叫|我姓|名字[是叫]|身份证|学号|班主任|就读|学校|小学|中学|幼儿园|[一二三四五六七八九十\d]+班|住[在址]|[我他的她]家在|地址|门牌|小区|(?:[路街巷栋楼]|单元)[零一二三四五六七八九十百\d]+|[零一二三四五六七八九十百\d]+[号栋幢室]|电话|手机[号码]|微信|邮箱|联系[我方]|[零〇一幺二三四五六七八九]{7}|https?:|www\.|[<>@]/iu;
const identityEn =
  /\b(?:my name is|i live (?:at|in)|school|address|street|avenue|apartment|phone|wechat|e-?mail|call me)\b/iu;
function clean(value: unknown, label: string, limit: number) {
  if (typeof value !== 'string' || value.length > 2 * limit)
    throw new Error(`${label}请填写不超过${limit}个字符的文字。`);
  const text = value
    .normalize('NFC')
    .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  if (!text || [...text].length > limit || /\p{Cc}/u.test(text))
    throw new Error(`${label}不能为空或超过${limit}个字符。`);
  const normalized = text.normalize('NFKC');
  const compact = normalized.replace(/\s/gu, '');
  if (
    hasContactInformation(normalized) ||
    identity.test(compact) ||
    identityEn.test(normalized) ||
    /\d{7}/u.test(compact.replace(/[\p{P}\p{S}]/gu, ''))
  )
    throw new Error(`${label}可能包含身份、学校、地址或联系方式，请删除后重试。`);
  return text;
}

export function checkNarrative(text: string): string {
  const source = clean(text, '故事', 300);
  const { issue } = inspectStoryInput(source);
  if (issue) throw new Error(issue.message);
  return source;
}

function record(value: unknown, label: string, keys: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((key) => !keys.includes(key))
  )
    throw new Error(`${label}格式不正确，请检查内容。`);
  return value as Record<string, unknown>;
}

function chinese(value: unknown, label: string, limit: number) {
  const text = clean(value, label, limit);
  if (!/\p{Script=Han}/u.test(text)) throw new Error(`${label}需要填写中文。`);
  return text;
}

function english(value: unknown, label: string, limit: number) {
  const text = clean(value, label, 180).replace(/[’‘]/gu, "'");
  if (!/^[A-Za-z ,;:'"!?().-]+$/u.test(text) || !/[a-z]/iu.test(text))
    throw new Error(`${label}请使用英文和常用标点。`);
  if (/[.?!].*[A-Za-z]/u.test(text)) throw new Error(`${label}只填写一句英文。`);
  if (englishWords(text).length > limit) throw new Error(`${label}超过${limit}个英文词，请缩短。`);
  return text;
}

// 题目只从校验后的词卡生成，不接收模型或浏览器提交的答案。
export function validateBook(input: unknown, grade: number): StoryBook {
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) throw new Error('请选择一至六年级。');
  const limit = grade <= 2 ? 8 : grade <= 4 ? 12 : 16;
  const data = record(input, '绘本', ['title', 'titleZh', 'lines', 'words', 'focus', 'culture']);
  if (!Array.isArray(data.lines) || data.lines.length < 3 || data.lines.length > 5)
    throw new Error('故事需要3至5句中英对照的正文。');
  const lines = Array.from(data.lines, (item, i) => {
    const label = `第${i + 1}句`;
    const pair = record(item, label, ['en', 'zh']);
    return { en: english(pair.en, label, limit), zh: chinese(pair.zh, label, 100) };
  });
  if (!Array.isArray(data.words) || data.words.length !== 5) throw new Error('需要5张词卡。');
  const words = Array.from(data.words, (item, i) => {
    const label = `第${i + 1}张词卡`;
    const card = record(item, label, ['en', 'zh', 'example', 'line']);
    const en = clean(card.en, label, 32).replace(/[’‘]/gu, "'").toLowerCase();
    if (!/^[a-z]+(?:[-'][a-z]+)*$/u.test(en)) throw new Error(`${label}请输入一个英文单词。`);
    const line = card.line;
    const original = typeof line === 'number' && Number.isInteger(line) ? lines[line] : undefined;
    if (!original || typeof line !== 'number') throw new Error(`${label}请选择正文中的一句话。`);
    const example = english(card.example, label + '例句', limit);
    const tokens = (s: string): string[] => s.toLowerCase().match(/[a-z]+(?:[-'][a-z]+)*/gu) ?? [];
    if (tokens(original.en).filter((word) => word === en).length !== 1)
      throw new Error(`${label}的单词须在关联原句中完整出现一次，才能还原填空题。`);
    if (!tokens(example).includes(en)) throw new Error(`${label}的例句中缺少该单词。`);
    return { en, zh: chinese(card.zh, label + '释义', 24), example, line };
  });
  const targets = new Set(words.map((w) => w.en));
  if (targets.size !== 5) throw new Error('5个目标词不能重复，每个词只保留本课的一种词义。');
  const meanings = new Set(words.map((w) => w.zh.normalize('NFKC').replace(/[\s\p{P}]/gu, '')));
  if (meanings.size !== 5) throw new Error('5张词卡的中文释义不能重复，请确保配对答案唯一。');
  if (!Array.isArray(data.focus) || data.focus.length < 2 || data.focus.length > 3)
    throw new Error('请选择2至3个课堂重点词。');
  const focus = Array.from(data.focus, (v) =>
    clean(v, '重点词', 32).replace(/[’‘]/gu, "'").toLowerCase(),
  );
  if (new Set(focus).size !== focus.length || focus.some((w) => !targets.has(w)))
    throw new Error('重点词须从5个目标词中选择，不能重复。');
  const book: StoryBook = {
    title: english(data.title, '英文标题', limit),
    titleZh: chinese(data.titleZh, '中文标题', 40),
    lines,
    words,
    focus,
  };
  if (data.culture !== undefined) {
    const culture = record(data.culture, '文化卡', ['name', 'description', 'source']);
    book.culture = {
      name: chinese(culture.name, '文化卡名称', 30),
      description: chinese(culture.description, '文化卡说明', 120),
      source: clean(culture.source, '文化卡核实来源', 80),
    };
  }
  return book;
}

export function sampleBook(kind: 'cake' | 'bird'): StoryBook {
  if (kind === 'cake')
    return {
      title: 'Red Peach Cakes',
      titleZh: '我和奶奶做红桃粿',
      lines: [
        { en: 'Grandma and I make red peach cakes.', zh: '我和奶奶做红桃粿。' },
        { en: 'I use a wooden mold.', zh: '我用一个木头模具。' },
        { en: 'I press a pattern into the cake.', zh: '我在粿上压出花纹。' },
      ],
      words: [
        { en: 'grandma', zh: '奶奶', example: 'I cook with Grandma.', line: 0 },
        { en: 'wooden', zh: '木制的', example: 'I use a wooden spoon.', line: 1 },
        { en: 'mold', zh: '模具', example: 'The mold has a shape.', line: 1 },
        { en: 'press', zh: '按压', example: 'I press the dough.', line: 2 },
        { en: 'pattern', zh: '花纹', example: 'Can you see the pattern?', line: 2 },
      ],
      focus: ['wooden', 'press', 'pattern'],
      culture: {
        name: '红桃粿',
        description: '这个故事里的红桃粿用木模压出花纹。你见过哪些不同的花纹？',
        source: '本课示例讲述与原句',
      },
    };
  return {
    title: 'A Bird in the Tree',
    titleZh: '树上的小鸟',
    lines: [
      { en: 'A bird sits in a tree.', zh: '一只小鸟停在树上。' },
      { en: 'Green leaves wave in the wind.', zh: '绿叶在风中摇摆。' },
      { en: 'The bird begins to sing.', zh: '小鸟开始唱歌。' },
    ],
    words: [
      { en: 'bird', zh: '小鸟', example: 'A bird can fly.', line: 0 },
      { en: 'tree', zh: '树', example: 'I see a tall tree.', line: 0 },
      { en: 'leaves', zh: '树叶', example: 'The leaves are green.', line: 1 },
      { en: 'wind', zh: '风', example: 'I feel the wind.', line: 1 },
      { en: 'sing', zh: '唱歌', example: 'We sing together.', line: 2 },
    ],
    focus: ['bird', 'wind', 'sing'],
  };
}
