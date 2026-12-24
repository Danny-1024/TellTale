import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectStoryInput } from '@telltale/contracts';
import { SAMPLE_CATALOG, buildSampleLesson } from '../src/course/sampleCatalog';
import {
  combineLines,
  drawInspiration,
  prediction,
  prompts,
  storySeed,
  tally,
  teamRoles,
} from '../src/course/storyIdeas';

test('四篇经典各有冲突和猜想，全部书架分级后都能直接讲故事', () => {
  const questions = new Set<string>();
  for (const grade of ['1-2', '3-4', '5-6'] as const) {
    assert.equal(prompts[grade].length, 3);
    for (const sample of SAMPLE_CATALOG) {
      const book = buildSampleLesson(sample.id, grade);
      const original = JSON.stringify(book);
      const poll = prediction(book);
      assert.notEqual(poll.choices[0], poll.choices[1]);
      assert.ok(poll.choices.every((v) => v.trim().length));
      if (sample.theme === '经典故事') questions.add(poll.question);
      assert.equal(JSON.stringify(book), original);
    }
  }
  assert.equal(questions.size, 4);
});
test('新书的猜想来自它的标题与词卡。即便重复释义或沿用插图也不带出原书内容', () => {
  const book = buildSampleLesson('crow-pitcher');
  Object.assign(book, {
    title: '太空果园',
    source: 'custom',
    words: [{ meaning: '卫星' }, { meaning: '卫星' }, { meaning: '火箭' }],
  });
  const poll = prediction(book);
  assert.match(poll.question, /太空果园/);
  assert.deepEqual(poll.choices, ['卫星', '火箭']);
  book.words = [];
  assert.match(prediction(book).question, /太空果园/);
  assert.doesNotMatch(JSON.stringify(prediction(book)), /乌鸦|水瓶|红球/);
});
test('换一组会替换全部卡片。投票选的结局与输入的内容都能进入中文草稿', () => {
  for (const draw of [0, 0.2, 0.4, 0.55, 0.75, 0.99]) {
    const pick = drawInspiration(undefined, () => draw);
    const second = drawInspiration(pick, () => draw);
    assert.notEqual(second.hero, pick.hero);
    assert.notEqual(second.place, pick.place);
    assert.notEqual(second.surprise.event, pick.surprise.event);
    const result = tally([1, 0, 1], pick.surprise.endings);
    assert.equal(result.winner, 1);
    assert.ok(result.note.includes(pick.surprise.endings[1]));
    assert.deepEqual(result.votes, [1, 2]);
    const draft = storySeed(pick, result.winner);
    assert.ok(combineLines(draft).endsWith(pick.surprise.endings[1]));
    assert.equal(inspectStoryInput(combineLines(draft)).issue, null);
    draft[1] = '小鱼找不到朋友了';
    assert.match(combineLines(draft), /小鱼找不到朋友了。/);
  }
  assert.equal(combineLines([' 小鹿飞跑！', '', ' 到家了 ']), '小鹿飞跑！到家了。');
  assert.equal(
    inspectStoryInput(combineLines(['小鹿回到家了', '电话１００００００００００'])).issue?.code,
    'PERSONAL_INFORMATION',
  );
});
test('不投、平票、撤票后都不会编造多数选项，所有座位都有参与任务', () => {
  const seed = drawInspiration();
  const options = seed.surprise.endings;
  assert.equal(tally([], options).note, '');
  assert.equal(tally([0, 1], options).winner, undefined);
  assert.equal(tally([0], options).winner, 0);
  assert.ok(!combineLines(storySeed(seed)).includes(options[1]));
  for (const n of [1, 2, 3, 4, 5, 20]) {
    const team = teamRoles(n);
    assert.equal(team.length, n);
    assert.ok(team.every((item, i) => item.seat === i + 1 && item.task.length));
    ['讲开头', '接着讲', '想结局', '找线索', '演动作'].forEach((task, i) =>
      assert.ok(team[i % n]!.task.includes(task)),
    );
  }
});
