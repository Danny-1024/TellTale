import type { ImpactRow } from '@telltale/contracts';

export const reasons = ['缺席', '拒答', '辅助', '设备故障', '其他', '未记录'];
export const stages = { pre: '前测', post: '后测', delayed: '复测' } as const;
export const stageKeys = Object.keys(stages) as (keyof typeof stages)[];
export const observed = ['主动讲述', '主动跟读', '参与游戏', '愿意再来'];
export const choices = { unknown: '未观察', yes: '是', no: '否', declined: '不愿回答' };

// 打乱的纸卡可用「题序=作答」录入。转换到原词序后才允许提交。
export function canonical(raw: string) {
  const text = raw.trim().normalize('NFKC').toLowerCase();
  if (!text) return '';
  const match = /^(?:([1-5]{5})=)?([10am]{5})$/.exec(text);
  if (!match) throw new Error('请填 5 位作答，只用 1、0、a 或 m。');
  const order = match[1] ?? '12345';
  if (new Set(order).size !== 5) throw new Error('题序须包含 1 到 5，且不能重复。');
  return Array.from('12345', (digit) => match[2]![order.indexOf(digit)]).join('');
}

export function scoreHint(raw: string) {
  if (!raw.trim()) return '未录入';
  try {
    const key = canonical(raw);
    if (/[am]/.test(key)) return '非完整独立作答';
    const result = key.replaceAll('0', '').length + ' / 5';
    return raw.normalize('NFKC').includes('=') ? key + ' · ' + result : result;
  } catch {
    return '请核对格式';
  }
}

export function importRows(input: string, rows: ImpactRow[]) {
  const seen = new Set<string>();
  const draft = rows.map((row) => ({ ...row }));
  input.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    try {
      // 表格复制时空单元格也占一列，不能把后测移到前测。
      const values = line.includes('\t')
        ? line.split('\t').map((v) => v.trim())
        : line.trim().split(/\s+/);
      const ref = values[0]!;
      const row = draft.find((r) => r.ref === ref);
      if (!row) throw new Error('该编号不在本课授权名单中。');
      if (seen.has(ref)) throw new Error('同一编号不能重复出现。');
      if (values.length < 3 || values.length > 5)
        throw new Error('请按编号、前测、后测、复测、原因的顺序填写。');
      seen.add(ref);
      for (const [index, stage] of stageKeys.entries()) {
        const answer = values[index + 1];
        if (!answer || answer === '-') continue;
        if (stage === 'delayed' && !row.due) throw new Error('复测未到期。');
        row[stage] = canonical(answer);
      }
      if (values[4] && !reasons.includes(values[4])) throw new Error('请使用列表中的原因。');
      if (values[4]) row.reason = values[4];
      if (!/[am]/i.test((row.pre + row.post + row.delayed).normalize('NFKC'))) row.reason = '';
    } catch (error) {
      throw new Error('第 ' + (i + 1) + ' 行 · ' + (error as Error).message, { cause: error });
    }
  });
  if (!seen.size) throw new Error('请先粘贴纸表数据。');
  return draft;
}

export function writableRows(rows: ImpactRow[]) {
  return rows.map((row, i) => {
    try {
      const { ref, role, order } = row;
      const pre = canonical(row.pre),
        post = canonical(row.post),
        delayed = canonical(row.delayed);
      if (delayed && !row.due) throw new Error('复测未到期。');
      const followId = delayed ? row.followId : '';
      if (
        delayed &&
        (followId || delayed !== 'mmmmm') &&
        !row.options.some((option) => option.sessionId === followId)
      )
        throw new Error('请选择复习前完成复测的下一次课。');
      const partial = /[am]/.test(pre + post + delayed);
      if (partial && !reasons.includes(row.reason)) throw new Error('请注明辅助或缺测原因。');
      return { ref, role, order, pre, post, delayed, reason: partial ? row.reason : '', followId };
    } catch (error) {
      throw new Error('第 ' + (i + 1) + ' 张卡 · ' + (error as Error).message, { cause: error });
    }
  });
}
