import { a4Pdf } from '../print/pdf';
import { paginate, wrap } from '../print/book';
export interface Personal {
  ref: string;
  source: 'test' | 'pilot';
  started: number;
  pre: string;
  post: string;
  delayed: string;
  due: boolean;
  words: { en: string; zh: string }[];
  story: null | { title: string; titleZh: string; lines: { en: string; zh: string }[] };
}
export const score = (v: string) => (/^[01]{5}$/.test(v) ? v.split('1').length - 1 : null);
export function change(pre: string, post: string) {
  const a = score(pre),
    b = score(post);
  return a === null || b === null ? '未配对 / N/A' : (b > a ? '+' : '') + String(b - a);
}
const label = (s: string) => (score(s) === null ? '—' : score(s) + ' / 5');
const entry = (c: string | undefined) =>
  c === 'a' ? '辅助' : c === '1' ? '✓' : c === '0' ? '○' : '—';

type Measure = (text: string, px: number) => number;
export function storySheets(story: NonNullable<Personal['story']>, measure: Measure) {
  const paragraph = (value: string, px: number) => {
    const rows = wrap(value, 1036, (s) => measure(s, px));
    const leading = Math.ceil(px * 1.36);
    return { rows, px, leading, height: leading * rows.length };
  };
  const pair = (first: ReturnType<typeof paragraph>, second: ReturnType<typeof paragraph>) => ({
    first,
    second,
    height: first.height + second.height + 46,
  });
  return paginate(
    [
      pair(paragraph(story.titleZh, 48), paragraph(story.title, 39)),
      ...story.lines.map((s) => pair(paragraph(s.en, 36), paragraph(s.zh, 30))),
    ],
    1370,
  );
}

export async function keepsake(data: Personal | null, message: string) {
  const w = 1240,
    h = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const ink = '#173f36',
    orange = '#a14519';
  const measure: Measure = (text, px) => {
    ctx.font = '600 ' + px + 'px "PingFang SC", sans-serif';
    return ctx.measureText(text).width;
  };
  const line = (text: string, y: number, px: number, x = 102, color = ink, limit = 1036) => {
    ctx.font = '600 ' + px + 'px "PingFang SC", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, limit);
  };
  const pages: Blob[] = [];
  const save = async () =>
    pages.push(
      await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error('无法生成 PDF'))), 'image/jpeg', 0.94),
      ),
    );
  const start = (title: string) => {
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38705f';
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 52, w - 104, h - 104);
    line('TellTale English', 133, 40);
    line(title, 133, 24, 760, orange, 372);
    const label =
      data?.source === 'test'
        ? '合成样张  /  SAMPLE'
        : data
          ? '仅交本人监护人  /  PRIVATE'
          : '通用参与纪念  /  PARTICIPATION';
    line(label, 1650, 24);
    if (data)
      line(
        data.ref +
          '  ·  ' +
          new Date(data.started).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }),
        1650,
        24,
        780,
        ink,
        335,
      );
  };
  if (data) {
    start('MY LEARNING RECORD');
    line('我的五个故事词', 237, 62);
    line('My five story words', 292, 38, 102, orange);
    line('目标词  /  Word', 367, 32);
    const delayed = data.due ? data.delayed : '';
    const stages = [data.pre, data.post, delayed];
    for (const [i, label] of ['前测 Pre', '后测 Post', '复测 Later'].entries())
      line(label, 367, 27, 636 + i * 171);
    for (const [i, word] of data.words.entries()) {
      const y = 390 + i * 148;
      ctx.fillStyle = i % 2 ? '#fffaf0' : '#e1ede4';
      ctx.fillRect(86, y, 1068, 144);
      const en = wrap(word.en, 510, (s) => measure(s, 29));
      const zh = wrap(word.zh, 510, (s) => measure(s, 24));
      const top = y + (144 - en.length * 35 - zh.length * 30) / 2;
      en.forEach((s, n) => line(s, top + 28 + n * 35, 29));
      zh.forEach((s, n) => line(s, top + en.length * 35 + 24 + n * 30, 24, 102, '#375d4e'));
      for (const [j, stage] of stages.entries()) line(entry(stage[i]), y + 85, 34, 663 + j * 171);
    }
    line('独立答对 / Correct', 1185, 30);
    for (const [i, s] of stages.entries())
      line(i === 2 && !data.due ? '未到期' : label(s), 1185, 32, 636 + i * 171);
    line('即时变化  /  Change from pre to post', 1287, 36);
    line(change(data.pre, data.post), 1287, 34, 812, orange, 305);
    line('延迟变化  /  Change from pre to retest', 1367, 36);
    line(change(data.pre, delayed), 1367, 34, 812, orange, 305);
    line(
      '✓ 答对 Correct     ○ 待练习 Try again     辅助 With help     — 缺测或未记录 Missing',
      1460,
      26,
    );
    line('仅对比五项均独立作答的阶段。  Only complete, independent sets are compared.', 1510, 25);
    line('本课观察仅供陪伴学习。  One lesson cannot determine ability.', 1560, 25);
    await save();
    if (data.story) {
      const sheets = storySheets(data.story, measure);
      for (const [page, blocks] of sheets.entries()) {
        start(`MY STORY   ·   ${page + 1} / ${sheets.length}`);
        let y = 212;
        for (const [index, block] of blocks.entries()) {
          const heading = page === 0 && index === 0;
          for (const part of [block.first, block.second]) {
            const color = part === block.first ? ink : heading ? orange : '#375d4e';
            for (const row of part.rows) {
              line(row, y + part.px, part.px, 102, color);
              y += part.leading;
            }
            y += part === block.first ? 8 : 38;
          }
        }
        await save();
      }
    }
  }
  start('A STORY TO REMEMBER');
  ctx.fillStyle = '#f5c76b';
  ctx.beginPath();
  ctx.arc(620, 442, 159, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.fillRect(499, 386, 115, 125);
  ctx.fillRect(626, 386, 115, 125);
  ctx.textAlign = 'center';
  line('我的故事纪念页', 783, 76, 620);
  line('Story Club Certificate', 874, 54, 620, orange);
  line(data ? data.ref : '每一位参与故事的伙伴', 1015, 45, 620);
  line('感谢你和伙伴一起读故事。', 1135, 36, 620);
  line('Thank you for sharing story time with us.', 1198, 31, 620);
  line('志愿者寄语  /  A note from your volunteer', 1370, 30, 620, orange);
  line(message, 1468, 40, 620);
  ctx.textAlign = 'left';
  await save();
  return a4Pdf(pages, w, h);
}
