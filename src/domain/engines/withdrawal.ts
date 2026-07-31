/**
 * Dynamic withdrawal engine — verbatim port of `withdrawalProject`
 * (index.html:359): monthly `x ← x·(1+r)^(1/12) − monthly`, stopping at
 * depletion or `maxAge`.
 *
 * The post-retirement default return (4%) is lower than the accumulation
 * assumption (5%) by design — SYSTEM-OVERVIEW.md §4.4 documents it as a
 * deliberately more conservative post-retirement allocation, not a
 * contradiction. It is an editable input on the calculator either way.
 */

import type { WithdrawalProjectionPoint } from '@/domain/types';

export interface ProjectWithdrawalInput {
  /** Opening balance at `age`. */
  asset: number;
  /** Age at which withdrawals begin. */
  age: number;
  /** Monthly withdrawal amount. */
  monthly: number;
  /** Expected annual return as a decimal, e.g. 0.04. */
  r: number;
  /** Legacy horizon cap. */
  maxAge?: number;
}

export interface ProjectWithdrawalResult {
  points: WithdrawalProjectionPoint[];
  /** Age at which assets reach zero, or `maxAge` when they never do. */
  depletionAge: number;
  years: number;
  /** True when the balance survives to `maxAge`. */
  sustainable: boolean;
}

export function projectWithdrawal({
  asset,
  age,
  monthly,
  r,
  maxAge = 100,
}: ProjectWithdrawalInput): ProjectWithdrawalResult {
  const points: WithdrawalProjectionPoint[] = [{ age, assets: asset }];
  let x = asset;
  let depleteAge: number | null = null;

  for (let y = 1; y <= maxAge - age; y++) {
    for (let m = 0; m < 12; m++) x = x * Math.pow(1 + r, 1 / 12) - monthly;
    points.push({ age: age + y, assets: Math.max(0, x) });
    if (x <= 0 && depleteAge === null) {
      depleteAge = age + y;
      break;
    }
  }

  const depletionAge = depleteAge ?? maxAge;
  return {
    points,
    depletionAge,
    years: depletionAge - age,
    sustainable: depleteAge === null,
  };
}

export const DEFAULT_WITHDRAWAL_RETURN = 0.04;
export const WITHDRAWAL_MAX_AGE = 100;
