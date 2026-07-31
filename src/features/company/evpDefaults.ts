/**
 * Default EVP assumptions for the Overview summary card and the EVP dashboard's
 * initial calculator state. `06_SCREEN_SPECS.md` requires the coverage and
 * self-contribution figures on Overview be real (they are — computed by
 * `computeCoverage` from the actual roster), but the "estimated N-year value"
 * needs average salary, turnover, and a return assumption the roster alone
 * does not carry. Rather than show nothing, these are disclosed, editable
 * defaults — never presented as a real company-supplied number.
 */

import { EVP_TIERS, evpEngine, tierPrincipal } from '@/domain/engines/evp';
import type { Employee, EvpMetrics } from '@/domain/types';

export const DEFAULT_EVP_ASSUMPTIONS = {
  averageSalary: 1000000,
  currentTurnoverPct: 15,
  tierKey: 'standard' as const,
  returnRate: 0.08,
  genZPct: 30,
  includeProductivity: false,
  replacementCostMultiple: 1,
  horizonYears: 10,
};

export function estimateDefaultEvpValue(employees: Employee[]): EvpMetrics | null {
  const headcount = employees.length;
  if (headcount === 0) return null;

  const tier = EVP_TIERS.find((candidate) => candidate.key === DEFAULT_EVP_ASSUMPTIONS.tierKey) ?? EVP_TIERS[1];
  const principal = tierPrincipal(headcount, tier, DEFAULT_EVP_ASSUMPTIONS.returnRate);

  return evpEngine({
    headcount,
    averageSalary: DEFAULT_EVP_ASSUMPTIONS.averageSalary,
    currentTurnoverPct: DEFAULT_EVP_ASSUMPTIONS.currentTurnoverPct,
    principal,
    replacementCostMultiple: DEFAULT_EVP_ASSUMPTIONS.replacementCostMultiple,
    genZPct: DEFAULT_EVP_ASSUMPTIONS.genZPct,
    includeProductivity: DEFAULT_EVP_ASSUMPTIONS.includeProductivity,
    returnRate: DEFAULT_EVP_ASSUMPTIONS.returnRate,
  });
}
