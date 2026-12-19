import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  sampleBook,
  type OrgMember,
  type OrgSession,
  type OrgPlan,
} from '../packages/contracts/src/index.ts';
import { speechUsage } from '../apps/worker/src/speech.ts';
import { OrgBooks } from '../apps/worker/src/org-books.ts';
import { OrgBudget } from '../apps/worker/src/org-budget.ts';
import { HttpError } from '../apps/worker/src/security.ts';

const member: OrgMember = {
  orgId: 'book-org',
  groupId: 'group-a',
  memberId: 'volunteer-a',
  role: 'volunteer',
};
const narrative = {
  text: '我和奶奶做红桃粿。我用木头模具压出花纹。',
  entry: 'life',
  consent: true,
};
const approval = { book: sampleBook('cake'), entry: 'life', consent: true, pretest: true };

test('语音额度按 UTC 日预扣并严格封顶，跨日与无效扣减', (t) => {
  const { sql } = classroom(t);
  sql.exec('CREATE TABLE quota (key TEXT PRIMARY KEY, used INTEGER, expires INTEGER)');
  const start = Date.UTC(2026, 11, 27);
  assert.equal(speechUsage(sql, 7953, start).remaining, 47);
  assert.equal(speechUsage(sql, 48, start + 1).granted, false);
  assert.equal(speechUsage(sql, 47, start + 2).remaining, 0);
  assert.equal(speechUsage(sql, 1, start + 3).granted, false);
  assert.throws(() => speechUsage(sql, -1, start + 4));
  assert.equal(speechUsage(sql, 1, start + 86400000).remaining, 7999);
  assert.equal(speechUsage(sql, 1, start + 2 * 86400000 - 1).granted, false);
});

test('Workers AI 逐句生成不依赖付费开关，失败后可重试，同版复听不重复扣费', async (t) => {
  const { env, run, budget, fetch, used } = classroom(t);
  budget.setEnabled(member.orgId, false, 1);
  let calls = 0;
  const charges: number[] = [];
  Object.assign(env, {
    SPEECH_PROVIDER: 'workers-ai',
    AI: {
      run: async (model: string, input: { text: string; encoding: string }) => {
        assert.equal(model, '@cf/deepgram/aura-1');
        assert.equal(input.text, approval.book.lines[0]!.en);
        assert.equal(input.encoding, 'mp3');
        calls++;
        if (calls === 1) return new Response('quota', { status: 429 });
        return new Response(Uint8Array.from([255, 251, 144, ...Array(600).fill(1)]));
      },
    },
    QUOTAS: {
      getByName: (name: string) => {
        assert.equal(name, 'speech-neurons-v1');
        return {
          reserveSpeech: async (n: number) => {
            charges.push(n);
            return { granted: true, resetAt: Date.now() + 100000 };
          },
        };
      },
    },
  });
  await run('book-approve', approval);
  const play = () => run('book-voice', { index: 0, consent: true }, 1);
  await assert.rejects(play(), errorCode('SPEECH_UNAVAILABLE'));
  assert('audio' in (await play()));
  await assert.rejects(play(), errorCode('MEDIA_EXISTS'));
  assert.equal(calls, 2);
  assert.deepEqual(charges, Array(2).fill(Math.ceil(approval.book.lines[0]!.en.length * 1.364)));
  assert.equal(used(), 0);
  assert.equal(fetch.mock.callCount(), 0);
});
const errorCode = (code: string) => (error: unknown) =>
  error instanceof HttpError && error.code === code;
const textReply = (result: unknown) =>
  Response.json({
    id: 'local-reply',
    usage: { total_tokens: 123 },
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(result) } }],
  });

