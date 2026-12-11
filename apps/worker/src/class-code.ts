import { argon2id } from '@noble/hashes/argon2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { equalToken, randomToken, requireCondition, HttpError } from './security';

export type ClassroomLock = {
  salt: string;
  verifier: string;
  attempts: number;
  blockedUntil: number;
  quota: string;
};

// 口令仅用于一节临时课堂。先在入口对请求字段做摘要，再用独立随机盐和 Argon2id 存储校验值。
function verifier(proof: string, salt: string) {
  return bytesToHex(argon2id(proof, salt, { m: 19456, t: 2, p: 1, dkLen: 32 }));
}
export function createClassLock(proof: string, quota: string): ClassroomLock {
  const salt = randomToken();
  return { salt, verifier: verifier(proof, salt), attempts: 0, blockedUntil: 0, quota };
}
export function validateClassLock(
  lock: ClassroomLock,
  proof: string,
  persist: () => void,
  now = Date.now(),
) {
  requireCondition(
    lock.blockedUntil <= now,
    429,
    'CLASS_LOCKED',
    '口令连续输错五次，请在十分钟后重试。',
  );
  if (!equalToken(verifier(proof, lock.salt), lock.verifier)) {
    lock.attempts++;
    if (lock.attempts >= 5) {
      lock.blockedUntil = now + 10 * 60_000;
      lock.attempts = 0;
    }
    // 错误次数随课堂持久化。刷新、换标签或重启不能重置锁定时间。
    persist();
    if (lock.blockedUntil > now)
      throw new HttpError(429, 'CLASS_LOCKED', '口令连续输错五次，请在十分钟后重试。');
    throw new HttpError(403, 'CLASS_CODE_REQUIRED', '请成人输入本课设置的六位数字口令。');
  }
  lock.attempts = 0;
  lock.blockedUntil = 0;
}
