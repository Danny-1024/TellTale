import worker from '../../apps/worker/src/index';
import { FamilyStore } from '../../apps/worker/src/family';
export { CourseRoom, TrafficQuota } from '../../apps/worker/src/room';

// 只在本地验收暴露故障注入与存储检查，正式入口不导出这些方法。
export class FamilyTestStore extends FamilyStore {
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
