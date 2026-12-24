import type { LessonData, LessonSentence } from '@telltale/contracts';
import { friends, pathOf } from './storyPath';
import { line } from './storyScenes';

export function stageScript(
  lesson: LessonData,
  size: number,
  round: number,
  ending?: LessonSentence,
) {
  const path = pathOf(lesson);
  const hero = friends[path?.friend ?? 0] ?? friends[0];
  const count = path?.count ?? lesson.sentences.length;
  const first = lesson.sentences[0]!,
    last = lesson.sentences[count - 1]!;
  const clue = lesson.sentences[path?.pivot ?? 1]!;
  const high = lesson.gradeBand === '5-6';
  const script: [string, LessonSentence][] =
    lesson.sampleId === 'red-ball'
      ? [
          [hero.zh, line('Where is my ball?', '我的球去哪儿了？')],
          ['伙伴', clue],
          ['线索员', line('Look! A red hat!', '看！一顶红帽子！')],
          ['旁白', line('Something round rolls by.', '一个圆圆的东西滚了过去。')],
          ['伙伴', line('Look under the bench!', '看看长椅下面！')],
          [hero.zh, line('Here it is! Thank you!', '找到啦！谢谢！')],
        ]
      : [
          ['旁白', first],
          ['采访员', line('What did you see?', '你看见了什么？')],
          ['线索员', clue],
          [
            '伙伴',
            high
              ? line('What happened next, and why?', '接下来发生了什么？为什么呢？')
              : line('What happened next?', '后来呢？'),
          ],
          ['讲述者', last],
        ];
  if (ending) script.push(['编剧', ending]);
  const roles = [...new Set(script.map(([name]) => name))];
  const groups = Math.max(1, Math.ceil(size / 5));
  const members = Array.from({ length: size }, (_, i) => i + 1).filter(
    (i) => (i - 1) % groups === round % groups,
  );
  const turn = Math.floor(round / groups);
  return script.map(([name, text], i) => {
    const actor = roles.indexOf(name);
    const seat =
      size === 1 && actor % 2 === 1 ? '老师' : members[(actor + turn) % members.length] + ' 号';
    return { name, seat, text, final: Boolean(ending && i === script.length - 1) };
  });
}
