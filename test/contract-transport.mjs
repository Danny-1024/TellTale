import assert from 'node:assert/strict';
import { after } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../packages/contracts/package.json', import.meta.url));
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const spec = JSON.parse(
  readFileSync(new URL('../packages/contracts/dist/openapi.json', import.meta.url), 'utf8'),
);
const paths = Object.entries(spec.paths).map(([path, operations]) => ({
  pattern: new URLPattern({ pathname: path.replaceAll(/\{([A-Za-z]+)\}/g, ':$1') }),
  operations,
}));
const ajv = new Ajv({ strict: false, validateFormats: true });
addFormats(ajv, ['uuid', 'date-time']);
const validators = new Map();
const checked = new Set();
// 按操作去重，允许单独执行某一类测试。发布时通过完整运行要求所有公开操作都经过实际响应检查。
after(() => {
  const pending = Object.values(spec.paths)
    .flatMap((p) => Object.values(p))
    .map((op) => op.operationId)
    .filter((id) => !checked.has(id));
  console.log('OpenAPI checked', checked.size, 'missing', pending.join(','));
  if (process.env.TELLTALE_REQUIRE_API_COVERAGE === '1') assert.deepEqual(pending, []);
});
// 仅输出操作与合同位置，校验失败也不打印响应、私人资料或凭据。
function check(key, schema, value) {
  if (!validators.has(key))
    validators.set(key, ajv.compile({ components: spec.components, ...schema }));
  const validate = validators.get(key);
  if (!validate(value)) {
    const first = validate.errors[0];
    throw new Error(
      [key, first.schemaPath, first.keyword, first.params?.missingProperty ?? ''].join(' '),
    );
  }
}

// 包裹测试环境真实 HTTP 请求，只读副本。故意触发的非法请求和被拒绝的服务端内部操作单独断言。
export function contractTransport(worker, t) {
  const covered = new Set();
  t.after(() => t.diagnostic('实际 HTTP 合同通过 ' + covered.size + ' 个操作'));
  return async (url, options) => {
    const response = await worker.dispatchFetch(url, options);
    if (!response.ok) return response;
    const method = options.method.toLowerCase();
    const op = paths.find((entry) => entry.pattern.test(url))?.operations[method];
    assert(op, '实际服务存在未登记的成功操作');
    const name = op.operationId;
    const headers = new Headers(options.headers);
    for (const param of op.parameters) {
      if (!param.required) continue;
      if (param.in === 'header') assert(headers.get(param.name), name + ' 缺少 ' + param.name);
      if (param.in === 'query')
        assert(new URL(url).searchParams.has(param.name), name + ' 缺少 ' + param.name);
    }
    const request = op.requestBody?.content;
    if (request) {
      const media = headers.get('content-type')?.split(';')[0];
      assert(request[media], name + ' 输入类型错误');
      if (media === 'application/json')
        check(name + ' input', request[media].schema, JSON.parse(options.body));
    }
    const output = op.responses[response.status];
    assert(output, name + ' 成功状态不一致');
    const type = response.headers.get('content-type')?.split(';')[0];
    if (output.content) {
      assert(output.content[type], name + ' 返回类型不一致');
      if (type === 'application/json')
        check(name + ' output', output.content[type].schema, await response.clone().json());
    }
    covered.add(name);
    checked.add(name);
    return response;
  };
}
