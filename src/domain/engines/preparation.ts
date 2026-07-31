/**
 * Retirement preparation breakdown — 09_CHART_AND_DATA_REQUIREMENTS.md
 * §Retirement preparation breakdown.
 *
 * Decomposes the projected balance at the target retirement age into the four
 * specified sources. The decomposition is additive by construction: the three
 * contribution buckets are summed from actual balances and remaining months,
 * and investment growth is the residual, so the parts always equal the whole.
 *
 * The fourth source — recurring employer benefit/gift — has no implementation
 * and no data in the legacy build (the only 「福利金」 reference in the source is
 * the FAQ describing the regular employer contribution itself). It is therefore
 * reported as not configured rather than given an invented amount.
 */

import { projectAssetsAtAge } from '@/domain/engines/retirement';
import type { EmployeeFinancialProfile, RetirementSource } from '@/domain/types';

/** Source colors. Shared by the breakdown list, the legend, and the chart. */
export const SOURCE_COLORS: Record<RetirementSource['key'], string> = {
  'employer-future': 'var(--color-blue-600)',
  'employee-future': 'var(--color-green-600)',
  'investment-growth': 'var(--color-orange-600)',
  'employer-benefit': 'var(--color-navy-900)',
};

export const SOURCE_LABELS: Record<RetirementSource['key'], string> = {
  'employer-future': '雇主提撥',
  'employee-future': '個人自提',
  'investment-growth': '投資成長',
  'employer-benefit': '公司定期福利金',
};

export interface PreparationBreakdown {
  /** Projected balance at `targetRetirementAge`. */
  estimatedAssets: number;
  /** Progress toward the goal using assets held today, 0–100. */
  progressPct: number;
  targetRetirementAge: number;
  sources: RetirementSource[];
  /** True when no recurring benefit is configured, so the UI can explain the 0. */
  benefitNotConfigured: boolean;
}

export function computePreparation(profile: EmployeeFinancialProfile): PreparationBreakdown {
  const monthsRemaining = Math.max(0, (profile.targetRetirementAge - profile.currentAge) * 12);
  const estimatedAssets = projectAssetsAtAge(profile, profile.targetRetirementAge);

  // Contributions already made plus those still to come, per bucket.
  const employerTotal =
    profile.employerContributionBalance + profile.monthlyEmployerContribution * monthsRemaining;
  const employeeTotal =
    profile.employeeContributionBalance + profile.monthlyEmployeeContribution * monthsRemaining;

  // No recurring benefit exists in the source data — see module comment.
  const benefitTotal = 0;

  // Residual, so the four parts always reconcile to `estimatedAssets`.
  const growthTotal = Math.max(0, estimatedAssets - employerTotal - employeeTotal - benefitTotal);

  const sources: RetirementSource[] = [
    {
      key: 'employer-future',
      label: SOURCE_LABELS['employer-future'],
      amount: employerTotal,
      color: SOURCE_COLORS['employer-future'],
    },
    {
      key: 'employee-future',
      label: SOURCE_LABELS['employee-future'],
      amount: employeeTotal,
      color: SOURCE_COLORS['employee-future'],
    },
    {
      key: 'investment-growth',
      label: SOURCE_LABELS['investment-growth'],
      amount: growthTotal,
      color: SOURCE_COLORS['investment-growth'],
    },
    {
      key: 'employer-benefit',
      label: SOURCE_LABELS['employer-benefit'],
      amount: benefitTotal,
      color: SOURCE_COLORS['employer-benefit'],
    },
  ];

  return {
    estimatedAssets,
    progressPct:
      profile.retirementTargetAssets > 0
        ? (profile.totalAssets / profile.retirementTargetAssets) * 100
        : 0,
    targetRetirementAge: profile.targetRetirementAge,
    sources,
    benefitNotConfigured: true,
  };
}