// 在任何操作之前替换 fetch，模拟服务响应，不连接模型或生产库。
function classroom(t: test.TestContext) {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('offline');
  });
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sql = {
    exec(statement: string, ...values: (string | number | null)[]) {
      const rows = db.prepare(statement).all(...values);
      return {
        toArray: () => rows,
        one: () => {
          assert.equal(rows.length, 1);
          return rows[0];
        },
      };
    },
  } as unknown as SqlStorage;
  const env = {
    ORG_BUDGET_STAGE: 'development',
    ORG_STORY_PRICE_FEN: '5',
    ORG_IMAGE_PRICE_FEN: '10',
    ORG_VOICE_PRICE_FEN: '2',
    DEEPSEEK_API_KEY: 'isolated',
    OPENAI_SPEECH_API_KEY: 'isolated',
    OPENAI_API_KEY: 'isolated',
  };
  const books = new OrgBooks(sql, env);
  const budget = new OrgBudget(sql, 'development', true);
  budget.setEnabled(member.orgId, true, 0);
  const lesson: OrgPlan = {
    planId: crypto.randomUUID(),
    version: 1,
    groupId: member.groupId,
    grade: 2,
    theme: '点心',
    size: 4,
    minutes: 25,
    level: '英语起步',
    source: 'preset',
    steps: [],
  };
  const session: OrgSession = {
    sessionId: crypto.randomUUID(),
    activityId: 'winter',
    groupId: member.groupId,
    planId: lesson.planId,
    planVersion: lesson.version,
    size: lesson.size,
    minutes: lesson.minutes,
    phase: 'prepared',
    version: 1,
    turn: 0,
    elapsedMs: 0,
    runningSince: null,
  };
  let revoked = false;
  const run = (
    action: string,
    input: object = {},
    version = 0,
    operation: string = crypto.randomUUID(),
  ) =>
    books.execute(
      action,
      { sessionId: session.sessionId, ...input },
      member,
      operation,
      version,
      (id) => {
        if (revoked || id !== session.sessionId)
          throw new HttpError(403, 'DENIED', '无权查看该课次。');
        return { ...session };
      },
      (id) => {
        assert.equal(id, lesson.planId);
        return { ...lesson };
      },
    );
  return {
    run,
    env,
    lesson,
    session,
    books,
    sql,
    budget,
    fetch,
    revoke: () => {
      revoked = true;
    },
    used: () => budget.summary(member.orgId).usedFen,
    entries: () => budget.entries(member.orgId),
  };
}

test('未同意、身份残留、未知价格、开关关闭或余额不足以同时生成和审核时均零调用', async (t) => {
  const { run, env, fetch, budget, used } = classroom(t);
  await assert.rejects(run('book-generate', { ...narrative, consent: false }), {
    name: 'ZodError',
  });
  await assert.rejects(
    run('book-generate', { ...narrative, text: '我在测试小学上学。' }),
    errorCode('BOOK_INVALID'),
  );
  for (const price of ['', '0', '1.5', '4', '3000']) {
    env.ORG_STORY_PRICE_FEN = price;
    await assert.rejects(run('book-generate', narrative), errorCode('BOOK_OFFLINE'));
  }
  env.ORG_STORY_PRICE_FEN = '5';
  env.DEEPSEEK_API_KEY = '  ';
  await assert.rejects(run('book-generate', narrative), errorCode('BOOK_OFFLINE'));
  env.DEEPSEEK_API_KEY = 'isolated';
  budget.setEnabled(member.orgId, false, 1);
  await assert.rejects(run('book-generate', narrative), errorCode('BOOK_OFFLINE'));
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(used(), 0);
});

test('三档模拟生成和审核各计一笔，发送最少字段，未经成人确认不得展示', async (t) => {
  const { run, lesson, fetch, used, entries } = classroom(t);
  const bodies: string[] = [];
  fetch.mock.mockImplementation(async (_: string, init: RequestInit) => {
    bodies.push(String(init.body));
    return textReply(bodies.length % 2 ? approval.book : { safe: true });
  });
  for (const [grade, limit] of [
    [2, 8],
    [4, 12],
    [6, 16],
  ] as const) {
    lesson.grade = grade;
    const op = crypto.randomUUID();
    assert.deepEqual(await run('book-generate', narrative, 0, op), {
      book: approval.book,
      checked: true,
    });
    const body = JSON.parse(bodies.at(-2)!);
    assert(body.messages[0].content.includes(String(limit)));
    assert.deepEqual(JSON.parse(body.messages[1].content), {
      text: narrative.text,
      entry: 'life',
      grade,
      size: 4,
      level: '英语起步',
      minutes: 25,
    });
    assert.deepEqual(JSON.parse(JSON.parse(bodies.at(-1)!).messages[1].content), {
      text: narrative.text,
      book: approval.book,
    });
    await assert.rejects(run('book-generate', narrative, 0, op), errorCode('BOOK_OFFLINE'));
  }
  assert.equal(fetch.mock.callCount(), 6);
  assert.equal(used(), 30);
  assert(entries().every((row) => row.units === 123 && row.unit === '词元'));
  assert.equal(entries().filter((e) => e.service === 'story' && e.state === 'estimated').length, 3);
  assert.equal(
    entries().filter((e) => e.service === 'safety' && e.state === 'estimated').length,
    3,
  );
  assert(!JSON.stringify(entries()).includes(narrative.text));
  assert.deepEqual(await run('book'), { version: 0, entry: null, book: null });
});

