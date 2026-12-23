import { DurableObject } from 'cloudflare:workers';
import type {
  GradeBand,
  PilotImpactSummary,
  PilotIteration,
  PilotRecord,
} from '@telltale/contracts';

type RecordRow = {
  id: string;
  created_at: string;
  grade_band: GradeBand;
  child_count: number;
  story_count: number;
  pre_avg: number | null;
  post_avg: number | null;
  note: string;
};

type IterationRow = {
  id: string;
  created_at: string;
  version: string;
  feedback: string;
  change_summary: string;
};

export class ImpactStore extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS pilot_records (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        grade_band TEXT NOT NULL,
        child_count INTEGER NOT NULL,
        story_count INTEGER NOT NULL,
        pre_avg REAL,
        post_avg REAL,
        note TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS pilot_iterations (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        version TEXT NOT NULL,
        feedback TEXT NOT NULL,
        change_summary TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS pilot_meta (
        key TEXT PRIMARY KEY,
        value INTEGER NOT NULL
      );
      INSERT OR IGNORE INTO pilot_meta(key, value) VALUES('trained_volunteers', 0);
    `);
  }

  ready(): boolean {
    const row = this.ctx.storage.sql
      .exec<{ value: number }>("SELECT value FROM pilot_meta WHERE key='trained_volunteers'")
      .toArray()[0];
    return typeof row?.value === 'number';
  }

  summary(): PilotImpactSummary {
    const sql = this.ctx.storage.sql;
    const recordRows = sql
      .exec<RecordRow>(
        'SELECT id, created_at, grade_band, child_count, story_count, pre_avg, post_avg, note FROM pilot_records ORDER BY created_at DESC LIMIT 200',
      )
      .toArray();
    const totalsRow = sql
      .exec<{
        children: number | null;
        classes: number;
        stories: number | null;
      }>(
        'SELECT SUM(child_count) AS children, COUNT(*) AS classes, SUM(story_count) AS stories FROM pilot_records',
      )
      .one();
    const gainRow = sql
      .exec<{
        pre_avg: number | null;
        post_avg: number | null;
        measured: number;
      }>(
        'SELECT AVG(pre_avg) AS pre_avg, AVG(post_avg) AS post_avg, COUNT(*) AS measured FROM pilot_records WHERE pre_avg IS NOT NULL AND post_avg IS NOT NULL',
      )
      .one();
    const volunteersRow = sql
      .exec<{ value: number }>("SELECT value FROM pilot_meta WHERE key='trained_volunteers'")
      .one();
    const iterationRows = sql
      .exec<IterationRow>(
        'SELECT id, created_at, version, feedback, change_summary FROM pilot_iterations ORDER BY created_at DESC LIMIT 100',
      )
      .toArray();
    const iterationCount = sql
      .exec<{ total: number }>('SELECT COUNT(*) AS total FROM pilot_iterations')
      .one().total;

    const round1 = (value: number | null) =>
      value === null || Number.isNaN(value) ? null : Math.round(value * 10) / 10;
    const preAvg = round1(gainRow.pre_avg);
    const postAvg = round1(gainRow.post_avg);
    const delta = preAvg !== null && postAvg !== null ? round1(postAvg - preAvg) : null;

    const records: PilotRecord[] = recordRows.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      gradeBand: row.grade_band,
      childCount: row.child_count,
      storyCount: row.story_count,
      preAvg: row.pre_avg,
      postAvg: row.post_avg,
      note: row.note,
    }));
    const items: PilotIteration[] = iterationRows.map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      version: row.version,
      feedback: row.feedback,
      changeSummary: row.change_summary,
    }));

    return {
      totals: {
        children: totalsRow.children ?? 0,
        classes: totalsRow.classes,
        stories: totalsRow.stories ?? 0,
      },
      wordGain: {
        preAvg,
        postAvg,
        delta,
        measuredClasses: gainRow.measured,
      },
      trainedVolunteers: volunteersRow.value,
      iterations: {
        count: iterationCount,
        items,
      },
      records,
    };
  }

  addRecord(input: {
    gradeBand: GradeBand;
    childCount: number;
    storyCount: number;
    preAvg: number | null;
    postAvg: number | null;
    note: string;
  }): PilotImpactSummary {
    this.ctx.storage.sql.exec(
      'INSERT INTO pilot_records(id, created_at, grade_band, child_count, story_count, pre_avg, post_avg, note) VALUES(?,?,?,?,?,?,?,?)',
      crypto.randomUUID(),
      new Date().toISOString(),
      input.gradeBand,
      input.childCount,
      input.storyCount,
      input.preAvg,
      input.postAvg,
      input.note,
    );
    return this.summary();
  }

  updateMeta(input: {
    trainedVolunteers?: number | undefined;
    iteration?: { version: string; feedback: string; changeSummary: string } | undefined;
  }): PilotImpactSummary {
    this.ctx.storage.transactionSync(() => {
      if (input.trainedVolunteers !== undefined) {
        this.ctx.storage.sql.exec(
          "INSERT INTO pilot_meta(key, value) VALUES('trained_volunteers', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          input.trainedVolunteers,
        );
      }
      if (input.iteration) {
        this.ctx.storage.sql.exec(
          'INSERT INTO pilot_iterations(id, created_at, version, feedback, change_summary) VALUES(?,?,?,?,?)',
          crypto.randomUUID(),
          new Date().toISOString(),
          input.iteration.version,
          input.iteration.feedback,
          input.iteration.changeSummary,
        );
      }
    });
    return this.summary();
  }
}
