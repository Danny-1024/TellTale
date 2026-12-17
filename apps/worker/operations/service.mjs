import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { isIP } from 'node:net';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Miniflare, convertV4MiniflareOptions, Log, LogLevel } from 'miniflare';
import { readRelease } from './release.mjs';
import { configFromEnv } from './maintenance.mjs';
import { separate } from './recovery.mjs';

const allowedHeaders = new Set([
  'content-type',
  'content-length',
  'cookie',
  'origin',
  'if-none-match',
  'if-modified-since',
  'range',
  'sec-fetch-mode',
  'sec-fetch-dest',
  'x-adult-code',
  'x-audio-duration-ms',
  'x-csrf-token',
  'x-download-token',
  'x-record-view',
  'x-runtime-token',
  'x-share-link',
  'x-telltale-request',
  'x-voice-confirmed',
]);
const execute = promisify(execFile);
const DAY = 86_400_000;
const humanRoute = (path) => {
  if (path === '/api/v1/family/session') return 'account';
  if (path.endsWith('/speech/asr')) return 'transcription';
  if (path.startsWith('/api/v1/course/audio/')) return 'audio';
  if (path.startsWith('/api/v1/course/media/')) return 'image';
  if (path.startsWith('/api/v1/family/artwork')) return 'artwork';
  if (path.startsWith('/api/v1/family/exports/')) return 'export';
  if (path.startsWith('/api/v1/')) return 'api';
  return 'public';
};
// Dokploy 代理终止 TLS。只读取代理写入的单个来源地址，不转交客户端自带的内部身份头。
function sourceAddress(req) {
  const peer = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '');
  const trusted = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(peer) || peer === '::1';
  const real = req.headers['x-real-ip'];
  if (trusted && typeof real === 'string' && isIP(real)) return real;
  return isIP(peer) ? peer : '127.0.0.1';
}
// 当错误档案、撤回授权等条件导致 Worker 提前拒绝时，代理可能中途终止尚未传完的请求。
// ASR 只在本次请求的内存中收齐不超过 3 MB 的数据，包含分块上传。原始录音不写入文件或日志。
const MAX_VOICE_BYTES = 3_000_000;
async function receiveRecording(req) {
  const size = Number(req.headers['content-length'] ?? 0);
  if (size > MAX_VOICE_BYTES) {
    req.resume();
    return null;
  }
  const chunks = [];
  let received = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    received += chunk.length;
    if (received > MAX_VOICE_BYTES) {
      req.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, received);
}