test('模型返回越级内容提前取消审核，审核否决也不保存', async (t) => {
  const { run, fetch, used } = classroom(t);
  const invalid = sampleBook('cake');
  invalid.lines[0]!.en = 'Grandma and I make red peach cakes together today.';
  fetch.mock.mockImplementationOnce(async () => textReply(invalid));
  await assert.rejects(run('book-generate', narrative), errorCode('BOOK_INVALID'));
  assert.equal(used(), 5);
  fetch.mock.mockImplementationOnce(async () => textReply(approval.book));
  fetch.mock.mockImplementationOnce(async () => textReply({ safe: false }), 2);
  await assert.rejects(run('book-generate', narrative), errorCode('BOOK_PROVIDER'));
  assert.equal(fetch.mock.callCount(), 3);
  assert.equal(used(), 15);
  assert.deepEqual(await run('book'), { version: 0, entry: null, book: null });
});

test('审核途中撤职或确认其他版本，迟到结果不得用于该课堂', async (t) => {
  for (const revoke of [false, true]) {
    const instance = classroom(t);
    const { run, fetch } = instance;
    let calls = 0;
    fetch.mock.mockImplementation(async () => {
      if (++calls === 1) return textReply(approval.book);
      if (revoke) instance.revoke();
      else await run('book-approve', { ...approval, book: sampleBook('bird') });
      return textReply({ safe: true });
    });
    await assert.rejects(
      run('book-generate', narrative),
      errorCode(revoke ? 'DENIED' : 'BOOK_STALE'),
    );
    assert.equal(calls, 2);
    if (!revoke)
      assert.deepEqual(await run('book'), { version: 1, entry: 'life', book: sampleBook('bird') });
    fetch.mock.restore();
  }
});

test('确认需前测，重复确认幂等，修改后原版音频作废，开课锁定，清理后不可读', async (t) => {
  const { run, session, books, fetch } = classroom(t);
  await assert.rejects(run('book-approve', { ...approval, pretest: false }), { name: 'ZodError' });
  const saved = await run('book-approve', approval, 0, 'approve-a');
  assert.deepEqual(await run('book-approve', approval, 0, 'approve-a'), saved);
  await assert.rejects(
    run('book-approve', { ...approval, entry: 'picture' }, 0, 'approve-a'),
    errorCode('BOOK_STALE'),
  );
  assert.deepEqual(await run('book-reset', {}, 1), { book: null, entry: null, version: 2 });
  await run('book-approve', { ...approval, book: sampleBook('bird') }, 2);
  await assert.rejects(run('book-voice', { index: 0, consent: true }, 1), errorCode('BOOK_STALE'));
  session.phase = 'learning';
  await assert.rejects(run('book-reset', {}, 3), errorCode('BOOK_LOCKED'));
  await assert.rejects(run('book', { sessionId: crypto.randomUUID() }), errorCode('DENIED'));
  books.clear(session.sessionId);
  assert.deepEqual(await run('book'), { book: null, entry: null, version: 0 });
  session.phase = 'cleaned';
  await assert.rejects(run('book'), errorCode('BOOK_CLOSED'));
  assert.equal(fetch.mock.callCount(), 0);
});

