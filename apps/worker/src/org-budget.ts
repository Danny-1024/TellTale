import { requireCondition } from './security';
import type { IllustrationEnvironment } from './openai-images';
import { productPolicy } from './release';

export type BudgetStage = 'development' | 'pilot';
const reservationTimeout = 10 * 60_000; // 长于所有在途任务的上限（含图片生成和审核）。
const ledgerPageSize = 100;

export function confirmedPrice(raw?: string) {
  return raw && /^[1-9][0-9]{0,4}$/.test(raw) ? Number(raw) : null;
}

// deepseek-flash：按峰值 2 元/百万输入、8 元/百万输出预留。
// 连同消息封装预留 15,000 输入，最多 2,400 输出，向上取整为 5 分。
export function textReservation(raw?: string) {
  const price = confirmedPrice(raw);
  return price && price >= 5 ? price : null;
}

// 机构部署的供应商凭据只交给 OrgStore。缺少或写错阶段也不能从旧入口绕过台账。
// 仅旧版独立部署保留原能力。复制绑定，不能原地改变同一 worker 上的机构请求。
export function legacyEnvironment(env: IllustrationEnvironment & { ORG_BUDGET_STAGE?: string }) {
  if (env.ORG_BUDGET_STAGE === undefined && !env.ORG_ADMIN_SECRET && !env.ORG_TOTP_SECRET)
    return env;
  return { ...env, DEEPSEEK_API_KEY: '', OPENAI_API_KEY: '', OPENAI_SPEECH_API_KEY: '' };
}

type Charge = {
  orgId: string;
  classId: string;
  operationId: string;
  attempt: number;
  service: 'plan' | 'safety' | 'story' | 'voice' | 'image' | 'deluxe';
  model: string;
  estimateFen: number | null;
};

// 开发期不跨月清零。试点按调用发起时的上海月份入账，包括次月才结清的请求。
function cycle(stage: BudgetStage, now: number) {
  const month = new Date(now + 8 * 3600_000).toISOString().slice(0, 7);
  return stage === 'pilot'
    ? { period: 'pilot-' + month, limitFen: 10000 }
    : { period: 'development', limitFen: 5000 };
}

export class OrgBudget {
  constructor(
    private readonly sql: SqlStorage,
    private readonly stage: BudgetStage,
    private readonly configured: boolean,
  ) {
    sql.exec(`CREATE TABLE IF NOT EXISTS org_billing (
      receipt_id TEXT PRIMARY KEY, period TEXT NOT NULL, org_id TEXT NOT NULL,
      class_id TEXT NOT NULL, operation_id TEXT NOT NULL, attempt INTEGER NOT NULL,
      service TEXT NOT NULL, model TEXT NOT NULL, currency TEXT NOT NULL DEFAULT 'CNY',
      estimate_fen INTEGER NOT NULL, actual_fen INTEGER, started_at INTEGER NOT NULL,
      state TEXT NOT NULL, finished_at INTEGER, settled_at INTEGER, units INTEGER,
      request_id TEXT, UNIQUE(org_id,class_id,operation_id,attempt)
    )`);
    sql.exec('CREATE INDEX IF NOT EXISTS org_billing_period ON org_billing(period)');
    sql.exec('CREATE INDEX IF NOT EXISTS org_billing_history ON org_billing(org_id,started_at)');
    sql.exec(`CREATE TABLE IF NOT EXISTS org_switch (
      org_id TEXT NOT NULL, stage TEXT NOT NULL, enabled INTEGER NOT NULL,
      version INTEGER NOT NULL, PRIMARY KEY(org_id,stage)
    )`);
  }

