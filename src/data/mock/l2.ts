/**
 * L2 company seed data — scoped to 阿爾發科技股份有限公司 (`alpha`), the same
 * organization the L2 demo user belongs to (data/mock/index.ts `USERS.L2`).
 *
 * Employee `E001` is deliberately identical in identity, risk key, and
 * contribution figures to the L3 demo profile (`data/mock/l3.ts`): the legacy
 * build used two disconnected people for the same id — `EMPLOYEES[0]` was
 * 王大明 while the L3 persona was 王小明 (SYSTEM-OVERVIEW.md §7.6 records this
 * as a known gap: "L3 示範人物王小明未連結 EMPLOYEES 名冊"). Resolved here so an
 * L2 admin opening E001 sees the same person who signs in as L3, matching the
 * closed-loop numbers fixed for retirement in Task 3.
 *
 * The remaining seven employees keep their legacy names, risk keys, and
 * participation pattern (index.html:113) but are rescaled from thousand-NT$
 * placeholder figures to a hundred-thousand scale, and reassigned from mixed
 * legacy departments (some read as biomedical/finance-org titles that do not
 * belong to a tech company) to departments that fit 阿爾發科技. Per
 * DEMO_SCOPE, this is a presentation-ready dataset, not a faithful re-hosting
 * of every legacy placeholder number.
 */

import type {
  AccountPosition,
  AumHistoryPoint,
  Employee,
  InvestmentAccount,
  Organization,
  PortfolioModel,
  Security,
  TradeBatch,
} from '@/domain/types';
import { MOCK_MODELS } from '@/data/mock/models';
import { MOCK_POSITIONS } from '@/data/mock/l3';

export const ALPHA_ORGANIZATION_ID = 'alpha';

export const MOCK_ORGANIZATION: Organization = {
  id: ALPHA_ORGANIZATION_ID,
  name: '阿爾發科技股份有限公司',
  code: 'ALPHA',
  status: 'signed',
  aum: 2727000,
  cost: 2594000,
  gain: 133000,
  gainPct: 5.13,
  cash: 45000,
  driftPct: 0.6,
  primaryAdministrator: '陳人資',
  employeeCount: 8,
  monthlyChangePct: 3.9,
};

/** Month-end organization balances. @legacy AUM_HISTORY (index.html:145), rescaled. */
export const MOCK_AUM_HISTORY: AumHistoryPoint[] = [
  { month: '2026-02-01', employerAmount: 1560000, employeeAmount: 840000, total: 2400000, note: '2026/02 結算' },
  { month: '2026-03-01', employerAmount: 1600000, employeeAmount: 865000, total: 2465000, note: '2026/03 結算' },
  { month: '2026-04-01', employerAmount: 1630000, employeeAmount: 890000, total: 2520000, note: '2026/04 結算' },
  { month: '2026-05-01', employerAmount: 1660000, employeeAmount: 910000, total: 2570000, note: '2026/05 結算' },
  { month: '2026-06-01', employerAmount: 1690000, employeeAmount: 935000, total: 2625000, note: '2026/06 結算' },
  { month: '2026-07-01', employerAmount: 1760000, employeeAmount: 967000, total: 2727000, note: '2026/07 結算' },
];

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: 'E001',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '王小明',
    maskedName: 'EMP-001',
    department: '研發部',
    riskKey: 'RR4',
    employerContribution: 6000,
    employeeContribution: 3000,
    cost: 770000,
    marketValue: 814000,
    driftPct: 0.5,
    cumulativeReturnPct: 5.7,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E002',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '李佳惠',
    maskedName: 'EMP-002',
    department: '財務部',
    riskKey: 'RR3',
    employerContribution: 4000,
    employeeContribution: 2000,
    cost: 216000,
    marketValue: 228000,
    driftPct: 0.3,
    cumulativeReturnPct: 5.6,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E003',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '陳建宏',
    maskedName: 'EMP-003',
    department: '業務部',
    riskKey: 'RR4',
    employerContribution: 10000,
    employeeContribution: 0,
    cost: 600000,
    marketValue: 642000,
    driftPct: 3.4,
    cumulativeReturnPct: 7.0,
    contributionRatioPct: 0,
    status: 'active',
  },
  {
    id: 'E004',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '林怡君',
    maskedName: 'EMP-004',
    department: '行銷部',
    riskKey: 'RR5',
    employerContribution: 8000,
    employeeContribution: 4000,
    cost: 288000,
    marketValue: 280000,
    driftPct: -0.6,
    cumulativeReturnPct: -2.8,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E005',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '張家豪',
    maskedName: 'EMP-005',
    department: '資訊部',
    riskKey: 'RR4',
    employerContribution: 12000,
    employeeContribution: 12000,
    cost: 720000,
    marketValue: 763000,
    driftPct: 0.2,
    cumulativeReturnPct: 6.0,
    contributionRatioPct: 100,
    status: 'active',
  },
  {
    id: 'E006',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '劉冠廷',
    maskedName: 'EMP-006',
    department: '人資部',
    riskKey: 'RR4',
    employerContribution: 0,
    employeeContribution: 0,
    cost: 0,
    marketValue: 0,
    driftPct: 0,
    cumulativeReturnPct: 0,
    status: 'pending',
  },
  {
    id: 'E007',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '吳雅婷',
    maskedName: 'EMP-007',
    department: '法務部',
    riskKey: 'RR3',
    employerContribution: 0,
    employeeContribution: 0,
    cost: 0,
    marketValue: 0,
    driftPct: 0,
    cumulativeReturnPct: 0,
    status: 'pending',
  },
  {
    id: 'E008',
    organizationId: ALPHA_ORGANIZATION_ID,
    name: '游承恩',
    maskedName: 'EMP-008',
    department: '業務部',
    riskKey: 'RR5',
    employerContribution: 0,
    employeeContribution: 0,
    cost: 0,
    marketValue: 0,
    driftPct: 0,
    cumulativeReturnPct: 0,
    status: 'pending',
  },
];