test('同意后才发送合成 WAV，转写仅返给成人整理，台账不含原文与录音', async (t) => {
  const { run, fetch, used, entries } = classroom(t);
  const wav = Buffer.alloc(32044);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(32000, 40);
  const audio = wav.toString('base64');
  const payload = { audio, duration: 1000, consent: true };
  await assert.rejects(run('book-asr', { ...payload, consent: false }), { name: 'ZodError' });
  assert.equal(fetch.mock.callCount(), 0);
  fetch.mock.mockImplementation(async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.openai.com/v1/audio/transcriptions');
    const file = (init.body as FormData).get('file') as File;
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), wav);
    return Response.json(
      { text: narrative.text },
      { headers: { 'x-request-id': 'asr-simulated' } },
    );
  });
  assert.deepEqual(await run('book-asr', payload), { text: narrative.text });
  assert.deepEqual(await run('book'), { book: null, entry: null, version: 0 });
  const log = JSON.stringify(entries());
  assert(log.includes('asr-simulated'));
  assert.equal(entries()[0]?.units, 1000);
  assert.equal(entries()[0]?.unit, '毫秒');
  assert(!log.includes(narrative.text) && !log.includes(audio.slice(0, 40)));
  assert.equal(used(), 2);
});

test('未批准不合成语音，转写拒绝无许可或错误录音，语音故障保留已确认文本供带读', async (t) => {
  const { run, fetch, used } = classroom(t);
  await assert.rejects(run('book-voice', { index: 0, consent: true }), errorCode('BOOK_REQUIRED'));
  await assert.rejects(run('book-asr', { duration: 1000, audio: 'AAAA', consent: false }), {
    name: 'ZodError',
  });
  await assert.rejects(
    run('book-asr', { duration: 1000, audio: 'AAAA', consent: true }),
    errorCode('WAV'),
  );
  const approved = await run('book-approve', approval);
  await assert.rejects(run('book-voice', { index: 3, consent: true }, 1), { name: 'ZodError' });
  await assert.rejects(
    run('book-voice', { index: 0, consent: true }, 1),
    errorCode('BOOK_PROVIDER'),
  );
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(used(), 2);
  assert.deepEqual(await run('book'), approved);
});

test('模拟朗读响应经过实际编码，同课同版同句再次请求不重复计费，台账仅记字符数', async (t) => {
  const { run, fetch, entries, used } = classroom(t);
  await run('book-approve', approval);
  const transcript = approval.book.lines[0]!.en;
  const socket = Object.assign(new EventTarget(), {
    readyState: 1,
    accept() {},
    close() {
      this.readyState = 3;
    },
    send(input: string) {
      assert.equal(JSON.parse(input).response.input[0].content[0].text, transcript);
      const samples = Int16Array.from({ length: 12000 }, (_, i) =>
        Math.round(10000 * Math.sin(i / 12)),
      );
      const emit = (event: unknown) =>
        socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(event) }));
      emit({
        type: 'response.output_audio.delta',
        delta: Buffer.from(samples.buffer).toString('base64'),
      });
      emit({ type: 'response.output_audio.done' });
      emit({ type: 'response.output_audio_transcript.done', transcript });
      emit({ type: 'response.done', response: { id: 'tts-simulated', status: 'completed' } });
    },
  });
  fetch.mock.mockImplementation(
    async () => ({ status: 101, webSocket: socket }) as unknown as Response,
  );
  const play = () => run('book-voice', { index: 0, consent: true }, 1);
  const reply = await play();
  assert('audio' in reply && Buffer.from(reply.audio, 'base64').length > 512);
  await assert.rejects(play(), errorCode('MEDIA_EXISTS'));
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(used(), 2);
  const charge = entries().find((row) => row.requestId === 'tts-simulated');
  assert.equal(charge?.units, transcript.length);
  assert.equal(charge?.unit, '字符');
  assert(!JSON.stringify(entries()).includes(transcript));
});

