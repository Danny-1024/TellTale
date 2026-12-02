import { COURSE_AUDIO_PATH, type StoryLesson } from '@telltale/contracts';
import { waitForRetry } from './retry';
import { synthesizeSpeech, SpeechProviderError, type SpeechEnvironment } from './speech';

export const AUDIO_DEADLINE = 120_000;
export function readingTargets(lesson: StoryLesson) {
  return [
    ...lesson.sentences.map(({ id, en }) => ({ id, text: en })),
    ...lesson.words.map(({ id, word }) => ({ id, text: word })),
  ];
}

// 每个课堂有自己独立的 SQLite 数据库。相同词语也不能从其他家庭、课堂或修订版取音频。
export class CourseAudio {
  private controller: AbortController | null = null;
  constructor(private sql: SqlStorage) {
    sql.exec(
      'CREATE TABLE IF NOT EXISTS classroom_audio (lesson TEXT NOT NULL, revision INTEGER NOT NULL, target TEXT NOT NULL, data BLOB NOT NULL, PRIMARY KEY(lesson,revision,target))',
    );
  }
  cancel() {
    this.controller?.abort();
  }
  clear() {
    this.cancel();
    this.sql.exec('DELETE FROM classroom_audio');
  }
  read(lesson: StoryLesson, target: string) {
    if (!readingTargets(lesson).some((t) => t.id === target)) return undefined;
    return this.sql
      .exec<{ data: ArrayBuffer }>(
        'SELECT data FROM classroom_audio WHERE lesson=? AND revision=? AND target=?',
        lesson.id,
        lesson.revision,
        target,
      )
      .toArray()[0]?.data;
  }
  private ready(lesson: StoryLesson) {
    return new Set(
      this.sql
        .exec<{ target: string }>(
          'SELECT target FROM classroom_audio WHERE lesson=? AND revision=? AND length(data)>0',
          lesson.id,
          lesson.revision,
        )
        .toArray()
        .map((row) => row.target),
    );
  }
  progress(lesson: StoryLesson) {
    const ready = this.ready(lesson),
      targets = readingTargets(lesson);
    return { checked: targets.filter((t) => ready.has(t.id)).length, total: targets.length };
  }
  bind(lesson: StoryLesson) {
    const { checked, total } = this.progress(lesson);
    if (checked !== total || !total) return false;
    for (const row of [...lesson.sentences, ...lesson.words])
      row.audioUrl = COURSE_AUDIO_PATH + row.id;
    return true;
  }
  async prepare(
    lesson: StoryLesson,
    env: SpeechEnvironment,
    deadline: number,
    valid: () => Promise<boolean>,
    update: (attempt: number) => boolean,
    synthesize: typeof synthesizeSpeech = synthesizeSpeech,
  ) {
    this.cancel();
    const controller = new AbortController();
    this.controller = controller;
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(Math.max(0, deadline - Date.now())),
    ]);
    const ready = this.ready(lesson);
    const pending = readingTargets(lesson).filter((t) => !ready.has(t.id));
    const check = async () => {
      if (signal.aborted || Date.now() >= deadline)
        throw new SpeechProviderError('AUDIO_TIMEOUT', false, '音频准备超时。');
      if (!(await valid()) || signal.aborted)
        throw new SpeechProviderError('AUDIO_CANCELLED', false, '本课已变化。');
    };
    const next = async () => {
      for (let item = pending.shift(); item; item = pending.shift()) {
        for (let attempt = 1; attempt <= 3; attempt++) {
          await check();
          try {
            const { audio } = await synthesize(env, item.text, { signal });
            await check();
            // 同步检查任务编号并立即写入。取消、授权撤回或修订后不让迟到的响应覆盖新课。
            if (signal.aborted || Date.now() >= deadline || !update(attempt)) return;
            this.sql.exec(
              'INSERT OR REPLACE INTO classroom_audio VALUES(?,?,?,?)',
              lesson.id,
              lesson.revision,
              item.id,
              audio,
            );
            update(attempt);
            break;
          } catch (cause) {
            if (
              !(cause instanceof SpeechProviderError) ||
              !cause.retryable ||
              attempt === 3 ||
              signal.aborted
            )
              throw cause;
            if (!(await waitForRetry(Math.max(cause.retryAfter, 1000 * attempt), deadline, signal)))
              throw cause;
          }
        }
      }
    };
    try {
      // 两个并发任务各自从队列取一项，成功项保留到同版重试或课程清理。
      await Promise.all([next(), next()]);
    } finally {
      controller.abort();
      if (this.controller === controller) this.controller = null;
    }
  }
}
