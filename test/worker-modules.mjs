import { readdirSync } from 'node:fs';
import path from 'node:path';

// Miniflare 5 需要明确列出 Wrangler 输出的所有独立模块，保留编译后的文件名及引用关系。
export function workerModules(directory, entry) {
  return [
    { type: 'ESModule', path: path.join(directory, entry) },
    ...readdirSync(directory)
      .filter((name) => name.endsWith('.wasm'))
      .map((name) => ({ type: 'CompiledWasm', path: path.join(directory, name) })),
  ];
}