test('精美图限于课后，达到90%不发新请求，不多扣审核预留', async (t) => {
  const { run, budget, fetch, session, used } = classroom(t);
  await run('book-approve', approval);
  const deluxe = { index: 0, consent: true };
  await assert.rejects(run('book-image', deluxe, 1), errorCode('BOOK_STALE'));
  session.phase = 'closed';
  assert(
    budget.reserve({
      orgId: member.orgId,
      classId: session.sessionId,
      operationId: 'previous',
      attempt: 1,
      service: 'voice',
      model: 'local',
      estimateFen: 4500,
    }),
  );
  await assert.rejects(run('book-image', deluxe, 1), errorCode('BOOK_OFFLINE'));
  assert.equal(used(), 4500);
  assert.equal(fetch.mock.callCount(), 0);
});

function imageReply() {
  const { encode } = createRequire(new URL('../apps/worker/package.json', import.meta.url))(
    'fast-png',
  );
  const png = encode({
    width: 1024,
    height: 1024,
    channels: 3,
    data: new Uint8Array(1024 * 1024 * 3).fill(128),
  });
  return Response.json({ data: [{ b64_json: Buffer.from(png).toString('base64') }] });
}

test('图片服务错误只暴露固定分类，未发送的审核退回，生成待查且不自动重试', async (t) => {
  for (const [status, reason, expected] of [
    [400, 'invalid_request_error', 'BOOK_IMAGE_REQUEST'],
    [400, 'billing_hard_limit_reached', 'BOOK_IMAGE_QUOTA'],
    [401, 'invalid_api_key', 'BOOK_IMAGE_AUTH'],
    [403, 'permission_denied', 'BOOK_IMAGE_PERMISSION'],
    [404, 'model_not_found', 'BOOK_IMAGE_MODEL'],
    [429, 'insufficient_quota', 'BOOK_IMAGE_QUOTA'],
    [429, 'rate_limit_exceeded', 'BOOK_IMAGE_RATE_LIMIT'],
    [400, 'content_policy_violation', 'BOOK_PROVIDER'],
    [403, 'private_fixture', 'BOOK_IMAGE_PERMISSION'],
    [408, '', 'BOOK_IMAGE_TIMEOUT'],
    [503, '', 'BOOK_IMAGE_UNAVAILABLE'],
    [200, '', 'BOOK_IMAGE_RESPONSE'],
    [418, 'private_fixture', 'BOOK_PROVIDER'],
  ] as const) {
    await t.test(status + ' ' + reason, async (sub) => {
      const { run, fetch, entries, used } = classroom(sub);
      const approved = await run('book-approve', approval);
      fetch.mock.mockImplementation(async (_: string, init: RequestInit) =>
        Response.json(
          { error: { code: reason, message: 'private_fixture isolated ' + init.body } },
          { status, headers: { 'Retry-After': '1' } },
        ),
      );
      await assert.rejects(run('book-image', { index: -1, consent: true }, 1), (error: unknown) => {
        assert(error instanceof HttpError);
        assert.equal(error.status, 502);
        assert.equal(error.code, expected);
        assert(!error.cause);
        assert.doesNotMatch(error.message, /private_fixture|isolated|prompt|OPENAI_/);
        assert.match(error.message, /不展示/);
        return true;
      });
      assert.equal(fetch.mock.callCount(), 1);
      assert.equal(entries().find((row) => row.service === 'image')?.state, 'uncertain');
      assert.equal(entries().find((row) => row.service === 'safety')?.state, 'cancelled');
      assert.equal(used(), 10);
      assert.deepEqual(await run('book'), approved);
    });
  }
});

test('供应商连接中断的底层异常不传给页面，也不释放不确定费用', async (t) => {
  const { run, fetch, entries, used } = classroom(t);
  await run('book-approve', approval);
  fetch.mock.mockImplementation(async () => {
    throw new TypeError('network private_fixture');
  });
  await assert.rejects(run('book-image', { index: -1, consent: true }, 1), (error: unknown) => {
    assert(error instanceof HttpError);
    assert.equal(error.code, 'BOOK_IMAGE_CONNECTION');
    assert.doesNotMatch(error.message, /private_fixture/);
    assert(!error.cause);
    return true;
  });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(entries().find((row) => row.service === 'image')?.state, 'uncertain');
  assert.equal(used(), 10);
});

