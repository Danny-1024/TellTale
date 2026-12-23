import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// 兼容性测试须用原 Wrangler 路径创建真实数据库，使用独立的工作目录和测试环境文件。
export async function serve(root, port, envPath, extraVars = []) {
  const origin = 'http://127.0.0.1:' + port;
  const app = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
      'dev',
      '--local',
      // AI 绑定在本地也可能远程执行。隔离测试禁止模型请求，保持未配置时的拒绝断言。
      '--var',
      'SPEECH_PROVIDER:disabled',
      ...extraVars.flatMap((pair) => ['--var', pair]),
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--inspector-port',
      '0',
      '--show-interactive-dev-session=false',
      '--env-file',
      envPath,
      '--persist-to',
      root,
    ],
    {
      env: { ...process.env, TMPDIR: resolve('.work-dev/runtime'), WRANGLER_SEND_METRICS: 'false' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  // 请求路径可能含访问标识，不回显原始服务日志。
  let ready = false;
  app.stdout.on('data', (chunk) => {
    if (chunk.toString().includes('Ready on')) ready = true;
  });
  app.stderr.resume();
  const exit = once(app, 'exit');
  const close = async () => {
    if (app.exitCode === null) app.kill('SIGTERM');
    await exit;
  };
  try {
    for (let i = 0; !ready && i < 300; i++) {
      assert.equal(app.exitCode, null, 'workerd startup failed');
      await delay(100);
    }
    assert(ready);
    assert.equal((await fetch(origin + '/health/live')).status, 200);
    return { origin, close };
  } catch (cause) {
    await close();
    throw cause;
  }
}