/**
 * Allocates a market value across a model's holdings, perturbed slightly away
 * from the target weights so the advice engine has real drift to correct.
 * Cost is allocated at the pure target weight (drift is treated as unrealized
 * market movement, not a cost-basis skew).
 */
export function derivePositions(
  model: PortfolioModel,
  marketValue: number,
  cost: number,
  perturbPct: number[] = [],
): AccountPosition[] {
  const weights = model.holdings.map((h, i) => h.weightPct / 100 + (perturbPct[i] ?? 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const normalized = weights.map((w) => w / total);

  return model.holdings.map((h, i) => ({
    code: h.code,
    name: h.name,
    marketValue: Math.round(marketValue * normalized[i]),
    cost: Math.round(cost * (h.weightPct / 100)),
    targetWeightPct: h.weightPct,
  }));
}

export function modelFor(riskKey: Employee['riskKey']): PortfolioModel {
  const model = MOCK_MODELS.find((candidate) => candidate.riskKey === riskKey);
  if (!model) throw new Error(`找不到風險屬性對應的模型：${riskKey}`);
  return model;
}

/**
 * One `InvestmentAccount` per participating employee. E001 reuses the exact
 * positions from the L3 personal portfolio (`data/mock/l3.ts`) rather than
 * re-deriving them, so the two views of the same account never disagree.
 */
export const MOCK_ACCOUNTS: InvestmentAccount[] = MOCK_EMPLOYEES.filter(
  (employee) => employee.marketValue > 0,
).map((employee) => {
  const model = modelFor(employee.riskKey);
  const isE001 = employee.id === 'E001';
  // Small hand-picked drift per employee so the advice calculator has a mix of
  // near-target and meaningfully off-target accounts to demonstrate on.
  const perturb: Record<string, number[]> = {
    E002: [0.02, -0.02, 0.01, -0.01],
    E003: [0.05, -0.03, -0.02],
    E004: [-0.04, 0.06, -0.02],
    E005: [-0.01, 0.02, -0.01, 0],
  };

  return {
    id: `ACC-${employee.id}`,
    employeeId: employee.id,
    organizationId: ALPHA_ORGANIZATION_ID,
    modelId: model.id,
    positions: isE001 ? MOCK_POSITIONS : derivePositions(model, employee.marketValue, employee.cost, perturb[employee.id]),
    cash: 0,
    marketValue: employee.marketValue,
    cost: employee.cost,
    updatedAt: '2026-07-06T14:00:00',
  };
});

/** Extra selectable instruments beyond each model's own holdings. @legacy FUND_POOL (index.html:138). */
export const MOCK_SECURITIES: Security[] = [
  { code: 'TW000T3145P4', name: '復華全球債券基金' },
  { code: 'TW000T3603Y6', name: '安聯四季雙收入組合基金-A類型' },
  { code: 'LU0173765940', name: '摩根基金-歐洲基金-JPM歐洲(美元)' },
  { code: 'LU0270905242', name: '施羅德環球基金系列-英國中小型公司' },
  { code: 'TW000T1220Y4', name: '野村成長基金' },
];

/** Trade batch history for 阿爾發科技. @legacy TRADE_HISTORY (index.html:158), rescaled and re-scoped. */
export const MOCK_TRADE_BATCHES: TradeBatch[] = [
  {
    id: 'TB-20260722-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-07-22',
    direction: 'buy',
    inputMode: 'individual',
    contributionSource: 'employer',
    participantCount: 1,
    totalAmount: 4000,
    status: 'draft',
    lines: [
      { id: 'TL-1', employeeId: 'E002', employeeLabel: '李佳惠 E002', securityCode: 'TW000T3620Y9', securityName: '安聯四季回報債券組合', direction: 'buy', amount: 4000 },
    ],
  },
  {
    id: 'TB-20260720-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-07-20',
    direction: 'buy',
    inputMode: 'individual',
    contributionSource: 'employer',
    participantCount: 1,
    totalAmount: 12000,
    status: 'settled',
    lines: [
      { id: 'TL-2', employeeId: 'E005', employeeLabel: '張家豪 E005', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 12000, nav: 118.4, units: 101 },
    ],
    submittedBy: 'L2 陳人資',
    submittedAt: '2026-07-20T10:15:00',
  },
  {
    id: 'TB-20260718-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-07-18',
    direction: 'buy',
    inputMode: 'individual',
    contributionSource: 'employee',
    participantCount: 1,
    totalAmount: 3000,
    status: 'settled',
    lines: [
      { id: 'TL-3', employeeId: 'E001', employeeLabel: '王小明 E001', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 3000, nav: 118.1, units: 25 },
    ],
    submittedBy: 'L2 陳人資',
    submittedAt: '2026-07-18T09:40:00',
  },
  {
    id: 'TB-20260710-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-07-10',
    direction: 'buy',
    inputMode: 'group',
    contributionSource: 'employer',
    participantCount: 3,
    totalAmount: 22000,
    status: 'settled',
    lines: [
      { id: 'TL-4', employeeId: 'E002', employeeLabel: '李佳惠 E002', securityCode: 'TW000T3620Y9', securityName: '安聯四季回報債券組合', direction: 'buy', amount: 4000, nav: 10.4, units: 385 },
      { id: 'TL-5', employeeId: 'E003', employeeLabel: '陳建宏 E003', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 10000, nav: 117.2, units: 85 },
      { id: 'TL-6', employeeId: 'E004', employeeLabel: '林怡君 E004', securityCode: 'QQQ', securityName: 'Invesco NASDAQ 100 ETF', direction: 'buy', amount: 8000, nav: 412.6, units: 19 },
    ],
    submittedBy: 'L2 陳人資',
    submittedAt: '2026-07-10T14:05:00',
  },
  {
    id: 'TB-20260628-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-06-28',
    direction: 'sell',
    inputMode: 'individual',
    contributionSource: 'employer',
    participantCount: 1,
    totalAmount: 2000,
    status: 'settled',
    lines: [
      { id: 'TL-7', employeeId: 'E003', employeeLabel: '陳建宏 E003', securityCode: 'BND', securityName: 'Vanguard Total Bond Market ETF', direction: 'sell', amount: 2000, nav: 72.1, units: 28 },
    ],
    submittedBy: 'L2 陳人資',
    submittedAt: '2026-06-28T11:20:00',
  },
  {
    id: 'TB-20260620-01',
    organizationId: ALPHA_ORGANIZATION_ID,
    tradeDate: '2026-06-20',
    direction: 'buy',
    inputMode: 'all',
    contributionSource: 'employer',
    participantCount: 5,
    totalAmount: 40000,
    status: 'failed',
    lines: [
      { id: 'TL-8', employeeId: 'E001', employeeLabel: '王小明 E001', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 6000 },
      { id: 'TL-9', employeeId: 'E002', employeeLabel: '李佳惠 E002', securityCode: 'TW000T3620Y9', securityName: '安聯四季回報債券組合', direction: 'buy', amount: 4000 },
      { id: 'TL-10', employeeId: 'E003', employeeLabel: '陳建宏 E003', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 10000 },
      { id: 'TL-11', employeeId: 'E004', employeeLabel: '林怡君 E004', securityCode: 'QQQ', securityName: 'Invesco NASDAQ 100 ETF', direction: 'buy', amount: 8000 },
      { id: 'TL-12', employeeId: 'E005', employeeLabel: '張家豪 E005', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 12000 },
    ],
    submittedBy: 'L2 陳人資',
    submittedAt: '2026-06-20T16:00:00',
  },
];