test('图片审核请求被限流时生成留回执、审核待查，拒绝返回候选图或重复申请', async (t) => {
  const { run, fetch, entries, used } = classroom(t);
  const approved = await run('book-approve', approval);
  fetch.mock.mockImplementation(async (url: string) =>
    url.endsWith('/generations')
      ? imageReply()
      : Response.json({ error: { code: 'rate_limit_exceeded' } }, { status: 429 }),
  );
  const cover = () => run('book-image', { index: -1, consent: true }, 1);
  await assert.rejects(cover(), errorCode('BOOK_IMAGE_RATE_LIMIT'));
  assert.equal(entries().find((row) => row.service === 'image')?.state, 'estimated');
  assert.equal(entries().find((row) => row.service === 'safety')?.state, 'uncertain');
  await assert.rejects(cover(), errorCode('MEDIA_EXISTS'));
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(used(), 20);
  assert.deepEqual(await run('book'), approved);
});

test('图片生成期间停用付费，审核不再发出，退回未发送的预留，保留已发出的账和安全素材', async (t) => {
  const { run, fetch, budget, entries, used } = classroom(t);
  const approved = await run('book-approve', approval);
  fetch.mock.mockImplementation(async () => {
    budget.setEnabled(member.orgId, false, 1);
    return imageReply();
  });
  await assert.rejects(
    run('book-image', { index: -1, consent: true }, 1),
    errorCode('BOOK_OFFLINE'),
  );
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(entries().find((row) => row.service === 'image')?.state, 'estimated');
  assert.equal(entries().find((row) => row.service === 'safety')?.state, 'cancelled');
  assert.equal(used(), 10);
  assert.deepEqual(await run('book'), approved);
});

test('图片审核通过也要复核课次版本，迟到图片不能覆盖改后的文本', async (t) => {
  const { run, fetch, used } = classroom(t);
  await run('book-approve', approval);
  fetch.mock.mockImplementation(async (url: string) => {
    if (url.endsWith('/generations')) return imageReply();
    await run('book-reset', {}, 1);
    return Response.json({ id: 'late', model: 'local', results: [{ flagged: false }] });
  });
  await assert.rejects(run('book-image', { index: -1, consent: true }, 1), errorCode('BOOK_STALE'));
  assert.equal(used(), 20);
  assert.deepEqual(await run('book'), { book: null, entry: null, version: 2 });
});

test('模拟课后三张图分别送审，中间一页失败不影响首末两页，按六笔请求预估', async (t) => {
  const { run, session, fetch, used, entries } = classroom(t);
  await run('book-approve', approval);
  session.phase = 'closed';
  let page = 0;
  fetch.mock.mockImplementation(async (url: string) => {
    if (url.endsWith('/generations')) return imageReply();
    page++;
    return Response.json({
      id: 'review-' + page,
      model: 'local',
      results: [{ flagged: page === 2 }],
    });
  });
  const generate = (index: number) => run('book-image', { index, consent: true }, 1);
  const first = await generate(0);
  assert('image' in first && first.image.startsWith('iVBOR'));
  await assert.rejects(generate(1), errorCode('BOOK_PROVIDER'));
  const last = await generate(2);
  assert('image' in last && last.image.startsWith('iVBOR'));
  assert.equal(fetch.mock.callCount(), 6);
  assert.equal(used(), 60);
  assert.equal(entries().filter((e) => e.service === 'deluxe').length, 3);
  assert.equal(entries().filter((e) => e.service === 'safety').length, 3);
  assert(entries().every((row) => row.units === 1 && row.unit === '张'));
  assert.equal(entries().find((row) => row.requestId === 'review-2')?.state, 'estimated');
  await assert.rejects(generate(0), errorCode('MEDIA_EXISTS'));
  assert.equal(fetch.mock.callCount(), 6);
  assert.equal(used(), 60);
});

