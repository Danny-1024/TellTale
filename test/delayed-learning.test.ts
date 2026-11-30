import assert from 'node:assert/strict';
import test from 'node:test';
import type { LearningRecord } from '@telltale/contracts/family';
import { delayedEvidence, guidance, type ApprovedEvidence } from '../apps/worker/src/learning.ts';

// 用显式的服务端证据时间测试 24 小时临界值，不改设备时钟，也不把它当作真实跨日验收。
test('延迟独立证据必须同时满足同儿童、同词义、新故事、新题和24小时间隔', () => {
  const key = 'ball|球';
  const at = (ms: number) => new Date(1800000000000 + ms).toISOString();
  const make = (elapsed: number): LearningRecord => ({
    id: crypto.randomUUID(),
    courseId: crypto.randomUUID(),
    contentVersionId: crypto.randomUUID(),
    familyId: 'f',
    childId: 'a',
    schemaVersion: 1,
    status: 'completed',
    startedAt: at(elapsed),
    finishedAt: at(elapsed),
    attempts: [],
    wordEvidence: [
      {
        wordKey: key,
        word: 'ball',
        firstSeenAt: at(elapsed),
        lastSeenAt: at(elapsed),
        independentCount: 1,
        supportedCount: 0,
        status: 'independent',
      },
    ],
  });
  const before = make(0),
    after = make(86400000);
  const detail = (storyHash: string, question: string) =>
    ({ storyHash, questionHashes: { [key]: [question] } }) as ApprovedEvidence;
  const check = (other: LearningRecord, story = 'next', question = 'next') =>
    delayedEvidence(before, detail('prior', 'prior'), other, detail(story, question), key);
  assert(check(after));
  assert(!check(make(86399999)));
  for (const change of [
    { childId: 'b' },
    { familyId: 'b' },
    { courseId: before.courseId },
    { contentVersionId: before.contentVersionId },
  ])
    assert(!check({ ...after, ...change }));
  assert(!check(after, 'prior'));
  assert(!check(after, 'next', 'prior'));
  after.wordEvidence[0]!.independentCount = 0;
  assert(!check(after));
});

test('没有作答的记录只显示一般建议，提示、休息和独立完成使用不同理由', () => {
  assert.deepEqual(guidance([], [], false).reasonCodes, ['insufficient_evidence']);
  assert.equal(guidance([{ word: 'ball', status: 'unpracticed' }], [], false).kind, 'general');
  assert.equal(guidance([], [{ kind: 'adultHelp' }], false).kind, 'replay');
  assert.equal(guidance([], [{ kind: 'rest' }], false).kind, 'general');
  assert.equal(guidance([], [], true).kind, 'independent');
  assert.equal(guidance([{ word: 'ball', status: 'retry' }], [], false).kind, 'word-practice');
});
