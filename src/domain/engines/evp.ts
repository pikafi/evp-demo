/**
 * EVP retention engine — verbatim port of `evpEngine()` and `tierP0()`
 * (index.html:193–220, DEV_03 v2 / ROI_calculator_v8).
 *
 * The seven-step calculation and every constant are preserved exactly —
 * variable names match the legacy source so results stay diffable. Per
 * SYSTEM-OVERVIEW.md §4.1 this has a validated fixture: N=500, S=1,200,000,
 * T0=18, k=1, standard tier, r=0.10 → dT=3.24pp, MOIC=2.37x, payback Y7.4.
 * That fixture is the regression test for this module.
 */

import type { Employee, EvpInputs, EvpMetrics, EvpTier } from '@/domain/types';

/** @legacy _E — index.html:185. Black-box engine constants; never surfaced in the UI. */
const ENGINE = {
  T: 10,
  beta: 1.2,
  lag1: 0.5,
  stressRate: 0.6,
  prodDrag: 0.12,
  genZBoost: 0.006,
  genZBase: 30,
} as const;

/** @legacy TIERS — index.html:186. */
export const EVP_TIERS: EvpTier[] = [
  { key: 'basic', label: '基礎方案', perPerson: 18000 },
  { key: 'standard', label: '標準方案', perPerson: 36000 },
  { key: 'premium', label: '進階方案', perPerson: 60000 },
];

/** @legacy tierP0 — index.html:191. Rounded to the nearest NT$10,000. */
export function tierPrincipal(headcount: number, tier: EvpTier, returnRate: number): number {
  return Math.round((headcount * tier.perPerson * 0.75) / returnRate / 10000) * 10000;
}

export function evpEngine(inputs: EvpInputs): EvpMetrics {
  const { headcount: N, averageSalary: S, currentTurnoverPct: T0, principal: P0, replacementCostMultiple: k, genZPct, includeProductivity: withProd, returnRate: r } = inputs;
  const { T, beta, lag1, stressRate, prodDrag, genZBoost, genZBase } = ENGINE;

  const betaAdj = beta * (1 + genZBoost * Math.max(0, genZPct - genZBase));
  const Cannual = P0 * r;
  const dT = Math.max(0, Math.min((Cannual / N / 10000) * betaAdj, 12, T0 - 3));
  const empSaved = (dT / 100) * N;
  const annualTurnover = empSaved * S * k;
  const annualProd = N * stressRate * S * prodDrag * (dT / Math.max(T0, 1)) * 0.5;
  const annualGain = annualTurnover + (withProd ? annualProd : 0);

  const sav = Array.from({ length: T }, (_, i) => (i === 0 ? annualGain * lag1 : annualGain));
  const totalSavings = sav.reduce((a, b) => a + b, 0);

  let p = P0;
  for (let t = 0; t < T; t++) p = p * (1 + r) - Cannual;
  const endAsset = Math.max(0, p);

  const totalReturn = totalSavings + endAsset;
  const netValue = totalReturn - P0;
  const moic = P0 > 0 ? totalReturn / P0 : 0;

  const cumSav = [0];
  let cs = 0;
  sav.forEach((v) => {
    cs += v;
    cumSav.push(cs);
  });

  let payback: number | null = null;
  for (let t = 1; t <= T; t++) {
    if (cumSav[t] >= P0 && payback === null) {
      payback = t - 1 + (P0 - cumSav[t - 1]) / (cumSav[t] - cumSav[t - 1]);
    }
  }

  return {
    T,
    dT,
    newTurnover: T0 - dT,
    empSaved,
    Cannual,
    annualTurnover,
    annualProd,
    annualGain,
    totalSavings,
    endAsset,
    totalReturn,
    netValue,
    moic,
    payback,
    currentAnnualCost: (T0 / 100) * N * S * k,
    cumulativeSavings: cumSav,
  };
}

/**
 * Coverage and self-contribution ratio computed from the real employee
 * roster, for the L2 Overview and EVP dashboard's KPI strip. Net-new: the
 * legacy build never derived these from `EMPLOYEES`, it displayed fixed demo
 * numbers directly.
 */
export interface CoverageMetrics {
  headcount: number;
  participants: number;
  /** 0–100. */
  coveragePct: number;
  /** 0–100. Null when no one has contributed yet. */
  selfContributionRatioPct: number | null;
  monthlyEmployerTotal: number;
  monthlyEmployeeTotal: number;
}

export function computeCoverage(employees: Employee[]): CoverageMetrics {
  const headcount = employees.length;
  const participants = employees.filter(
    (employee) => employee.employerContribution + employee.employeeContribution > 0,
  ).length;
  const employerTotal = employees.reduce((sum, employee) => sum + employee.employerContribution, 0);
  const employeeTotal = employees.reduce((sum, employee) => sum + employee.employeeContribution, 0);
  const contributionTotal = employerTotal + employeeTotal;

  return {
    headcount,
    participants,
    coveragePct: headcount > 0 ? (participants / headcount) * 100 : 0,
    selfContributionRatioPct: contributionTotal > 0 ? (employeeTotal / contributionTotal) * 100 : null,
    monthlyEmployerTotal: employerTotal,
    monthlyEmployeeTotal: employeeTotal,
  };
}