test('合成纯色图片经真实像素处理，模拟审核拒绝或超时均不向页面返回图片', async (t) => {
  const { run, fetch, session } = classroom(t);
  const approved = await run('book-approve', approval);
  const image = { index: -1, consent: true };
  await assert.rejects(run('book-image', { ...image, consent: false }, 1), { name: 'ZodError' });
  assert.equal(fetch.mock.callCount(), 0);
  const urls: string[] = [];
  fetch.mock.mockImplementation(async (url: string) => {
    urls.push(url);
    if (url.endsWith('/moderations'))
      return Response.json({ id: 'review', model: 'local', results: [{ flagged: true }] });
    return imageReply();
  });
  await assert.rejects(run('book-image', image, 1), {
    code: 'BOOK_PROVIDER',
    message: /未通过内容审核.*不展示/,
  });
  assert.deepEqual(urls, [
    'https://api.openai.com/v1/images/generations',
    'https://api.openai.com/v1/moderations',
  ]);
  session.phase = 'closed';
  fetch.mock.mockImplementation(async () => {
    throw new DOMException('timeout', 'TimeoutError');
  });
  await assert.rejects(
    run('book-image', { index: 1, consent: true }, 1),
    errorCode('BOOK_IMAGE_TIMEOUT'),
  );
  assert.deepEqual(await run('book'), approved);
});

test('标准主图只生成一次，生成与审核各留回执，逐笔核对后替换预留金额', async (t) => {
  const { run, fetch, used, entries, budget } = classroom(t);
  await run('book-approve', approval);
  fetch.mock.mockImplementation(async (url: string, init: RequestInit) => {
    const data = JSON.parse(String(init.body));
    assert.equal(used(), 20);
    if (url.endsWith('/generations')) {
      assert.equal(data.n, 1);
      assert.equal(data.quality, 'low');
      assert.equal(data.size, '1024x1024');
      assert.equal(data.output_format, 'png');
      assert.equal(data.model, 'gpt-image-2.6-flare');
      const generated = imageReply();
      generated.headers.set('x-request-id', 'image-sample');
      return generated;
    }
    assert.equal(url, 'https://api.openai.com/v1/moderations');
    assert.equal(data.model, 'omni-moderation-latest');
    assert.match(data.input[0].image_url.url, /^data:image\/png;base64,iVBOR/);
    return Response.json({ id: 'review-sample', model: data.model, results: [{ flagged: false }] });
  });
  const cover = () => run('book-image', { index: -1, consent: true }, 1);
  const result = await cover();
  assert('image' in result && result.image.startsWith('iVBOR'));
  const charges = entries();
  assert.equal(charges.length, 2);
  for (const row of charges) {
    assert.equal(row.state, 'estimated');
    assert.equal(row.units, 1);
    assert.equal(row.requestId, row.service === 'image' ? 'image-sample' : 'review-sample');
    budget.reconcile(member.orgId, row.receiptId, row.service === 'image' ? 7 : 0);
  }
  assert.equal(used(), 7);
  await assert.rejects(cover(), errorCode('MEDIA_EXISTS'));
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(used(), 7);
});

test('主图生成中撤职不再发审核，未发出的费用归零', async (t) => {
  const { run, fetch, revoke, used, entries } = classroom(t);
  await run('book-approve', approval);
  fetch.mock.mockImplementation(async () => {
    revoke();
    return imageReply();
  });
  await assert.rejects(run('book-image', { index: -1, consent: true }, 1), errorCode('DENIED'));
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(entries().find((e) => e.service === 'safety')?.state, 'cancelled');
  assert.equal(used(), 10);
});

test('主图审核中撤销原稿，即使机器审核通过也不返回旧图，已发送两笔仍计入预算', async (t) => {
  const { run, fetch, entries, used } = classroom(t);
  await run('book-approve', approval);
  fetch.mock.mockImplementation(async (url: string) => {
    if (url.endsWith('/generations')) return imageReply();
    await run('book-reset', {}, 1);
    await run('book-approve', { ...approval, book: sampleBook('bird') }, 2);
    return Response.json({ id: 'review-old', model: 'local', results: [{ flagged: false }] });
  });
  await assert.rejects(run('book-image', { index: -1, consent: true }, 1), errorCode('BOOK_STALE'));
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(entries().find((e) => e.requestId === 'review-old')?.state, 'estimated');
  assert.equal(used(), 20);
  assert.deepEqual(await run('book'), { version: 3, entry: 'life', book: sampleBook('bird') });
});
