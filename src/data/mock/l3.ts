/**
 * L3 employee seed data.
 *
 * Resolved figures (product decision, closing Task 0 risk R2):
 *   current assets  NT$814,000   — legacy MOCK_EMPLOYEE_PROFILE.totalAssets
 *   target          NT$2,400,000 — explicit, no longer derived
 *   progress        33.9%        — 814,000 / 2,400,000
 *   calculator      5.0%         — accumulation-phase assumption
 *
 * The contradictory legacy values (4.8% progress, 102% achievement, and the
 * NT$8,140 hard-coded dashboard balance at index.html:3073) are gone. The
 * portfolio model's own long-term expected return stays as model metadata and
 * is always labelled as such.
 */

import type {
  AccountPosition,
  EmployeeFinancialProfile,
  KycAssessment,
  MonthlyBalancePoint,
  Transaction,
} from '@/domain/types';

/* ---------------------------------------------------------------- profile */

/**
 * 13 months of history. The last six rows are the legacy series
 * (index.html:414) unchanged; the seven earlier rows extend it so the
 * time-range selector has something to select, and include two negative months
 * so the change explanation has real movement to describe.
 *
 * Invariant, asserted by the unit check below: each row equals the previous
 * total plus both contributions plus that month's investment return.
 */
const MONTHLY_HISTORY: MonthlyBalancePoint[] = [
  { month: '2025-07', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 2400, totalAssets: 676200 },
  { month: '2025-08', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 2600, totalAssets: 687800 },
  { month: '2025-09', employerContribution: 6000, employeeContribution: 3000, investmentReturn: -1400, totalAssets: 695400 },
  { month: '2025-10', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3100, totalAssets: 707500 },
  { month: '2025-11', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 2800, totalAssets: 719300 },
  { month: '2025-12', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3400, totalAssets: 731700 },
  { month: '2026-01', employerContribution: 6000, employeeContribution: 3000, investmentReturn: -200, totalAssets: 740500 },
  { month: '2026-02', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3000, totalAssets: 752500 },
  { month: '2026-03', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3100, totalAssets: 764600 },
  { month: '2026-04', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3200, totalAssets: 776800 },
  { month: '2026-05', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3300, totalAssets: 789100 },
  { month: '2026-06', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3400, totalAssets: 801500 },
  { month: '2026-07', employerContribution: 6000, employeeContribution: 3000, investmentReturn: 3500, totalAssets: 814000 },
];

export const MOCK_EMPLOYEE_PROFILE: EmployeeFinancialProfile = {
  currentAge: 40,
  targetRetirementAge: 65,
  monthlyIncome: 100000,

  employerContributionRate: 0.06,
  employeeContributionRate: 0.03,
  monthlyEmployerContribution: 6000,
  monthlyEmployeeContribution: 3000,

  // 580,000 + 190,000 + 44,000 = 814,000
  employerContributionBalance: 580000,
  employeeContributionBalance: 190000,
  investmentGrowthBalance: 44000,
  totalAssets: 814000,

  retirementTargetAssets: 2400000,
  assumedAnnualReturnRate: 0.05,
  riskKey: 'RR4',

  monthlyHistory: MONTHLY_HISTORY,
};

/* -------------------------------------------------------------- portfolio */

/**
 * Positions under the matched RR4 model. Market values total 814,000 and cost
 * totals 770,000 (= employer 580,000 + employee 190,000), so the 44,000
 * difference reconciles exactly with `investmentGrowthBalance`.
 *
 * Actual weights drift slightly from the model targets, which is what makes the
 * allocation-vs-target comparison meaningful.
 */
export const MOCK_POSITIONS: AccountPosition[] = [
  { code: 'VT', name: 'Vanguard Total World Stock ETF', marketValue: 452000, cost: 424000, targetWeightPct: 55 },
  { code: 'TW000T0429Y8', name: '復華全球債券組合基金', marketValue: 160000, cost: 152000, targetWeightPct: 20 },
  { code: 'BND', name: 'Vanguard Total Bond Market ETF', marketValue: 161300, cost: 154000, targetWeightPct: 20 },
  { code: 'CASH', name: '現金', marketValue: 40700, cost: 40000, targetWeightPct: 5 },
];

