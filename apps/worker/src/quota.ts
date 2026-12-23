import { DurableObject } from 'cloudflare:workers';
import { speechUsage } from './speech';

export class TrafficQuota extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS quota (key TEXT PRIMARY KEY, used INTEGER NOT NULL, expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
    );
  }

  ready(): boolean {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      sql.exec("INSERT OR REPLACE INTO quota VALUES('probe',1,?)", Date.now() + 60_000);
      const result =
        sql.exec<{ used: number }>("SELECT used FROM quota WHERE key='probe'").one().used === 1;
      sql.exec("DELETE FROM quota WHERE key='probe'");
      return result;
    });
  }

  reserveSpeech(units: number) {
    return this.ctx.storage.transactionSync(() => speechUsage(this.ctx.storage.sql, units));
  }

  async reserveOrRetryAt(
    key: string,
    limit: number,
    period: number,
    operationId: string,
  ): Promise<number> {
    const now = Date.now();
    const sql = this.ctx.storage.sql;
    const retryAt = this.ctx.storage.transactionSync(() => {
      sql.exec('DELETE FROM reservations WHERE expires<=?', now);
      sql.exec('DELETE FROM quota WHERE expires<=?', now);
      if (sql.exec('SELECT id FROM reservations WHERE id=?', operationId).toArray().length)
        return 0;
      const row = sql
        .exec<{ used: number; expires: number }>('SELECT used,expires FROM quota WHERE key=?', key)
        .toArray()[0];
      if (row && row.used >= limit) return row.expires;
      const expires = row?.expires ?? now + period;
      sql.exec(
        'INSERT INTO quota(key,used,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET used=used+1',
        key,
        expires,
      );
      sql.exec('INSERT INTO reservations(id,expires) VALUES(?,?)', operationId, expires);
      return 0;
    });
    if (retryAt === 0) await this.ctx.storage.setAlarm(now + period);
    return retryAt;
  }

  async alarm() {
    this.ctx.storage.sql.exec('DELETE FROM quota; DELETE FROM reservations');
  }
}
