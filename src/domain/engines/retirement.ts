/**
 * Retirement projection engine.
 *
 * `projectRetirement` is a verbatim port of `retirementProject` from the legacy
 * build (index.html:349): monthly compounding of a fixed contribution,
 * `x ← x·(1+r)^(1/12) + monthly`, one point per year. The loop structure is kept
 * exactly rather than replaced with a closed-form FV so results stay bit-for-bit
 * comparable with the old build.
 *
 * `projectAssetsAtAge` and `projectAgeReachingTarget` port the closed-form FV
 * and its inverse from index.html:441 and :459. What changed is only the target
 * they measure against: the legacy `requiredNestEgg` derived it as
 * `monthlyIncome × targetReplacementRatio × 12 × 20`, producing the 4.8%
 * progress reading that contradicted the 102% on the same screen (Task 0 risk
 * R2). The target is now an explicit profile field.
 */

import type { EmployeeFinancialProfile, RetirementProjectionPoint } from '@/domain/types';

export interface ProjectRetirementInput {
  /** Age today. */
  age: number;
  /** Age at which contributions stop. */
  retireAge: number;
  /** Total monthly contribution (employer + employee). */
  monthly: number;
  /** Opening balance. */
  start: number;
  /** Expected annual return as a decimal, e.g. 0.05. */
  r: number;
}

export interface ProjectRetirementResult {
  points: RetirementProjectionPoint[];
  /** Balance at `retireAge`. */
  final: number;
  years: number;
}

export function projectRetirement({
  age,
  retireAge,
  monthly,
  start,
  r,
}: ProjectRetirementInput): ProjectRetirementResult {
  const years = Math.max(1, retireAge - age);
  const points: RetirementProjectionPoint[] = [{ yearOffset: 0, age, assets: start }];

  let x = start;
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) x = x * Math.pow(1 + r, 1 / 12) + monthly;
    points.push({ yearOffset: y, age: age + y, assets: x });
  }

  return { points, final: x, years };
}

/** Total monthly contribution: employer + employee. */
export function monthlyContribution(profile: EmployeeFinancialProfile): number {
  return profile.monthlyEmployerContribution + profile.monthlyEmployeeContribution;
}

/**
 * Progress toward the retirement goal, 0–100.
 * `totalAssets / retirementTargetAssets`. For the canonical demo profile this
 * is 814,000 / 2,400,000 = 33.9%.
 */
export function retirementProgressPct(profile: EmployeeFinancialProfile): number {
  if (profile.retirementTargetAssets <= 0) return 0;
  return (profile.totalAssets / profile.retirementTargetAssets) * 100;
}

/**
 * Closed-form FV at a given age. @legacy projectAssetsAtAge (index.html:441).
 * `FV = PV·(1+r)^n + PMT·(((1+r)^n − 1) / r)`, r monthly, n months.
 */
export function projectAssetsAtAge(profile: EmployeeFinancialProfile, age: number): number {
  const n = Math.max(0, (age - profile.currentAge) * 12);
  const r = profile.assumedAnnualReturnRate / 12;
  const pmt = monthlyContribution(profile);
  const pv = profile.totalAssets;

  if (n === 0) return pv;
  if (r === 0) return pv + pmt * n;

  const growth = Math.pow(1 + r, n);
  return pv * growth + pmt * ((growth - 1) / r);
}

/**
 * Age at which assets first reach the retirement target, by inverting the FV
 * formula. @legacy projectRetirementAge (index.html:459).
 *
 * Returns `currentAge` when the target is already met, and `Infinity` when it
 * is unreachable at the current contribution and return rate.
 */
export function projectAgeReachingTarget(profile: EmployeeFinancialProfile): number {
  const target = profile.retirementTargetAssets;
  const pv = profile.totalAssets;
  if (pv >= target) return profile.currentAge;

  const r = profile.assumedAnnualReturnRate / 12;
  const pmt = monthlyContribution(profile);

  let n: number;
  if (r === 0) {
    if (pmt <= 0) return Infinity;
    n = (target - pv) / pmt;
  } else {
    const k = pmt / r;
    const numerator = target + k;
    const denominator = pv + k;
    if (denominator <= 0 || numerator <= 0) return Infinity;
    const x = numerator / denominator;
    if (x <= 1) return profile.currentAge;
    n = Math.log(x) / Math.log(1 + r);
  }

  return profile.currentAge + n / 12;
}

/**
 * The accumulation-phase return assumed where a screen does not collect one as
 * an input (onboarding). Resolved to 5.0%; the retirement calculator exposes it
 * as an editable field per 06_SCREEN_SPECS.md.
 */
export const ONBOARDING_ASSUMED_ANNUAL_RETURN = 0.05;
