import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { productPolicy } from '../src/release.ts';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const root = fileURLToPath(new URL('../../../', import.meta.url));

// 构建与验收都只遍历明确允许的输入。环境文件、用户卷、临时资料和 Git 历史不参与摘要。
export function releaseIdentity(commitSha = '') {
  if (commitSha && !/^[a-f0-9]{40}$/.test(commitSha)) throw new Error('RELEASE_COMMIT_INVALID');
  const list = [
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.base.json',
    'wrangler.jsonc',
    'Dockerfile',
    'docker-entrypoint.sh',
    'apps/worker/package.json',
    'apps/web/package.json',
    'apps/web/index.html',
    'apps/web/vite.config.ts',
    'apps/web/tsconfig.app.json',
    'apps/worker/tsconfig.json',
    'packages/contracts/tsconfig.build.json',
    'packages/contracts/package.json',
  ];
  for (const folder of [
    'apps/worker/operations',
    'apps/worker/src',
    'apps/web/src',
    'apps/web/scripts',
    'apps/web/public',
    'packages/contracts/src',
    'packages/contracts/scripts',
  ]) {
    const dir = join(root, folder);
    for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (!file.isFile() || file.name.startsWith('.')) continue;
      list.push(join(file.parentPath, file.name).slice(root.length).replaceAll('\\', '/'));
    }
  }
  const sources = list.sort().map((name) => [name, sha(readFileSync(join(root, name)))]);
  const config = {
    ...productPolicy,
    storage: 'sqlite-do',
    illustrations: 'local',
    transport: 'workerd',
    backupDays: 30,
  };
  return {
    version: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version,
    commitSha: commitSha || null,
    buildId: sha(JSON.stringify(sources)),
    schemaVersion: productPolicy.schemaVersion,
    promptVersion: productPolicy.promptVersion,
    configuration: config,
    configDigest: sha(JSON.stringify(config)),
  };
}

// 不允许镜像缺少版本信息。开发时才从源码即时计算，保持本地和正式启动方式可区分。
export function readRelease(bundle, production = true) {
  const file = join(bundle, 'release.json');
  if (!existsSync(file)) {
    if (production) throw new Error('RELEASE_REQUIRED');
    return releaseIdentity();
  }
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  if (
    !/^[0-9a-f]{64}$/.test(manifest.buildId) ||
    !(manifest.commitSha === null || /^[0-9a-f]{40}$/.test(manifest.commitSha)) ||
    manifest.schemaVersion !== productPolicy.schemaVersion ||
    manifest.promptVersion !== productPolicy.promptVersion ||
    manifest.configDigest !== sha(JSON.stringify(manifest.configuration)) ||
    !Object.entries(productPolicy).every(
      ([field, value]) => manifest.configuration[field] === value,
    )
  )
    throw new Error('RELEASE_INCONSISTENT');
  return manifest;
}

// Docker 构建上下文不需要 .git。若构建平台未传提交号，交付时用公开检出的 buildId 关联实际提交。
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = releaseIdentity(process.argv[2] ?? '');
  const json = JSON.stringify(result, null, 2) + '\n';
  if (process.argv[3]) writeFileSync(process.argv[3], json);
  else process.stdout.write(json);
}
