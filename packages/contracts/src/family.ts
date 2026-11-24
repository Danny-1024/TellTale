import validators from './generated/family.js';
import type { FamilyContractMap } from './family-schemas.js';
import type { ContractValidator } from './validator-types.js';

export type {
  ConsentKind,
  FamilyPrincipal,
  FamilySnapshot,
  FamilyCommand,
  ChildProfile,
} from './family-schemas.js';
export type FamilyValidators = {
  [Name in keyof FamilyContractMap]: ContractValidator<FamilyContractMap[Name]>;
};
export class FamilyContractValidationError extends Error {
  constructor(readonly contract: keyof FamilyContractMap) {
    // 错误只携带合同名称，不包含昵称、归属或授权请求原文。
    super(`家庭合同校验失败：${contract}`);
  }
}
export function validateFamilyContract<Name extends keyof FamilyContractMap>(
  name: Name,
  value: unknown,
): value is FamilyContractMap[Name] {
  return validators[name](value);
}
export function assertFamilyContract<Name extends keyof FamilyContractMap>(
  name: Name,
  value: unknown,
): asserts value is FamilyContractMap[Name] {
  if (!validators[name](value)) throw new FamilyContractValidationError(name);
}