  summary(orgId: string, now = Date.now()) {
    const { period, limitFen } = cycle(this.stage, now);
    const setting = this.sql
      .exec<{ enabled: number; version: number }>(
        'SELECT enabled,version FROM org_switch WHERE org_id=? AND stage=?',
        orgId,
        this.stage,
      )
      .toArray()[0];
    const { actualFen, pendingFen, reservedFen } = this.sql
      .exec<{ actualFen: number; pendingFen: number; reservedFen: number }>(
        `SELECT COALESCE(SUM(actual_fen),0) AS actualFen,
           COALESCE(SUM(CASE WHEN actual_fen IS NULL AND state!='reserved' THEN estimate_fen END),0) AS pendingFen,
           COALESCE(SUM(CASE WHEN actual_fen IS NULL AND state='reserved' THEN estimate_fen END),0) AS reservedFen
           FROM org_billing WHERE period=?`,
        period,
      )
      .one();
    const usedFen = actualFen + pendingFen + reservedFen;
    const level = [100, 90, 70].find((value) => usedFen * 100 >= limitFen * value) ?? 0;
    return {
      period,
      limitFen,
      usedFen,
      actualFen,
      pendingFen,
      reservedFen,
      level,
      enabled: setting?.enabled === 1,
      configured: this.configured,
      version: setting?.version ?? 0,
    };
  }

  setEnabled(orgId: string, enabled: boolean, version: number) {
    const current = this.summary(orgId);
    requireCondition(
      current.version === version,
      409,
      'BUDGET_VERSION',
      '预算设置已经更新，请重新读取。',
    );
    this.sql.exec(
      `INSERT INTO org_switch(org_id,stage,enabled,version) VALUES(?,?,?,1)
      ON CONFLICT(org_id,stage) DO UPDATE SET enabled=excluded.enabled, version=version+1`,
      orgId,
      this.stage,
      Number(enabled),
    );
    return this.summary(orgId);
  }

  // 调用者只能传服务端核过的价格。单个机构域 DO 中从读取总额到插入之间没有 await。
  reserve(charge: Charge, now = Date.now()) {
    const { orgId, classId, operationId, attempt, service, model, estimateFen } = charge;
    if (
      !this.configured ||
      estimateFen === null ||
      !Number.isSafeInteger(estimateFen) ||
      estimateFen <= 0
    )
      return null;
    const { period, limitFen, usedFen, enabled } = this.summary(orgId, now);
    if (
      !enabled ||
      usedFen + estimateFen > limitFen ||
      (service === 'deluxe' && (usedFen + estimateFen) * 10 >= limitFen * 9)
    )
      return null;
    const receiptId = crypto.randomUUID();
    // 请求编号重复时绝不把同一笔已占用的额度再次交给供应商。
    const inserted = this.sql
      .exec(
        `INSERT INTO org_billing
      (receipt_id,period,org_id,class_id,operation_id,attempt,service,model,estimate_fen,started_at,state)
      VALUES(?,?,?,?,?,?,?,?,?,?,'reserved')
      ON CONFLICT(org_id,class_id,operation_id,attempt) DO NOTHING RETURNING receipt_id`,
        receiptId,
        period,
        orgId,
        classId,
        operationId,
        attempt,
        service,
        model,
        estimateFen,
        now,
      )
      .toArray();
    return inserted.length ? receiptId : null;
  }

  // 发送后即使超时也不能假定费用为零。仅明确尚未发送的取消才释放预留。
  finish(
    receiptId: string,
    state: 'estimated' | 'uncertain' | 'cancelled',
    requestId: string | null = null,
    units: number | null = null,
  ) {
    const id = requestId && /^[a-zA-Z0-9_-]{1,128}$/.test(requestId) ? requestId : null;
    this.sql.exec(
      `UPDATE org_billing SET state=?,finished_at=?,request_id=?,units=?,
      actual_fen=CASE WHEN ?='cancelled' THEN 0 ELSE NULL END
      WHERE receipt_id=? AND state='reserved'`,
      state,
      Date.now(),
      id,
      units,
      state,
      receiptId,
    );
  }

