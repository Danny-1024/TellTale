import worker from '../../apps/worker/src/index';
import { FamilyStore } from '../../apps/worker/src/family';
export { CourseRoom, TrafficQuota } from '../../apps/worker/src/room';

// 只在本地验收暴露故障注入与存储检查，正式入口不导出这些方法。
export class FamilyTestStore extends FamilyStore {
  // 在真实 workerd 内消费流，避免 Node 验收桥重复序列化同一个 ReadableStream。
  async archiveForTest(identity: unknown, id: string, token: string) {
    const result = await this.readExport(identity, id, token);
    if (!result.ok) return result;
    return { ok: true, value: await new Response(result.value.archive).arrayBuffer() };
  }
  expireShareForTest(shareId: string) {
    // 仅改变测试家庭中的截止时间，不改动系统时钟。
    this.ctx.storage.sql.exec(
      "UPDATE family_shares SET value=json_set(value,'$.expiresAt',?) WHERE id=?",
      new Date(Date.now() - 1000).toISOString(),
      shareId,
    );
  }
  async advanceArchiveForTest(id: string, kind: 'corruption' | 'expired' | 'denied' | 'count') {
    const sql = this.ctx.storage.sql;
    if (kind === 'corruption')
      sql.exec(
        'UPDATE private_parts SET data=zeroblob(length(data)) WHERE file_id=? AND part=0',
        id,
      );
    if (kind === 'denied')
      sql.exec(
        "UPDATE family_exports SET value=json_set(value,'$.downloadExpiresAt',?) WHERE id=?",
        new Date(Date.now() - 1000).toISOString(),
        id,
      );
    if (kind === 'expired') {
      sql.exec(
        "UPDATE family_exports SET value=json_set(value,'$.expiresAt',?) WHERE id=?",
        new Date(Date.now() - 1000).toISOString(),
        id,
      );
      await this.alarm();
    }
    return sql
      .exec<{ n: number }>('SELECT COUNT(*) AS n FROM private_parts WHERE file_id=?', id)
      .one().n;
  }
  async fillRecordsForTest(identity: unknown, input: Record<string, unknown>, count: number) {
    for (let index = 0; index < count; index++) {
      const result = await this.recordLearning(identity, {
        ...input,
        operationId: crypto.randomUUID(),
        courseId: crypto.randomUUID(),
        contentVersionId: crypto.randomUUID(),
      });
      if (!result.ok) return false;
    }
    return true;
  }
  async captureFailureForTest(identity: unknown, command: unknown) {
    // 故障只在验收端捕获，保留真实SQLite原因，避免Node侧RPC代理改写异常。
    try {
      await this.apply(identity, command);
      return { failed: false, message: '' };
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return { failed: true, message: error.message };
    }
  }
  inspectForTest() {
    // SQL行对象带运行时包装，先用标准JSON序列化，再跨Node测试桥传递纯数据。
    return JSON.stringify({
      family: this.ctx.storage.sql.exec('SELECT value FROM family').toArray(),
      operations: this.ctx.storage.sql.exec('SELECT value FROM family_operations').toArray(),
      events: this.ctx.storage.sql.exec('SELECT value FROM family_consent_events').toArray(),
    });
  }
  failWriteForTest(enabled: boolean) {
    this.ctx.storage.sql.exec(
      enabled
        ? "CREATE TRIGGER fail_family_write BEFORE UPDATE ON family BEGIN SELECT RAISE(ABORT, 'isolated-family-storage-failure'); END"
        : 'DROP TRIGGER fail_family_write',
    );
  }
}
export default worker;
