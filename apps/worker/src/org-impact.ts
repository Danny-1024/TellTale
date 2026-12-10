import { z } from 'zod';
import {
  analyze,
  hasContactInformation,
  type ActivityRow,
  type ImpactCard,
  type ImpactNote,
  type ImpactRow,
  type OrgMember,
  type OrgSession,
  type StoryBook,
  type StudyRow,
} from '@telltale/contracts';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { requireCondition } from './security';
import type { OrgService } from './org-service';

const DAY = 86400000;
const id = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const text = z
  .string()
  .trim()
  .max(60)
  .refine(
    (v) =>
      !hasContactInformation(v) &&
      !/[<>@]|学校|我叫|住址|姓名|电话|微信|身份证|手机号|小学|中学/u.test(v),
  );
const noteSchema = z.strictObject({
  size: z.int().min(1).max(5),
  mode: z.enum(['personal', 'standard']),
  early: z.boolean(),
  issue: text,
  minutes: z.int().min(0).max(180),
  paper: z.boolean(),
  stories: z.int().min(0).max(1),
  works: z.int().min(0).max(1),
  observations: z.array(z.enum(['yes', 'no', 'unknown', 'declined'])).length(4),
});
const answer = z.string().regex(/^(?:[01am]{5})?$/);
const score = z.strictObject({
  ref: id,
  role: z.enum(['lead', 'partner']),
  order: z.enum(['none', 'first', 'second']),
  pre: answer,
  post: answer,
  delayed: answer,
  followId: z.union([z.uuid(), z.literal('')]),
  reason: z.enum(['', '缺席', '拒答', '辅助', '设备故障', '其他', '未记录']),
});
const words = z.array(z.strictObject({ en: z.string(), zh: z.string() })).length(5);
const base = { sessionId: z.uuid() };
const day = z.union([z.literal(''), z.iso.date()]);
const filters = z.strictObject({
  activity: z.union([z.literal(''), id]).default(''),
  from: day.default(''),
  to: day.default(''),
  group: z.union([z.literal(''), id]).default(''),
});
type Row = {
  id: string;
  group_id: string;
  owner: string;
  activity_id: string;
  view: string;
  closed_at: number;
  started: number;
  version: number;
  words: string;
  stamp: string;
  games: number;
  note: string | null;
  review: string;
  overlap: number;
  roster: number;
};
type Person = { grant_id: string; subject: string; learner_ref: string; value: string | null };
type Sheet = Omit<ImpactRow, 'options' | 'due' | 'ref'>;
function guard(ok: unknown): asserts ok {
  requireCondition(ok, 403, 'IMPACT_SCOPE', '无权查看或修改这份记录。');
}
function conflict(ok: unknown): asserts ok {
  requireCondition(ok, 409, 'IMPACT_VERSION', '版本或词义已变更。');
}
function valid(ok: unknown, msg: string): asserts ok {
  requireCondition(ok, 400, 'IMPACT_INPUT', msg);
}
const hash = (v: unknown) => bytesToHex(sha256(utf8ToBytes(JSON.stringify(v))));
const readNote = (r: Row): ImpactNote | null => (r.note ? JSON.parse(r.note) : null);
const fields = `SELECT c.id,c.group_id,c.owner,c.activity_id,c.view,c.closed_at,i.started,i.version,i.words,i.stamp,i.games,i.note,i.review,i.overlap,i.roster FROM org_classes c
 JOIN org_activities a ON a.org_id=c.org_id AND a.activity_id=c.activity_id
 JOIN impact_lessons i ON i.id=c.id WHERE c.org_id=? AND a.source=? AND c.phase IN ('closed','cleaned') AND c.closed_at IS NOT NULL`;