  // 进程意外终止后，管理员仍能据实查账。不能证明未发送，绝不自动退回预留。
  private markInterrupted(orgId: string) {
    this.sql.exec(
      `UPDATE org_billing SET state='uncertain'
       WHERE org_id=? AND (period=? OR period LIKE ?) AND state='reserved' AND started_at<=?`,
      orgId,
      this.stage,
      this.stage + '-%',
      Date.now() - reservationTimeout,
    );
  }

  reconcile(orgId: string, receiptId: string, actualFen: number) {
    requireCondition(
      Number.isSafeInteger(actualFen) && actualFen >= 0 && actualFen <= 100000000,
      400,
      'INVALID_BILL',
      '实付金额必须用分填写。',
    );
    this.markInterrupted(orgId);
    const row = this.sql
      .exec<{ actual: number | null; state: string }>(
        `SELECT actual_fen AS actual, state FROM org_billing
      WHERE receipt_id=? AND org_id=? AND (period=? OR period LIKE ?)`,
        receiptId,
        orgId,
        this.stage,
        this.stage + '-%',
      )
      .toArray()[0];
    requireCondition(row, 403, 'UNKNOWN_BILL', '无法核对该笔账单。');
    requireCondition(row.state !== 'reserved', 409, 'BILL_IN_FLIGHT', '调用尚未结束，请稍后对账。');
    requireCondition(
      row.actual === null || row.actual === actualFen,
      409,
      'BILL_CONFLICT',
      '实际费用已确认，不能重复修改。',
    );
    if (row.actual === null)
      this.sql.exec(
        `UPDATE org_billing SET actual_fen=?,settled_at=?,state='settled' WHERE receipt_id=?`,
        actualFen,
        Date.now(),
        receiptId,
      );
    return this.summary(orgId);
  }

  ledger(orgId: string, before?: string) {
    this.markInterrupted(orgId);
    const cursor =
      before &&
      this.sql
        .exec<{ started: number; position: number }>(
          'SELECT started_at AS started,rowid AS position FROM org_billing WHERE receipt_id=? AND org_id=? AND (period=? OR period LIKE ?)',
          before,
          orgId,
          this.stage,
          this.stage + '-%',
        )
        .toArray()[0];
    requireCondition(!before || cursor, 400, 'INVALID_CURSOR', '请刷新调用台账。');
    const entries = this.sql
      .exec<{ receiptId: string; service: string; model: string; [key: string]: SqlStorageValue }>(
        `SELECT receipt_id AS receiptId, period, class_id AS classId,
      operation_id AS operationId,attempt,service,model,currency,estimate_fen AS estimateFen,
      actual_fen AS actualFen,actual_fen-estimate_fen AS differenceFen,state,units,
      started_at AS startedAt,finished_at AS finishedAt,settled_at AS settledAt,request_id AS requestId
      FROM org_billing WHERE org_id=? AND (period=? OR period LIKE ?)
      ${cursor ? 'AND (started_at,rowid) < (?,?)' : ''}
      ORDER BY started_at DESC,rowid DESC LIMIT ?`,
        orgId,
        this.stage,
        this.stage + '-%',
        ...(cursor ? [cursor.started, cursor.position] : []),
        ledgerPageSize + 1,
      )
      .toArray()
      .map((row) => ({
        ...row,
        unit:
          row.service === 'voice'
            ? row.model === productPolicy.asrModel
              ? '毫秒'
              : row.model === productPolicy.ttsModel
                ? '字符'
                : ''
            : ['image', 'deluxe'].includes(row.service) ||
                (row.service === 'safety' && row.model !== productPolicy.safetyModel)
              ? '张'
              : '词元',
      }));
    if (entries.length <= ledgerPageSize) return { entries };
    entries.pop();
    return { entries, next: entries[entries.length - 1]!.receiptId };
  }

  entries(orgId: string) {
    return this.ledger(orgId).entries;
  }
}
