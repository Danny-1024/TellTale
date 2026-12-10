export interface OrgMember {
  orgId: string;
  memberId: string;
  role: 'admin' | 'volunteer';
  groupId: string;
}
export interface OrgPlanInput {
  theme: string;
  grade: number;
  size: number;
  level: '英语起步' | '能读短句' | '能讲故事';
  minutes: 20 | 25 | 30;
}
export interface OrgStep {
  title: string;
  minutes: number;
  action: string;
  prompt: string;
  backup: string;
}
export interface OrgPlan extends OrgPlanInput {
  planId: string;
  groupId: string;
  version: number;
  source: 'preset' | 'deepseek' | 'fallback';
  steps: OrgStep[];
}
export interface OrgSession {
  cancelled?: true;
  steps?: OrgStep[];
  sessionId: string;
  activityId: string;
  groupId: string;
  planId: string;
  planVersion: number;
  size: number;
  minutes: number;
  phase: 'prepared' | 'learning' | 'paused' | 'closed' | 'cleaned';
  version: number;
  turn: number;
  elapsedMs: number;
  runningSince: number | null;
}
export type OrgPurpose = 'learning' | 'save' | 'publish';
export interface OrgConsent {
  learnerRef: string;
  purpose: OrgPurpose;
  granted: boolean;
  version: number;
}
export interface OrgRequest {
  operationId: string;
  expectedVersion: number;
  data: unknown;
}
