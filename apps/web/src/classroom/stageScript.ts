import type { LessonData, LessonSentence } from '@telltale/contracts';
import { friends, pathOf } from './storyPath';
import { adventure, line, readingFocus } from './storyScenes';

type RoleLine = [string, LessonSentence];
// Attribute quoted lines only when both languages explicitly mark the speaker.
// Without a reliable speaker, give the group a reading role rather than guessing a character.
function roleFor(line: LessonSentence, role: string): RoleLine {
  const name = line.zh.match(
    /^([\p{Script=Han}]{1,5}?)(?:说道|说|问道|问|喊道|喊|答道|回答)?[：:]\s*[“"「]?/u,
  )?.[1];
  if (
    name &&
    /^(?:[A-Za-z]+(?: [A-Za-z]+){0,2})(?:\s*:|\s+(?:says?|asks?|replies|answers?|said|asked)[,:]\s*["“])/i.test(
      line.en,
    )
  ) {
    return [name, line];
  }
  return [role, line];
}
function performance(lesson: LessonData): RoleLine[] {
  const path = pathOf(lesson);
  const route = path?.route ?? 0;
  const count = path?.count ?? lesson.sentences.length;
  const first = lesson.sentences[0]!,
    last = lesson.sentences[count - 1]!;
  const pivot = path?.pivot ?? Math.floor(count / 2);
  const clue = lesson.sentences[pivot]!;
  const hero = friends[path?.friend ?? 0] ?? friends[0];
  const opening = adventure(lesson).clues[route];
  const high = lesson.gradeBand === '5-6';
  const low = lesson.gradeBand === '1-2';
  // The children voice a dramatization. Opening predictions stay outside
  // the printed fable, and the closing narrator always reads its actual end.
  switch (lesson.source === 'sample' ? lesson.sampleId : undefined) {
    case 'red-ball':
      return [
        [hero.zh, line('Where is my ball?', '我的球去哪儿了？')],
        ['伙伴', clue],
        ['线索员', line('Look! A red hat!', '看！一顶红帽子！')],
        ['旁白', line('Something round rolls by.', '一个圆圆的东西滚了过去。')],
        ['伙伴', line('Look under the bench!', '看看长椅下面！')],
        [hero.zh, line('Here it is! Thank you!', '找到啦！谢谢！')],
      ];
    case 'hare-tortoise':
      return [
        ['旁白', first],
        ['乌龟', line('Let’s have a race!', '我们比一比吧！')],
        ['解说员', opening],
        ['野兔', line('I can take a nap.', '我可以打个盹。')],
        ['乌龟', line('One step, then another!', '一步，再一步！')],
        ['野兔', line('Oh no! Where is the tortoise?', '糟了！乌龟去哪儿了？')],
        ['旁白', last],
      ];
    case 'lion-mouse':
      return [
        ['旁白', first],
        ['老鼠', line('Please let me go!', '请放我走吧！')],
        ['狮子', line('All right, little mouse.', '好吧，小老鼠。')],
        ['旁白', clue],
        ['狮子', line('Help! I cannot move!', '救命！我动不了啦！')],
        ['出谋人', opening],
        ['老鼠', line('My teeth can cut the rope!', '我的牙齿能咬断绳子！')],
        ['旁白', last],
      ];
    case 'crow-pitcher':
      return [
        ['旁白', first],
        ['乌鸦', line('I cannot reach the water.', '我够不着水。')],
        ['出谋人', opening],
        ['乌鸦', line('Let me try these stones.', '让我试试这些石子。')],
        ['石子', line('Plop! Down we go!', '扑通！我们沉下去啦！')],
        ['水滴', line('Up we go!', '我们升起来啦！')],
        ['旁白', last],
      ];
    case 'fox-grapes':
      return [
        ['旁白', first],
        ['狐狸', line('I want those grapes!', '我想吃那些葡萄！')],
        ['出谋人', opening],
        ['旁白', clue],
        ['狐狸', line('Those grapes are sour!', '那些葡萄是酸的！')],
        ['葡萄', line('How do you know?', '你怎么知道的？')],
        ['旁白', last],
      ];
  }
  const focus = readingFocus(lesson, pivot);
  const topic =
    lesson.source === 'sample'
      ? opening
      : line('Listen for “' + opening.en + '”!', '听到“' + opening.zh + '”时做个动作！');
  const script: RoleLine[] = [roleFor(first, '旁白'), ['领演人', topic]];
  const lead = Math.max(1, pivot - 1);
  if (lead < pivot) script.push(roleFor(lesson.sentences[lead]!, '动作员'));
  script.push(roleFor(clue, '讲述者'));
  if (high && focus)
    script.push([
      '采访员',
      line(
        'What changes after “' + focus.word + '”?',
        '“' + focus.meaning + '”出现后，发生了什么变化？',
      ),
    ]);
  if (!low && count - 2 > pivot) script.push(roleFor(lesson.sentences[count - 2]!, '接龙人'));
  script.push(roleFor(last, '旁白'));
  return script;
}

export function stageScript(
  lesson: LessonData,
  size: number,
  round: number,
  ending?: LessonSentence,
) {
  const script = performance(lesson);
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
