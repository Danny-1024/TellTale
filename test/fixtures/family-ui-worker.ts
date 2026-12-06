import { parseCookie } from 'cookie';
import type { FamilyPrincipal } from '@telltale/contracts/family';
import worker from '../../apps/worker/src/index';
import { familyHttp } from '../../apps/worker/src/family-http';
import { FamilyStore } from '../../apps/worker/src/family';
export { FamilyStore } from '../../apps/worker/src/family';
export { CourseRoom, TrafficQuota } from '../../apps/worker/src/room';

interface TestEnv extends Env {
  FAMILIES: DurableObjectNamespace<FamilyStore>;
}
const identities: Record<string, FamilyPrincipal> = {
  a: {
    familyId: '10000000-0000-4000-8000-000000000001',
    adultId: '10000000-0000-4000-8000-000000000002',
    mode: 'adult',
  },
  b: {
    familyId: '20000000-0000-4000-8000-000000000001',
    adultId: '20000000-0000-4000-8000-000000000002',
    mode: 'adult',
  },
  child: {
    familyId: '10000000-0000-4000-8000-000000000001',
    adultId: '10000000-0000-4000-8000-000000000002',
    mode: 'child',
  },
};
export default {
  async fetch(request: Request, env: TestEnv) {
    const url = new URL(request.url);
    // 测试身份仅在此本地专用入口使用；正式Worker没有导入、开关或这些会话。
    if (!['localhost', '127.0.0.1'].includes(url.hostname))
      return new Response(null, { status: 403 });
    if (url.pathname.startsWith('/__test/login/') && request.method === 'POST') {
      const role = url.pathname.split('/').at(-1)!;
      if (!(role in identities) && role !== 'none') return new Response(null, { status: 400 });
      return Response.json(
        { isolatedTestIdentity: true },
        {
          headers: {
            'Set-Cookie': `telltale_family_fixture=${role}; Path=/; HttpOnly; SameSite=Lax`,
            'Cache-Control': 'no-store',
          },
        },
      );
    }
    if (url.pathname.startsWith('/api/v1/family')) {
      const role = parseCookie(request.headers.get('cookie') ?? '').telltale_family_fixture ?? '';
      const principal = identities[role];
      return principal
        ? familyHttp(
            request,
            { principal, csrf: `family-fixture-csrf-${role}` },
            env.FAMILIES.getByName(principal.familyId),
          )
        : familyHttp(request);
    }
    return worker.fetch(request, env);
  },
} satisfies ExportedHandler<TestEnv>;