function makeLog(dir, release) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return (event) => {
    const now = Date.now();
    const log = JSON.stringify({
      at: new Date(now).toISOString(),
      codeVersion: release.buildId.slice(0, 16),
      promptVersion: release.promptVersion,
      ...event,
    });
    try {
      appendFileSync(join(dir, Math.floor(now / DAY) + '.jsonl'), log + '\n', { mode: 0o600 });
    } catch {
      console.error('{"stage":"runtime","errorCode":"LOG_WRITE_FAILED"}');
    }
    if (event.errorCode) console.error(log);
    else if (event.stage === 'startup' || event.stage === 'maintenance') console.info(log);
  };
}
export function serviceConfig(env) {
  const config = configFromEnv(env);
  if (!env.DEEPSEEK_API_KEY?.trim() || !env.OPENAI_SPEECH_API_KEY?.trim())
    throw new Error('RUNTIME_CONFIG_MISSING');
  if (config.root === config.vault || !existsSync(config.root) || !existsSync(config.vault))
    throw new Error('RUNTIME_VOLUME_MISSING');
  separate(config.root, config.vault);
  const bindings = {
    DEEPSEEK_API_KEY: env.DEEPSEEK_API_KEY,
    OPENAI_SPEECH_API_KEY: env.OPENAI_SPEECH_API_KEY,
    TELLTALE_LOCAL_ILLUSTRATIONS: '1',
    TELLTALE_SECURE_COOKIES: '1',
  };
  if (env.OPENAI_TTS_VOICE) bindings.OPENAI_TTS_VOICE = env.OPENAI_TTS_VOICE;
  if (env.OPENAI_API_KEY) bindings.OPENAI_API_KEY = env.OPENAI_API_KEY;
  for (const field of [
    'ORG_ADMIN_SECRET',
    'ORG_TOTP_SECRET',
    'ORG_BUDGET_STAGE',
    'ORG_PLAN_PRICE_FEN',
    'ORG_STORY_PRICE_FEN',
    'ORG_VOICE_PRICE_FEN',
    'ORG_IMAGE_PRICE_FEN',
  ]) {
    if (env[field]) bindings[field] = env[field];
  }
  const port = Number(env.PORT ?? 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('RUNTIME_PORT_INVALID');
  return {
    ...config,
    port,
    bindings,
    bundle: resolve(env.TELLTALE_WORKER_DIR ?? 'apps/worker/.generated/bundle'),
  };
}

export async function startService(env) {
  const { root, vault, key, bindings, port, bundle } = serviceConfig(env);
  const logPath = join(root, 'operations');
  const release = readRelease(bundle, env.NODE_ENV === 'production');
  const log = makeLog(logPath, release);
  // 使用构建时的 Worker 制品。保持原命名空间与 SQLite 路径，运行中不写明文 .dev.vars 和访问日志。
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      name: 'telltale',
      compatibilityDate: '2026-10-22',
      modules: [
        { type: 'ESModule', path: join(bundle, 'index.js') },
        ...readdirSync(bundle)
          .filter((n) => n.endsWith('.wasm'))
          .map((n) => ({ type: 'CompiledWasm', path: join(bundle, n) })),
      ],
      log: new Log(LogLevel.NONE),
      logRequests: false,
      stripCfConnectingIp: false,
      bindings,
      durableObjects: {
        COURSES: { className: 'CourseRoom', useSQLite: true },
        QUOTAS: { className: 'TrafficQuota', useSQLite: true },
        FAMILIES: { className: 'FamilyStore', useSQLite: true },
        ORGANIZATIONS: { className: 'OrgStore', useSQLite: true },
      },
      resourcePersistencePath: join(root, 'v3'),
      assets: {
        directory: resolve('apps/web/dist'),
        run_worker_first: ['/api', '/api/*', '/health', '/health/*'],
        routerConfig: { has_user_worker: true },
        assetConfig: { not_found_handling: 'single-page-application' },
      },
      handleStructuredLogs(entry) {
        // 仅采集已知阶段与固定的错误类别，供应商响应、访问地址和错误正文不得写入日志。
        if (!entry.message?.startsWith('{')) return;
        let data;
        try {
          data = JSON.parse(entry.message);
        } catch {
          return;
        }
        if (!['generation', 'illustration', 'audio', 'readiness', 'safety'].includes(data.stage))
          return;
        const code = String(data.errorCode ?? '').split(':')[0];
        const event = { stage: data.stage };
        if (code)
          event.errorCode =
            /^(?:DEEPSEEK_HTTP_\d{3}|IMAGE_FLAGGED|CONTENT_INVALID|GENERATION_DEADLINE|SAFETY_UNAVAILABLE|SAFETY_REJECTED|SAFETY_INPUT_REJECTED|SAFETY_PERSONAL_INFORMATION|AUDIO_TIMEOUT|STORAGE_UNAVAILABLE)$/.test(
              code,
            )
              ? code
              : 'PROVIDER_FAILED';
        log(event);
      },
    }),
  );
  await mf.ready;
  let lastInspection = 0,
    backupAt = 0,
    checking = false,
    alerts = [];
  const maintain = async (initial) => {
    if (checking) return;
    checking = true;
    try {
      const { stdout } = await execute(
        process.execPath,
        [fileURLToPath(new URL('maintenance.mjs', import.meta.url)), initial ? 'start' : 'run'],
        {
          env: {
            TELLTALE_BACKUP_KEY: key.toString('hex'),
            TELLTALE_STATE_DIR: root,
            TELLTALE_BACKUP_DIR: vault,
          },
          timeout: 120000,
          maxBuffer: 65536,
        },
      );
      const report = JSON.parse(stdout);
      lastInspection = Date.now();
      alerts = report.alerts;
      if (initial || backupAt !== report.backupAt)
        log({ stage: 'maintenance', status: 'checked', queued: report.queued });
      backupAt = report.backupAt;
      for (const code of alerts) log({ stage: 'maintenance', errorCode: code });
      // 文件按 UTC 自然日轮转，不记录主体和访问参数。
      for (const name of readdirSync(logPath)) {
        if (/^\d+\.jsonl$/.test(name) && Number.parseInt(name, 10) * DAY <= Date.now() - 30 * DAY)
          unlinkSync(join(logPath, name));
      }
    } catch (cause) {
      alerts = ['MAINTENANCE_FAILED'];
      const detail = String(cause.stderr ?? '').match(
        /"errorCode":"((?:LEDGER|MAINTENANCE|BACKUP)_[A-Z_]+)"/,
      );
      log({ stage: 'maintenance', errorCode: detail?.[1] ?? alerts[0] });
    } finally {
      checking = false;
    }
  };
  await maintain(true);
  const timer = setInterval(() => void maintain(false), 60_000);
  timer.unref();

  const server = createServer(async (req, res) => {
    const requestId = randomUUID(),
      start = Date.now();
    const abort = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) abort.abort();
    });
    let route = 'public';
    const fail = (code, status = 503, message = '服务暂时不可用，请稍后重试。') => {
      if (!res.headersSent) {
        res.writeHead(status, {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(JSON.stringify({ error: { code, message }, requestId }));
      } else res.destroy();
    };
    try {
      const host = req.headers.host ?? '';
      if (!/^[a-z0-9.-]+(?::\d+)?$/i.test(host) || !req.url?.startsWith('/'))
        return fail('REQUEST_INVALID', 400);
      const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
      const expected = (local ? 'http' : 'https') + '://' + host;
      const url = new URL(req.url, expected);
      if (url.origin !== new URL(expected).origin) return fail('REQUEST_INVALID', 400);
      route = humanRoute(url.pathname);
      const headers = new Headers();
      if (url.pathname.startsWith('/api/v1/org/') && req.headers.authorization)
        headers.set('authorization', req.headers.authorization);
      for (const [name, value] of Object.entries(req.headers))
        if (allowedHeaders.has(name) && typeof value === 'string') headers.set(name, value);
      headers.set('cf-connecting-ip', sourceAddress(req));
      headers.set('accept-encoding', 'identity');
      const method = req.method;
      const voice =
        method === 'POST' && /^\/api\/v1\/(?:family|course)\/speech\/asr$/.test(url.pathname);
      const recording = voice ? await receiveRecording(req) : undefined;
      if (recording === null) return fail('VOICE_TOO_LARGE', 413, '录音不能超过3 MB。');
      if (recording) headers.set('content-length', String(recording.byteLength));
      const response = await mf.dispatchFetch(url.href, {
        method,
        headers,
        redirect: 'manual',
        signal: abort.signal,
        ...(method === 'GET' || method === 'HEAD'
          ? {}
          : { body: recording ?? Readable.toWeb(req), duplex: 'half' }),
      });
      if (url.pathname === '/health/ready' && response.ok) {
        const current =
          Date.now() - lastInspection < 180_000 &&
          Date.now() - backupAt < DAY &&
          alerts.length === 0;
        if (!current) {
          await response.body?.cancel();
          return fail('SERVICE_UNAVAILABLE');
        }
        res.setHeader('X-TellTale-Recovery', 'current');
        // 仅提供公开构建标识。保密配置、凭据摘要、容器实例 ID 和存储位置不通过健康接口返回。
        res.setHeader('X-TellTale-Build', release.buildId);
        res.setHeader('X-TellTale-Schema', release.schemaVersion);
        res.setHeader('X-TellTale-Prompt', release.promptVersion);
        res.setHeader('X-TellTale-Config', release.configDigest);
        if (release.commitSha) res.setHeader('X-TellTale-Revision', release.commitSha);
      }
      if (
        response.status >= 500 &&
        !response.headers.get('content-type')?.includes('application/json')
      ) {
        await response.body?.cancel();
        log({ stage: 'runtime', requestId, errorCode: 'WORKER_FAILED' });
        return fail('SERVICE_UNAVAILABLE');
      }
      // 图片、朗读和 ZIP 在响应时按流转发；保留每一枚 Set-Cookie。
      for (const [name, value] of response.headers.entries()) {
        if (
          ![
            'set-cookie',
            'connection',
            'transfer-encoding',
            'keep-alive',
            'content-encoding',
            'content-length',
          ].includes(name)
        )
          res.setHeader(name, value);
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader('Set-Cookie', cookies);
      res.setHeader('X-Request-Id', requestId);
      res.statusCode = response.status;
      if (response.body && method !== 'HEAD') await pipeline(Readable.fromWeb(response.body), res);
      else res.end();
    } catch (cause) {
      if (abort.signal.aborted) return;
      // 发生异常保留固定类别与服务位置。请求、媒体、账号及供应商原文不作为诊断字段。
      const errorCode = cause instanceof TypeError ? 'DISPATCH_TYPE_ERROR' : 'DISPATCH_FAILED';
      log({ stage: 'runtime', requestId, errorCode });
      fail('SERVICE_UNAVAILABLE');
    } finally {
      if (route !== 'public')
        log({
          stage: 'request',
          route,
          requestId,
          durationMs: Date.now() - start,
          status: abort.signal.aborted ? 499 : res.statusCode,
        });
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, env.TELLTALE_LISTEN_ADDRESS ?? '0.0.0.0', resolve);
  });
  log({ stage: 'startup', status: 'listening' });
  return async () => {
    clearInterval(timer);
    await new Promise((resolve) => server.close(resolve));
    await mf.dispose();
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const env = { ...process.env };
  // 备份密钥仅交给本地备份进程。Worker 通过明确列出的绑定获取必要服务配置。
  for (const name of [
    'DEEPSEEK_API_KEY',
    'OPENAI_API_KEY',
    'OPENAI_SPEECH_API_KEY',
    'FAMILY_SESSION_SECRET',
    'ORG_ADMIN_SECRET',
    'ORG_TOTP_SECRET',
    'TELLTALE_BACKUP_KEY',
    'TELLTALE_LEDGER_KEY',
  ])
    delete process.env[name];
  try {
    const stop = await startService(env);
    let closing = false;
    const shutdown = async () => {
      if (closing) return;
      closing = true;
      await stop();
      process.exit(0);
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  } catch (cause) {
    const code = /^(RUNTIME|BACKUP)_[A-Z_]+$/.test(cause.message)
      ? cause.message
      : 'RUNTIME_START_FAILED';
    console.error(JSON.stringify({ stage: 'startup', errorCode: code }));
    process.exit(1);
  }
}
