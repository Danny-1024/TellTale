import { DurableObject } from 'cloudflare:workers';
import { z } from 'zod';
import { OrgIdentity } from './org-identity';
import { OrgClassroom } from './org-classroom';
import { OrgBooks } from './org-books';
import { OrgImpact } from './org-impact';
import { OrgService } from './org-service';
import { OrgPlans, type OrgPlanEnv } from './org-plans';
import { HttpError, requireCondition } from './security';

const request = z.strictObject({
  operationId: z.uuid(),
  expectedVersion: z.int().nonnegative(),
  data: z.record(z.string(), z.unknown()),
});
type Config = Env & OrgPlanEnv & { ORG_ADMIN_SECRET?: string; ORG_TOTP_SECRET?: string };
const identityActions = new Set([
  'admin',
  'invite',
  'redeem',
  'login',
  'members',
  'audit',
  'revoke',
  'logout',
]);
const planActions = new Set([
  'generate',
  'edit',
  'plan',
  'plans',
  'switch',
  'budget',
  'reconcile',
  'ledger',
]);
const privatePlans = new Set(['generate', 'edit', 'plan', 'plans']);
type Reply = { status: number; body: unknown };
function denied(error: unknown): Reply {
  if (error instanceof z.ZodError)
    return {
      status: 400,
      body: { error: { code: 'ORG_INPUT', message: '请检查输入内容及格式。' } },
    };
  if (error instanceof HttpError)
    return { status: error.status, body: { error: { code: error.code, message: error.message } } };
  throw error;
}

// 机构和家庭使用不同的 DO 命名空间。同一执行点保证邀请兑换及平台总预算不会按机构重复放行。
export class OrgStore extends DurableObject<Config> {
  private identity: OrgIdentity;
  private plans: OrgPlans;
  private classroom: OrgClassroom;
  private books: OrgBooks;
  private impact: OrgImpact;
  private service: OrgService;
  constructor(ctx: DurableObjectState, env: Config) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    this.identity = new OrgIdentity(sql, env);
    this.plans = new OrgPlans(sql, env);
    this.books = new OrgBooks(sql, env);
    const stage = env.ORG_BUDGET_STAGE === 'pilot' ? 'pilot' : 'test';
    this.service = new OrgService(sql, stage);
    this.impact = new OrgImpact(sql, stage, this.service);
    this.classroom = new OrgClassroom(
      sql,
      (m, id) => this.plans.get(m, id),
      env.ORG_BUDGET_STAGE === 'pilot' ? 'pilot' : 'test',
    );
  }
  async dispatch(action: string, raw: unknown, token: string, ip: string) {
    const result = await this.handle(action, raw, token, ip);
    return { status: result.status, body: JSON.stringify(result.body) };
  }
  private async handle(action: string, raw: unknown, token: string, ip: string): Promise<Reply> {
    try {
      const { data, operationId, expectedVersion } = request.parse(raw);
      if (identityActions.has(action)) {
        requireCondition(expectedVersion === 0, 409, 'ORG_VERSION', '请重新读取。');
        return this.ctx.storage.transactionSync(() => {
          try {
            return {
              status: 200,
              body: this.identity.execute(action, data, token, ip, operationId),
            };
          } catch (e) {
            return denied(e);
          }
        });
      }
      const member = this.identity.require(token);
      if (action.startsWith('photo-')) {
        requireCondition(!this.classroom.locked(member), 403, 'CLASS_ACTIVE', '请先结束儿童课堂。');
        return {
          status: 200,
          body: this.ctx.storage.transactionSync(() =>
            this.books.photos.execute(action, data, member, operationId, expectedVersion),
          ),
        };
      }
      if (action.startsWith('impact-') || action.startsWith('service-')) {
        requireCondition(!this.classroom.locked(member), 403, 'CLASS_ACTIVE', '请先结束儿童课堂。');
        const handler = action.startsWith('impact-') ? this.impact : this.service;
        return {
          status: 200,
          body: this.ctx.storage.transactionSync(() =>
            handler.execute(action, data, member, operationId, expectedVersion),
          ),
        };
      }
      if (action === 'book' || action.startsWith('book-')) {
        const body = await this.books.execute(
          action,
          data,
          member,
          operationId,
          expectedVersion,
          (sessionId) =>
            this.classroom.execute(
              'session',
              { sessionId },
              this.identity.require(token),
              operationId,
              0,
            ) as import('@telltale/contracts').OrgSession,
          (planId) => this.plans.get(member, planId),
        );
        return { status: 200, body };
      }
      if (planActions.has(action)) {
        const reauthorize = () => {
          const current = this.identity.require(token);
          requireCondition(
            !this.classroom.locked(current),
            403,
            'CLASS_ACTIVE',
            '请先结束儿童课堂。',
          );
          requireCondition(
            !privatePlans.has(action) || current.role === 'volunteer',
            403,
            'ORG_GROUP',
            '请使用志愿者账号备课。',
          );
        };
        const body = await this.plans.execute(
          action,
          data,
          member,
          operationId,
          expectedVersion,
          reauthorize,
        );
        reauthorize();
        return { status: 200, body };
      }
      return this.ctx.storage.transactionSync(() => {
        try {
          const body = this.classroom.execute(action, data, member, operationId, expectedVersion);
          if (action === 'consent') this.impact.purge();
          if (action === 'advance' && body && 'phase' in body)
            this.impact.capture(body, String(data.command), Number(data.games ?? 0));
          if (action === 'advance' && body && 'phase' in body && body.phase === 'cleaned')
            this.books.clear(body.sessionId);
          return { status: 200, body };
        } catch (e) {
          // 口令失败次数须提交；其他异常回滚整个写入。
          if (e instanceof HttpError && ['CLASS_LOCKED', 'CLASS_CODE_REQUIRED'].includes(e.code))
            return denied(e);
          throw e;
        }
      });
    } catch (error) {
      return denied(error);
    }
  }
}