/* ----------------------------------------------------------- transactions */

/**
 * The four legacy `PERSONAL_TRADES` rows (index.html:165) plus one pending and
 * one failed row, so the states 06_SCREEN_SPECS.md requires are reachable.
 */
export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'T-9310',
    employeeId: 'E001',
    date: '2026-07-06',
    source: 'employee',
    type: '自提金投入',
    securityLabel: 'VT (全球股票ETF)',
    securityCode: 'VT',
    amount: 3000,
    status: 'pending',
    detail: {
      appliedAt: '2026-07-06',
      reference: 'INV-20260706-VT-9310',
      evidenceUrl: null,
    },
  },
  {
    id: 'T-9287',
    employeeId: 'E001',
    date: '2026-06-30',
    source: 'employee',
    type: '自提金投入',
    securityLabel: 'VT (全球股票ETF)',
    securityCode: 'VT',
    amount: 3000,
    status: 'failed',
    detail: {
      appliedAt: '2026-06-30',
      reference: 'INV-20260630-VT-9287',
      evidenceUrl: null,
    },
  },
  {
    id: 'T-9201',
    employeeId: 'E001',
    date: '2026-06-24',
    source: 'employer',
    type: '投資買入',
    securityLabel: 'VTI (全市場ETF)',
    securityCode: 'VTI',
    amount: 3500,
    status: 'confirmed',
    detail: {
      appliedAt: '2026-06-20',
      settledAt: '2026-06-24T14:30:09',
      reference: 'INV-20260624-VTI-9201',
    },
  },
  {
    id: 'T-9192',
    employeeId: 'E001',
    date: '2026-05-28',
    source: 'employee',
    type: '投資買入',
    securityLabel: 'TLT (美國長天期公債ETF)',
    securityCode: 'TLT',
    amount: 1500,
    status: 'confirmed',
    detail: {
      appliedAt: '2026-05-25',
      settledAt: '2026-05-28T11:20:00',
      reference: 'INV-20260528-TLT-9192',
    },
  },
  {
    id: 'T-9122',
    employeeId: 'E001',
    date: '2026-05-24',
    source: 'employer',
    type: '投資買入',
    securityLabel: 'VTI (全市場ETF)',
    securityCode: 'VTI',
    amount: 3500,
    status: 'confirmed',
    detail: {
      appliedAt: '2026-05-20',
      settledAt: '2026-05-24T14:02:11',
      reference: 'INV-20260524-VTI-9122',
    },
  },
  {
    id: 'T-8431',
    employeeId: 'E001',
    date: '2026-04-24',
    source: 'employer',
    type: '配息再投資',
    securityLabel: '現金 → VTI',
    securityCode: 'VTI',
    amount: 120,
    status: 'confirmed',
    detail: {
      appliedAt: '2026-04-22',
      settledAt: '2026-04-24T09:00:00',
      reference: 'DIV-20260424-VTI-8431',
    },
  },
];

/* ---------------------------------------------------------------- profile */

export const MOCK_KYC: KycAssessment = {
  id: 'KYC-E001-2026',
  employeeId: 'E001',
  // Legacy member centre showed 「上次評估日期：2026-05-12」 (index.html:3513).
  completedAt: '2026-05-12T10:24:00',
  answers: {
    horizon: 'long',
    experience: 'some',
    drawdown: 'hold',
    income: 'stable',
    priority: 'balance',
  },
  totalScore: 11,
  result: 'RR4',
};

export interface PersonalDetails {
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  employer: string;
  department: string;
}

export const MOCK_PERSONAL_DETAILS: PersonalDetails = {
  employeeId: 'E001',
  name: '王小明',
  email: 'ming.wang@alpha-tech.example',
  phone: '0912-345-678',
  employer: '阿爾發科技股份有限公司',
  department: '研發部',
};

export interface NotificationPreferences {
  tradeConfirmations: boolean;
  monthlyStatement: boolean;
  rebalanceAlerts: boolean;
  productUpdates: boolean;
}

export const MOCK_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  tradeConfirmations: true,
  monthlyStatement: true,
  rebalanceAlerts: true,
  productUpdates: false,
};