export class OrgImpact {
  constructor(
    private sql: SqlStorage,
    private source: 'pilot' | 'test',
    private service: Pick<OrgService, 'summary'>,
  ) {
    sql.exec(
      "CREATE TABLE IF NOT EXISTS impact_lessons (id TEXT PRIMARY KEY,started INTEGER,words TEXT,stamp TEXT,games INTEGER DEFAULT 0,version INTEGER DEFAULT 0,note TEXT,review TEXT DEFAULT 'pending',overlap INTEGER DEFAULT 0,roster INTEGER)",
    );
    sql.exec(
      'CREATE TABLE IF NOT EXISTS impact_answers (id TEXT, grant_id TEXT, value TEXT, PRIMARY KEY(id,grant_id))',
    );
    sql.exec(
      'CREATE TABLE IF NOT EXISTS impact_audit (id TEXT,version INTEGER,actor TEXT,op TEXT,fingerprint TEXT,reason TEXT,at INTEGER,PRIMARY KEY(id,version),UNIQUE(actor,op))',
    );
  }
  // 只固定课次、当课词义和人数。清理绘本后仍能核对纸表，不复制原文或音画。
  capture(s: OrgSession, command: string, games: number) {
    if (command === 'confirm' && s.phase === 'learning') {
      const r = this.sql
        .exec<{ version: number; content: string | null }>(
          'SELECT version,content FROM org_books WHERE id=?',
          s.sessionId,
        )
        .toArray()[0];
      const list = r?.content
        ? (JSON.parse(r.content) as StoryBook).words.map(({ en, zh }) => ({ en, zh }))
        : [];
      this.sql.exec(
        'INSERT OR IGNORE INTO impact_lessons(id,started,words,stamp,roster) SELECT ?,?,?,?,count(*) FROM org_attendance WHERE session_id=?',
        s.sessionId,
        s.runningSince,
        JSON.stringify(list),
        hash([s.sessionId, r?.version ?? 0, list]),
        s.sessionId,
      );
    }
    if (command === 'finish' && s.phase === 'closed')
      this.sql.exec(
        'UPDATE impact_lessons SET games=? WHERE id=? AND version=0',
        games,
        s.sessionId,
      );
  }
  purge() {
    this.sql.exec(
      'DELETE FROM impact_answers WHERE NOT EXISTS (SELECT 1 FROM org_attendance a WHERE a.grant_id=impact_answers.grant_id AND a.session_id=impact_answers.id)',
    );
  }
  private people(r: Row, now: number) {
    return this.sql
      .exec<Person>(
        `SELECT g.grant_id,g.subject,g.learner_ref,s.value FROM org_attendance a
 JOIN org_grants g ON g.grant_id=a.grant_id
 LEFT JOIN impact_answers s ON s.id=a.session_id AND s.grant_id=a.grant_id
 WHERE a.session_id=? AND g.purpose='learning' AND g.granted=1 AND g.review_at>? ORDER BY g.learner_ref`,
        r.id,
        now,
      )
      .toArray();
  }
  private next(m: OrgMember, r: Row, now: number) {
    // 下次复测必须在不同活动，按本组真实开课时间判定，不接受客户端时间戳。
    return this.sql
      .exec<Row>(
        fields +
          " AND c.group_id=? AND c.activity_id<>? AND i.started>=? AND c.closed_at<=? AND i.review NOT IN ('demo','history') ORDER BY i.started LIMIT 1",
        m.orgId,
        this.source,
        r.group_id,
        r.activity_id,
        r.closed_at + DAY,
        now,
      )
      .toArray()[0];
  }
  private card(r: Row, m: OrgMember, now: number): ImpactCard {
    const next = this.next(m, r, now);
    const enrolled = new Set(next ? this.people(next, now).map((p) => p.subject) : []);
    const rows = this.people(r, now).map((p) => {
      const values: Sheet = p.value
        ? JSON.parse(p.value)
        : {
            role: 'partner',
            order: 'none',
            pre: '',
            post: '',
            delayed: '',
            reason: '',
            followId: '',
          };
      const options =
        next && enrolled.has(p.subject)
          ? [{ sessionId: next.id, activityId: next.activity_id }]
          : [];
      return { ...values, ref: p.learner_ref, options, due: !!next };
    });
    const history = this.sql
      .exec<{ version: number; reason: string; at: number }>(
        'SELECT version,reason,at FROM impact_audit WHERE id=? ORDER BY version DESC LIMIT 50',
        r.id,
      )
      .toArray();
    return {
      sessionId: r.id,
      activityId: r.activity_id,
      source: this.source,
      version: r.version,
      words: JSON.parse(r.words),
      wordVersion: r.stamp,
      rows,
      games: r.games,
      note: readNote(r),
      history,
    };
  }
  private report(input: unknown, m: OrgMember, now: number) {
    const filter = filters.parse(input);
    const group = m.role === 'admin' ? filter.group : m.groupId;
    guard(!filter.group || filter.group === group);
    const start = filter.from ? Date.parse(filter.from + 'T00:00:00+08:00') : 0;
    const end = filter.to ? Date.parse(filter.to + 'T00:00:00+08:00') + DAY : now + 1;
    valid(end > start, '请核对起止日期。');
    // 仅从准备态直接清理的课次属于取消。正常结课后再清理仍按原课统计。
    const cancelled = this.sql
      .exec<{ total: number }>(
        `SELECT COUNT(*) AS total FROM org_classes c
      JOIN org_activities a ON a.org_id=c.org_id AND a.activity_id=c.activity_id
      WHERE c.org_id=? AND a.source=? AND c.phase='cleaned' AND json_extract(c.view,'$.cancelled')=1
      AND (?='' OR c.group_id=?) AND (?='' OR c.activity_id=?) AND c.closed_at>=? AND c.closed_at<?`,
        m.orgId,
        this.source,
        group,
        group,
        filter.activity,
        filter.activity,
        start,
        end,
      )
      .one().total;
    const sessions = this.sql
      .exec<Row>(
        fields +
          " AND (?='' OR c.group_id=?) AND (?='' OR c.activity_id=?) AND i.started>=? AND i.started<? ORDER BY i.started DESC",
        m.orgId,
        this.source,
        group,
        group,
        filter.activity,
        filter.activity,
        start,
        end,
      )
      .toArray();
    const activities: ActivityRow[] = [],
      studies: StudyRow[] = [];
    const items = sessions.map((r) => {
      const note = readNote(r);
      const included =
        !!note && (r.review === 'verified' || (this.source === 'test' && r.review === 'pending'));
      if (note && included) {
        const people = this.people(r, now);
        activities.push({
          activityId: r.activity_id,
          sessionId: r.id,
          owner: r.owner,
          start: r.closed_at - note.minutes * 60000,
          end: r.closed_at,
          subjects: people.map((p) => p.subject),
          anonymous: Math.max(0, note.size - r.roster - r.overlap),
          stories: note.stories,
          works: note.works,
          early: note.early,
          observations: note.observations,
        });
        if (r.words !== '[]') {
          const next = this.next(m, r, now);
          const due = !!next && (this.source === 'test' || next.review === 'verified');
          const enrolled = new Set(next ? this.people(next, now).map((p) => p.subject) : []);
          for (const person of people) {
            const v: Sheet | undefined = person.value ? JSON.parse(person.value) : undefined;
            studies.push({
              subject: person.subject,
              mode: note.mode,
              role: v?.role ?? 'partner',
              order: v?.order ?? 'none',
              pre: v?.pre,
              reason: v?.reason,
              post: v?.post,
              delayed:
                due && v?.followId === next?.id && enrolled.has(person.subject)
                  ? v?.delayed
                  : undefined,
              due,
              days: due && next ? (next.started - r.closed_at) / DAY : undefined,
            });
          }
        }
      }
      const s = JSON.parse(r.view) as OrgSession;
      return {
        session: { ...s, steps: undefined },
        at: r.started,
        version: r.version,
        review: r.review,
        hasNote: !!note,
        included,
        overlap: r.overlap,
        anonymous: note ? note.size - r.roster : 0,
        canEdit: m.role === 'volunteer' && r.owner === m.memberId,
        games: r.games,
        size: note?.size ?? s.size,
      };
    });
    const report = analyze(activities, studies);
    const service = this.service.summary(
      m.orgId,
      activities.map((a) => a.sessionId),
      group || undefined,
    );
    // 公开预览只提供整机构试点覆盖数。禁止切片、训练数据及小样本。
    const publicSummary =
      this.source === 'pilot' &&
      m.role === 'admin' &&
      !group &&
      !filter.activity &&
      !filter.from &&
      !filter.to &&
      report.participants >= 5
        ? {
            activities: report.activities,
            visits: report.visits,
            participants: report.participants,
          }
        : null;
    return {
      source: this.source,
      filter: { ...filter, group, orgId: m.orgId },
      cancelled,
      generatedAt: now,
      items,
      report,
      service,
      publicSummary,
    };
  }
  execute(
    action: string,
    input: unknown,
    m: OrgMember,
    op: string,
    expected: number,
    now = Date.now(),
  ) {
    if (action === 'impact-report') return this.report(input, m, now);
    const { sessionId } = z.object(base).parse(input);
    const r = this.sql
      .exec<Row>(fields + ' AND c.id=?', m.orgId, this.source, sessionId)
      .toArray()[0];
    guard(r);
    const admin = action === 'impact-review';
    guard(
      admin
        ? m.role === 'admin'
        : m.role === 'volunteer' && m.groupId === r.group_id && m.memberId === r.owner,
    );
    if (action === 'impact-card') return this.card(r, m, now);
    if (action === 'impact-personal') {
      const { ref } = z.strictObject({ ...base, ref: id }).parse(input);
      const person = this.people(r, now).find((p) => p.learner_ref === ref);
      guard(person);
      const card = this.card(r, m, now);
      const row = card.rows.find((p) => p.ref === ref);
      guard(row);
      const saved =
        row.role === 'lead' && card.rows.filter((x) => x.role === 'lead').length === 1
          ? this.sql
              .exec<{ content: string }>(
                `SELECT b.content FROM org_books b JOIN org_grants g ON
        g.org_id=? AND g.group_id=? AND g.subject=? AND g.purpose='save'
        WHERE b.id=? AND b.content IS NOT NULL AND g.granted=1 AND g.review_at>? AND g.confirmed_at<=?`,
                m.orgId,
                r.group_id,
                person.subject,
                r.id,
                now,
                r.started,
              )
              .toArray()[0]
          : null;
      const book: StoryBook | null = saved ? JSON.parse(saved.content) : null;
      return {
        ref,
        source: this.source,
        started: r.started,
        words: card.words,
        pre: row.pre,
        post: row.post,
        delayed: row.options.some((opt) => opt.sessionId === row.followId) ? row.delayed : '',
        due: row.due,
        story: book ? { title: book.title, titleZh: book.titleZh, lines: book.lines } : null,
      };
    }
    const fingerprint = hash([action, input, expected]);
    const previous = this.sql
      .exec<{ fingerprint: string }>(
        'SELECT fingerprint FROM impact_audit WHERE actor=? AND op=?',
        m.memberId,
        op,
      )
      .toArray()[0];
    const result = () =>
      admin
        ? { ok: true }
        : this.card(
            this.sql.exec<Row>(fields + ' AND c.id=?', m.orgId, this.source, sessionId).one(),
            m,
            now,
          );
    if (previous) {
      conflict(previous.fingerprint === fingerprint);
      return result();
    }
    let reason: string;
    if (admin) {
      const x = z
        .strictObject({
          ...base,
          review: z.enum(['verified', 'demo', 'history', 'pending']),
          overlap: z.int().min(0).max(5),
        })
        .parse(input);
      const note = readNote(r);
      valid(note && x.overlap <= note.size - r.roster, '请先核对实到与跨组重复人数。');
      if (r.review === x.review && r.overlap === x.overlap) return result();
      conflict(expected === r.version);
      reason = '管理员核对 · ' + x.review + ' · 转组重复 ' + x.overlap;
      this.sql.exec(
        'UPDATE impact_lessons SET review=?,overlap=? WHERE id=?',
        x.review,
        x.overlap,
        r.id,
      );
    } else if (action === 'impact-note') {
      const d = z.strictObject({ ...base, note: noteSchema, reason: text }).parse(input);
      valid(d.note.size >= r.roster, '实到人数不能少于原编号人数。');
      valid(!d.note.early || d.note.issue.length, '请注明提前结束原因。');
      const value = JSON.stringify(d.note);
      if (r.note === value) return result();
      conflict(expected === r.version);
      valid(!r.note || d.reason, '请填写更正原因。');
      reason = d.reason || '首次课后记录';
      this.sql.exec(
        "UPDATE impact_lessons SET note=?,review=CASE WHEN review IN ('demo','history') THEN review ELSE 'pending' END,overlap=0 WHERE id=?",
        value,
        r.id,
      );
    } else {
      valid(action === 'impact-scores', '无法识别的操作。');
      const d = z
        .strictObject({
          ...base,
          wordVersion: z.string(),
          words,
          rows: z.array(score).min(1).max(5),
          reason: text,
        })
        .parse(input);
      const card = this.card(r, m, now);
      const indices = card.words.map((w) =>
        d.words.findIndex((v) => v.en === w.en && v.zh === w.zh),
      );
      conflict(
        d.wordVersion === r.stamp &&
          indices.length === 5 &&
          new Set(indices).size === 5 &&
          !indices.includes(-1),
      );
      const people = this.people(r, now);
      guard(
        new Set(d.rows.map((v) => v.ref)).size === d.rows.length && d.rows.length === people.length,
      );
      const align = (s: string) => (s ? indices.map((i) => s[i]).join('') : '');
      const changes = d.rows.flatMap((v, i) => {
        const target = people.find((p) => p.learner_ref === v.ref);
        const person = card.rows.find((p) => p.ref === v.ref);
        guard(target && person);
        valid(
          !/[ma]/.test(v.pre + v.post + v.delayed) || v.reason,
          '第 ' + (i + 1) + ' 行请填写辅助或缺测原因。',
        );
        valid(
          v.delayed
            ? person.due &&
                (person.options.some((o) => o.sessionId === v.followId) ||
                  (!v.followId && v.delayed === 'mmmmm'))
            : !v.followId,
          '第 ' + (i + 1) + ' 行复测需匹配已间隔24小时的下次活动。',
        );
        const value = JSON.stringify({
          role: v.role,
          order: v.order,
          pre: align(v.pre),
          post: align(v.post),
          delayed: align(v.delayed),
          reason: v.reason,
          followId: v.followId,
        });
        return target.value === value ? [] : [{ target, value }];
      });
      if (!changes.length) return result();
      conflict(expected === r.version);
      valid(!changes.some((c) => c.target.value) || d.reason, '请说明补录或更正原因。');
      reason = d.reason || '首次五词测评';
      for (const c of changes)
        this.sql.exec(
          'INSERT OR REPLACE INTO impact_answers VALUES(?,?,?)',
          r.id,
          c.target.grant_id,
          c.value,
        );
      this.sql.exec(
        "UPDATE impact_lessons SET review='pending' WHERE id=? AND review NOT IN ('demo','history')",
        r.id,
      );
    }
    this.sql.exec('UPDATE impact_lessons SET version=version+1 WHERE id=?', r.id);
    this.sql.exec(
      'INSERT INTO impact_audit VALUES(?,?,?,?,?,?,?)',
      r.id,
      r.version + 1,
      m.memberId,
      op,
      fingerprint,
      reason,
      now,
    );
    return result();
  }
}
