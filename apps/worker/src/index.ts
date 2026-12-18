import { speechConfigured } from './speech';
import { productPolicy } from './release';
import { legacyEnvironment } from './org-budget';
import { publicCourseRoutes } from './course-requests';
import type { LiveResponse } from '@telltale/contracts';
import { COURSE_AUDIO_PATH, COURSE_MEDIA_PATH, TELLTALE_VERSION } from '@telltale/contracts';
import { parseCookie, stringifySetCookie } from 'cookie';
import { z } from 'zod';
import {
  createSchema,
  secureCookies,
  digest,
  HttpError,
  randomToken,
  readJson,
  requireCondition,
  requireQuota,
  uuid,
} from './security';
import type { IllustrationEnvironment } from './openai-images';
import { createClassLock } from './class-code';
import { recipientHttp } from './shared';
import { familyHttp } from './family-http';
import { classSpeechHttp, familySpeechHttp } from './speech-http';
import { accountHttp, readAccount, requireWrite, unwrap, verifyAdult } from './account-http';
export { CourseRoom, TrafficQuota } from './room';
export { FamilyStore } from './family';
export { OrgStore } from './org-store';
export default {
  async fetch(request: Request, env: IllustrationEnvironment): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    const headers = {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    };

    if (pathname === '/health/ready') {
      if (!['GET', 'HEAD'].includes(request.method))
        return Response.json(
          { error: 'Method not allowed' },
          { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } },
        );
      const configured = Boolean(
        env.DEEPSEEK_API_KEY &&
        speechConfigured(env) &&
        (env.OPENAI_API_KEY || env.TELLTALE_LOCAL_ILLUSTRATIONS === '1'),
      );
      let ready = false;
      try {
        // 读写独立的探测对象，绝不读用户档案、触发付费模型调用或在响应中暴露缺少哪项凭据。
        ready =
          configured &&
          Boolean(env.FAMILIES && env.COURSES) &&
          (await env.QUOTAS.getByName('readiness').ready());
      } catch {
        console.error(JSON.stringify({ stage: 'readiness', errorCode: 'STORAGE_UNAVAILABLE' }));
      }
      const response = Response.json(
        {
          status: ready ? 'ready' : 'unavailable',
          service: 'telltale-api',
          version: TELLTALE_VERSION,
          requestId: crypto.randomUUID(),
        },
        { status: ready ? 200 : 503, headers },
      );
      return request.method === 'HEAD'
        ? new Response(null, { status: response.status, headers: response.headers })
        : response;
    }
    if (pathname === '/health/live') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return Response.json(
          { error: 'Method not allowed' },
          { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } },
        );
      }
      const body: LiveResponse = {
        status: 'alive',
        service: 'telltale-api',
        requestId: crypto.randomUUID(),
      };
      const response = Response.json(body, { headers });
      return request.method === 'HEAD'
        ? new Response(null, { headers: response.headers })
        : response;
    }

    if (!pathname.startsWith('/api/v1/'))
      return Response.json({ error: 'Not found' }, { status: 404, headers });
    // 旧版 ASR 由 HTTP 层直接调用，必须与 CourseRoom 一同隔离。
    if (!pathname.startsWith('/api/v1/org/')) env = legacyEnvironment(env);
    try {
      if (pathname === '/api/v1/capabilities' && request.method === 'GET')
        return Response.json(
          {
            generation: Boolean(env.DEEPSEEK_API_KEY),
            illustrations: Boolean(env.OPENAI_API_KEY || env.TELLTALE_LOCAL_ILLUSTRATIONS === '1'),
            illustrationSource: env.OPENAI_API_KEY
              ? 'openai'
              : env.TELLTALE_LOCAL_ILLUSTRATIONS === '1'
                ? 'local'
                : null,
            model: productPolicy.lessonModel,
            family: true,
            speech: Boolean(speechConfigured(env)),
            version: TELLTALE_VERSION,
          },
          { headers },
        );
      const account = await readAccount(request, env);
      if (pathname.startsWith('/api/v1/org/')) {
        requireCondition(!account, 403, 'FAMILY_ACTIVE', '请先退出家庭模式。');
        requireCondition(request.method === 'POST', 405, 'METHOD', '请使用 POST 提交。');
        requireWrite(request);
        const input = await readJson(
          request,
          pathname === '/api/v1/org/book-asr'
            ? 4010000
            : pathname === '/api/v1/org/photo-save'
              ? 1060000
              : undefined,
        );
        const ip = await digest(request.headers.get('cf-connecting-ip') ?? 'local');
        const token =
          /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
        const result = await env.ORGANIZATIONS.getByName('organizations-v1').dispatch(
          pathname.slice('/api/v1/org/'.length),
          input,
          token,
          ip,
        );
        return new Response(result.body, {
          status: result.status,
          headers: { ...headers, 'Content-Type': 'application/json' },
        });
      }
      if (pathname.startsWith('/api/v1/shared/')) {
        requireCondition(
          account?.principal.mode !== 'child',
          403,
          'ADULT_REQUIRED',
          '请由成人退出儿童课堂后查看。',
        );
        return await recipientHttp(request, env);
      }
      if (
        [
          '/api/v1/family/session',
          '/api/v1/family/invitations',
          '/api/v1/family/record-access',
        ].includes(pathname)
      )
        return await accountHttp(request, env, account);
      if (/^\/api\/v1\/(family|children|consents)(?:\/|$)/.test(pathname)) {
        const service = account ? env.FAMILIES.getByName(account.principal.familyId) : undefined;
        if (pathname.startsWith('/api/v1/family/speech/')) {
          if (account) {
            requireCondition(
              account.principal.mode === 'adult',
              403,
              'ADULT_REQUIRED',
              '请由成人进行录音操作。',
            );
            requireCondition(
              pathname.endsWith('/asr'),
              403,
              'COURSE_REQUIRED',
              '请在已审核的课堂中播放朗读。',
            );
            requireWrite(request, account);
            requireCondition(
              account.childId && account.courseId,
              403,
              'COURSE_REQUIRED',
              '请从家庭档案开始一节课。',
            );
            const retryAt = await env.QUOTAS.getByName(
              'speech:' + account.principal.familyId,
            ).reserveOrRetryAt('asr', 30, 3600000, crypto.randomUUID());
            requireQuota(retryAt, '家庭转写', '也可以继续使用文字输入。');
          }
          return await familySpeechHttp(request, env, account, service, {
            async verifyCourse() {
              const latest = await readAccount(request, env);
              requireCondition(
                latest &&
                  account &&
                  latest.principal.mode === 'adult' &&
                  latest.sessionHash === account.sessionHash &&
                  latest.courseId &&
                  latest.courseId === account.courseId &&
                  latest.childId === account.childId,
                403,
                'COURSE_REQUIRED',
                '请重新选择家庭课堂。',
              );
              const cookieName = secureCookies(request, env)
                ? '__Host-telltale_session'
                : 'telltale_session';
              const [id, secret] = (
                parseCookie(request.headers.get('cookie') ?? '')[cookieName] ?? ''
              ).split('.');
              requireCondition(
                id === latest.courseId &&
                  secret &&
                  (await env.COURSES.getByName(id).allowsRecording(
                    await digest(secret),
                    latest.sessionHash,
                  )),
                403,
                'COURSE_REQUIRED',
                '请在准备故事时确认录音。',
              );
            },
          });
        }
        if (account && service && account.principal.mode === 'adult') {
          if (request.method === 'GET' && pathname === '/api/v1/family/artwork') {
            const params = new URL(request.url).searchParams;
            const childId = uuid.parse(params.get('childId')),
              recordId = uuid.parse(params.get('recordId'));
            const bytes = unwrap(
              await service.artwork(
                account.principal,
                account.sessionHash,
                await digest(request.headers.get('x-record-view') ?? ''),
                childId,
                recordId,
              ),
            );
            return new Response(bytes, {
              headers: {
                ...headers,
                'Content-Type': 'image/png',
                'Content-Disposition': 'attachment; filename="telltale-book-' + recordId + '.png"',
                'Cross-Origin-Resource-Policy': 'same-origin',
              },
            });
          }
          if (
            request.method === 'GET' &&
            /^\/api\/v1\/family\/(records|reviews|suggestion|shares)$/.test(pathname)
          ) {
            const childId = new URL(request.url).searchParams.get('childId') ?? '';
            unwrap(
              await service.accountAction(
                account.principal.familyId,
                account.sessionHash,
                'verifyView',
                '',
                await digest(request.headers.get('x-record-view') ?? ''),
                childId,
              ),
            );
          }
          if (
            request.method !== 'GET' &&
            /^\/api\/v1\/family\/(data-tasks|shares)(?:\/|$)/.test(pathname)
          )
            await verifyAdult(request, env, account);
          // 家庭正式记录与复习结果只接收学习运行实例的服务端提交。
          if (
            request.method === 'POST' &&
            ['/api/v1/family/records', '/api/v1/family/reviews/complete'].includes(pathname)
          )
            throw new HttpError(403, 'COURSE_REQUIRED', '请在新的家庭课堂完成练习。');
        }
        return familyHttp(request, account, service, async () => {
          if (account) await verifyAdult(request, env, account);
        });
      }
      const url = new URL(request.url);
      const audioId = pathname.startsWith(COURSE_AUDIO_PATH)
        ? uuid.safeParse(pathname.slice(COURSE_AUDIO_PATH.length)).data
        : undefined;
      const assetId = pathname.startsWith(COURSE_MEDIA_PATH)
        ? uuid.safeParse(pathname.slice(COURSE_MEDIA_PATH.length)).data
        : undefined;
      const routes = ['session', 'capabilities', 'course/speech/asr', ...publicCourseRoutes];
      requireCondition(
        audioId || assetId || routes.includes(pathname.slice('/api/v1/'.length)),
        404,
        'NOT_FOUND',
        '找不到该操作。',
      );
      const write = request.method === 'POST';
      requireCondition(
        write || request.method === 'GET',
        405,
        'METHOD_NOT_ALLOWED',
        '请求方法不支持。',
      );
      if (write)
        requireCondition(
          request.headers.get('origin') === url.origin &&
            request.headers.get('x-telltale-request') === '1',
          403,
          'ORIGIN_INVALID',
          '请求来源验证失败。',
        );
      const classVoice = pathname === '/api/v1/course/speech/asr';
      const input = write && !classVoice ? await readJson(request) : null;
      const cookieName = secureCookies(request, env)
        ? '__Host-telltale_session'
        : 'telltale_session';
      if (pathname === '/api/v1/session' && write) {
        const data = createSchema.parse(input);
        if (data.kind === 'family') {
          requireCondition(account, 401, 'SESSION_EXPIRED', '请先登录家庭。');
          requireCondition(
            account.principal.mode === 'adult',
            403,
            'ADULT_REQUIRED',
            '进行中的家庭课程结束后才能切换儿童。',
          );
          requireWrite(request, account);
        }
        if (data.kind !== 'family')
          requireCondition(
            !account,
            403,
            'FAMILY_ACTIVE',
            '请从家庭档案开始课程，或先退出家庭再使用临时课堂。',
          );
        const ipHash = await digest(
          data.kind === 'family'
            ? 'family:' + account!.principal.familyId
            : (request.headers.get('cf-connecting-ip') ?? 'local'),
        );
        const retryAt = await env.QUOTAS.getByName(`creation:${ipHash}`).reserveOrRetryAt(
          'creation',
          data.kind === 'family' ? 24 : 5,
          60 * 60_000,
          crypto.randomUUID(),
        );
        requireQuota(retryAt, '创建课程');
        const id = crypto.randomUUID();
        const secret = randomToken();
        const family =
          data.kind === 'family'
            ? unwrap(
                await env.FAMILIES.getByName(account!.principal.familyId).openCourse(
                  account!.principal.familyId,
                  account!.sessionHash,
                  id,
                  data.childId,
                  data.reviewKeys,
                ),
              )
            : undefined;
        const slot = 'classroom:' + ipHash;
        if (data.kind !== 'family')
          requireCondition(
            await env.QUOTAS.getByName(slot).claimClass(id, Date.now() + 15 * 60_000),
            429,
            'CLASS_CAPACITY',
            '同一来源最多同时使用两间临时课堂，请先关闭其他课堂。',
          );
        const response = await env.COURSES.getByName(id)
          .initialize({
            // 绑定和初始化跨对象进行，初始化失败时只释放本次取得的位置。
            ...(family ? { family } : {}),
            ...(data.kind !== 'family'
              ? {
                  classLock: createClassLock(await digest(data.adultCode), slot),
                  ...(data.kind === 'class' && data.groupSize ? { groupSize: data.groupSize } : {}),
                }
              : {}),
            id,
            cookieHash: await digest(secret),
            kind: data.kind,
            settings: data.settings,
          })
          .catch(async (cause: unknown) => {
            if (family)
              await env.FAMILIES.getByName(family.familyId).releaseCourse(family.sessionHash, id);
            else await env.QUOTAS.getByName(slot).releaseClass(id);
            throw cause;
          });
        // 初始化期间另一名成人可能已经撤回授权，释放刚创建的临时数据，避免留下不可达课堂。
        if (family) {
          const current = await env.FAMILIES.getByName(family.familyId).accountSession(
            family.familyId,
            family.sessionHash,
          );
          if (
            !current.ok ||
            current.value.courseId !== id ||
            current.value.childId !== family.childId
          ) {
            await env.COURSES.getByName(id).revokeFamilyCourse(family.familyId);
            throw new HttpError(409, 'COURSE_CHANGED', '家庭课堂已失效，请重新选择儿童。');
          }
        }
        return Response.json(response, {
          status: 201,
          headers: {
            ...headers,
            'Set-Cookie': stringifySetCookie({
              name: cookieName,
              value: `${id}.${secret}`,
              httpOnly: true,
              secure: secureCookies(request, env),
              sameSite: 'lax',
              path: '/',
              maxAge: 4 * 60 * 60,
            }),
          },
        });
      }
      const cookie = parseCookie(request.headers.get('cookie') ?? '')[cookieName];
      requireCondition(
        cookie && /^[0-9a-f-]{36}\.[0-9a-f]{64}$/.test(cookie),
        401,
        'SESSION_EXPIRED',
        '请成人准备一节新课。',
      );
      const [id, secret] = cookie.split('.');
      if (classVoice) {
        requireCondition(write && !account, 403, 'CLASS_REQUIRED', '请使用免注册临时课堂。');
        let charged = false;
        const identity = {
          cookieHash: await digest(secret!),
          csrf: request.headers.get('x-csrf-token') ?? '',
          runtime: '',
          adultProof: await digest(request.headers.get('x-adult-code') ?? ''),
        };
        return await classSpeechHttp(request, env, async () => {
          const checked = await env.COURSES.getByName(id!).handle('verify-asr', {}, identity, '');
          if (!checked.ok) {
            const { error } = await checked.json<{ error: { code: string; message: string } }>();
            throw new HttpError(checked.status, error.code, error.message);
          }
          // 口令、来源和本课状态均通过后才消耗额度，转写后的二次检查不重复计数。
          if (!charged) {
            const retryAt = await env.QUOTAS.getByName('class-voice:' + id).reserveOrRetryAt(
              'asr',
              10,
              3600000,
              crypto.randomUUID(),
            );
            requireQuota(retryAt, '本课转写', '也可以继续使用文字输入。');
            charged = true;
          }
        });
      }
      const action = audioId
        ? 'play'
        : assetId
          ? 'media'
          : pathname === '/api/v1/session'
            ? 'session'
            : pathname.startsWith('/api/v1/course/')
              ? pathname.slice('/api/v1/course/'.length)
              : '';
      requireCondition(
        action &&
          (['session', 'review', 'report', 'media', 'play'].includes(action)
            ? request.method === 'GET'
            : write),
        404,
        'NOT_FOUND',
        '找不到该操作。',
      );
      const response = await env.COURSES.getByName(id!).handle(
        action,
        audioId ?? assetId ?? input,
        {
          cookieHash: await digest(secret!),
          csrf: request.headers.get('x-csrf-token') ?? '',
          runtime: request.headers.get('x-runtime-token') ?? '',
          ...(account && account.courseId === id
            ? {
                account: {
                  sessionHash: account.sessionHash,
                  mode: account.principal.mode,
                  childId: account.childId,
                },
              }
            : {}),
          ...(action === 'unlock'
            ? { adultProof: await digest(request.headers.get('x-adult-code') ?? '') }
            : {}),
        },
        await digest(`${action}:${JSON.stringify(input)}`),
      );
      const secured = new Response(response.body, response);
      for (const [key, value] of Object.entries(headers)) secured.headers.set(key, value);
      if (action === 'close' && response.ok)
        secured.headers.set(
          'Set-Cookie',
          stringifySetCookie({
            name: cookieName,
            value: '',
            path: '/',
            httpOnly: true,
            secure: secureCookies(request, env),
            sameSite: 'lax',
            maxAge: 0,
          }),
        );
      return secured;
    } catch (error) {
      if (error instanceof HttpError) return error.toResponse(headers);
      if (error instanceof z.ZodError)
        return Response.json(
          { error: { code: 'INPUT_INVALID', message: '填写内容不符合要求，请检查后重试。' } },
          { status: 400, headers },
        );
      throw error;
    }
  },
} satisfies ExportedHandler<IllustrationEnvironment>;
