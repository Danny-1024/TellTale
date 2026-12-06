import type { FamilyContractMap } from './family-schemas.js';
import type { FamilyRecordContractMap } from './family-records.js';
import type { ContractValidator } from './validator-types.js';

export type {
  ConsentKind,
  FamilyAdult,
  FamilyPrincipal,
  FamilySnapshot,
  FamilyCommand,
  ChildProfile,
} from './family-schemas.js';
export type {
  LearningRecordAttempt,
  WordEvidence,
  LearningRecordInput,
  LearningRecord,
  ReviewItem,
  ReviewCompletionInput,
  FamilySuggestion,
  SuggestionActionInput,
  FamilyShare,
  ShareCreateInput,
  DataTask,
  DataTaskCreateInput,
  FamilyExport,
} from './family-records.js';
export type FamilyValidators = {
  [Name in keyof FamilyContractMap]: ContractValidator<FamilyContractMap[Name]>;
};
export type FamilyRecordValidators = {
  [Name in keyof FamilyRecordContractMap]: ContractValidator<FamilyRecordContractMap[Name]>;
};
export class FamilyContractValidationError extends Error {
  constructor(readonly contract: keyof FamilyContractMap | keyof FamilyRecordContractMap) {
    // 错误只携带合同名称，不包含昵称、归属或授权请求原文。
    super(`家庭合同校验失败：${contract}`);
  }
}
import validators from './generated/family.js';
import recordValidators from './generated/family-records.js';

export function validateFamilyContract<
  Name extends keyof FamilyContractMap | keyof FamilyRecordContractMap,
>(
  name: Name,
  value: unknown,
): value is Name extends keyof FamilyContractMap
  ? FamilyContractMap[Name]
  : Name extends keyof FamilyRecordContractMap
    ? FamilyRecordContractMap[Name]
    : never {
  const validator = (name in validators ? validators : recordValidators)[
    name as never
  ] as ContractValidator<unknown>;
  return validator(value);
}
export function assertFamilyContract<
  Name extends keyof FamilyContractMap | keyof FamilyRecordContractMap,
>(
  name: Name,
  value: unknown,
): asserts value is Name extends keyof FamilyContractMap
  ? FamilyContractMap[Name]
  : Name extends keyof FamilyRecordContractMap
    ? FamilyRecordContractMap[Name]
    : never {
  if (!validateFamilyContract(name, value)) throw new FamilyContractValidationError(name);
}
