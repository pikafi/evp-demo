/**
 * L1 fund-manager seed data — a second client organization so "all
 * organizations" views (list, compare, filter) are non-trivial, per
 * `CURRENT_PROJECT_HANDOFF.md` §7. Reuses `derivePositions`/`modelFor` from
 * `data/mock/l2.ts` so account positions are derived the same way for every
 * organization, not re-implemented per org.
 *
 * 貝塔生醫's R&D employee (`E101`) is deliberately the one referenced by the
 * seeded notification `N-001` ("貝塔生醫研發：綜合偏離率 4.5%") — its
 * `driftPct` is exactly 4.5 so the alert has a real account behind it instead
 * of being decorative copy.
 */

import type {
  AumHistoryPoint,
  AuditEvent,
  Employee,
  ImportResult,
  InvestmentAccount,
  Organization,
  TradeBatch,
} from '@/domain/types';
import { derivePositions, modelFor } from '@/data/mock/l2';

export const BETA_ORGANIZATION_ID = 'beta';

export const BETA_ORGANIZATION: Organization = {
  id: BETA_ORGANIZATION_ID,
  name: '貝塔生醫股份有限公司',
  code: 'BETA',
  status: 'signed',
  aum: 1663000,
  cost: 1541000,
  gain: 122000,
  gainPct: 7.9,
  cash: 20000,
  driftPct: 1.6,
  primaryAdministrator: '謝博文',
  employeeCount: 6,
  monthlyChangePct: 2.4,
};

export const BETA_AUM_HISTORY: AumHistoryPoint[] = [
  { month: '2026-02-01', employerAmount: 1020000, employeeAmount: 480000, total: 1500000, note: '2026/02 結算' },
  { month: '2026-03-01', employerAmount: 1043000, employeeAmount: 492000, total: 1535000, note: '2026/03 結算' },
  { month: '2026-04-01', employerAmount: 1066000, employeeAmount: 502000, total: 1568000, note: '2026/04 結算' },
  { month: '2026-05-01', employerAmount: 1088000, employeeAmount: 512000, total: 1600000, note: '2026/05 結算' },
  { month: '2026-06-01', employerAmount: 1109000, employeeAmount: 522000, total: 1631000, note: '2026/06 結算' },
  { month: '2026-07-01', employerAmount: 1131000, employeeAmount: 532000, total: 1663000, note: '2026/07 結算' },
];

export const BETA_EMPLOYEES: Employee[] = [
  {
    id: 'E101',
    organizationId: BETA_ORGANIZATION_ID,
    name: '周振宇',
    maskedName: 'EMP-101',
    department: '研發部',
    riskKey: 'RR5',
    employerContribution: 9000,
    employeeContribution: 4000,
    cost: 500000,
    marketValue: 550000,
    driftPct: 4.5,
    cumulativeReturnPct: 10.0,
    contributionRatioPct: 44.4,
    status: 'active',
  },
  {
    id: 'E102',
    organizationId: BETA_ORGANIZATION_ID,
    name: '蔡雨萱',
    maskedName: 'EMP-102',
    department: '業務部',
    riskKey: 'RR4',
    employerContribution: 7000,
    employeeContribution: 3500,
    cost: 385000,
    marketValue: 410000,
    driftPct: 1.2,
    cumulativeReturnPct: 6.5,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E103',
    organizationId: BETA_ORGANIZATION_ID,
    name: '許家瑋',
    maskedName: 'EMP-103',
    department: '品保部',
    riskKey: 'RR3',
    employerContribution: 3000,
    employeeContribution: 1500,
    cost: 148000,
    marketValue: 155000,
    driftPct: 0.4,
    cumulativeReturnPct: 4.7,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E104',
    organizationId: BETA_ORGANIZATION_ID,
    name: '蘇柏諺',
    maskedName: 'EMP-104',
    department: '行政部',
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
    id: 'E105',
    organizationId: BETA_ORGANIZATION_ID,
    name: '邱淑芬',
    maskedName: 'EMP-105',
    department: '財務部',
    riskKey: 'RR3',
    employerContribution: 4000,
    employeeContribution: 2000,
    cost: 208000,
    marketValue: 218000,
    driftPct: -0.5,
    cumulativeReturnPct: 4.8,
    contributionRatioPct: 50,
    status: 'active',
  },
  {
    id: 'E106',
    organizationId: BETA_ORGANIZATION_ID,
    name: '賴柏翰',
    maskedName: 'EMP-106',
    department: '研發部',
    riskKey: 'RR5',
    employerContribution: 6000,
    employeeContribution: 3000,
    cost: 300000,
    marketValue: 330000,
    driftPct: 1.8,
    cumulativeReturnPct: 10.0,
    contributionRatioPct: 50,
    status: 'active',
  },
];

export const BETA_ACCOUNTS: InvestmentAccount[] = BETA_EMPLOYEES.filter(
  (employee) => employee.marketValue > 0,
).map((employee) => {
  const model = modelFor(employee.riskKey);
  const perturb: Record<string, number[]> = {
    E101: [0.03, -0.02, -0.01],
    E102: [-0.01, 0.02, -0.01, 0],
    E106: [0.02, -0.01, -0.01],
  };
  return {
    id: `ACC-${employee.id}`,
    employeeId: employee.id,
    organizationId: BETA_ORGANIZATION_ID,
    modelId: model.id,
    positions: derivePositions(model, employee.marketValue, employee.cost, perturb[employee.id]),
    cash: 0,
    marketValue: employee.marketValue,
    cost: employee.cost,
    updatedAt: '2026-07-06T14:00:00',
  };
});

export const BETA_TRADE_BATCHES: TradeBatch[] = [
  {
    id: 'TB-BETA-20260715-01',
    organizationId: BETA_ORGANIZATION_ID,
    tradeDate: '2026-07-15',
    direction: 'buy',
    inputMode: 'individual',
    contributionSource: 'employer',
    participantCount: 1,
    totalAmount: 9000,
    status: 'settled',
    lines: [
      { id: 'TL-B1', employeeId: 'E101', employeeLabel: '周振宇 E101', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 9000, nav: 119.0, units: 76 },
    ],
    submittedBy: 'L1 林經理',
    submittedAt: '2026-07-15T09:00:00',
  },
  {
    id: 'TB-BETA-20260625-01',
    organizationId: BETA_ORGANIZATION_ID,
    tradeDate: '2026-06-25',
    direction: 'buy',
    inputMode: 'group',
    contributionSource: 'employer',
    participantCount: 2,
    totalAmount: 13000,
    status: 'settled',
    lines: [
      { id: 'TL-B2', employeeId: 'E102', employeeLabel: '蔡雨萱 E102', securityCode: 'VT', securityName: 'Vanguard Total World Stock ETF', direction: 'buy', amount: 7000, nav: 116.8, units: 60 },
      { id: 'TL-B3', employeeId: 'E106', employeeLabel: '賴柏翰 E106', securityCode: 'QQQ', securityName: 'Invesco NASDAQ 100 ETF', direction: 'buy', amount: 6000, nav: 408.2, units: 15 },
    ],
    submittedBy: 'L1 林經理',
    submittedAt: '2026-06-25T11:30:00',
  },
];

/** Platform-level operation log. @legacy AUDIT_LOGS (index.html:150), extended with 貝塔生醫 entries. */
export const AUDIT_EVENTS: AuditEvent[] = [
  { id: 'AUD-001', timestamp: '2026-07-22T09:15:00', organizationLabel: '阿爾發科技股份有限公司', organizationId: 'alpha', action: '登錄交易批次 TB-20260722-01', actor: 'L2 陳人資', succeeded: true },
  { id: 'AUD-002', timestamp: '2026-07-20T10:15:00', organizationLabel: '阿爾發科技股份有限公司', organizationId: 'alpha', action: '登錄交易批次 TB-20260720-01', actor: 'L2 陳人資', succeeded: true },
  { id: 'AUD-003', timestamp: '2026-07-15T09:00:00', organizationLabel: '貝塔生醫股份有限公司', organizationId: 'beta', action: '登錄交易批次 TB-BETA-20260715-01', actor: 'L1 林經理', succeeded: true },
  { id: 'AUD-004', timestamp: '2026-06-26T14:05:32', organizationLabel: '阿爾發科技股份有限公司', organizationId: 'alpha', action: '機構權限變更申請（HR 權限）', actor: 'L2 陳人資', succeeded: false },
  { id: 'AUD-005', timestamp: '2026-06-24T15:10:22', organizationLabel: '—', action: '發佈投組模型策略（穩健型 RR4）', actor: 'L1 林經理', succeeded: true },
  { id: 'AUD-006', timestamp: '2026-06-20T16:00:00', organizationLabel: '阿爾發科技股份有限公司', organizationId: 'alpha', action: '登錄交易批次 TB-20260620-01', actor: 'L2 陳人資', succeeded: false },
];

/** Import history across organizations. @legacy none — new for Task 5 per 02_FEATURES.md §L1 §CSV/Excel import. */
export const IMPORT_RESULTS: ImportResult[] = [
  { kind: 'employees', fileName: 'alpha_employees_2026Q2.xlsx', totalRows: 8, validRows: 8, invalidRows: 0, rows: [], importedAt: '2026-04-02T10:00:00', importedBy: 'L2 陳人資' },
  { kind: 'employees', fileName: 'beta_employees_2026Q3.xlsx', totalRows: 6, validRows: 6, invalidRows: 0, rows: [], importedAt: '2026-07-10T09:30:00', importedBy: 'L1 林經理' },
  { kind: 'trades', fileName: 'alpha_trades_202607.xlsx', totalRows: 5, validRows: 4, invalidRows: 1, rows: [], importedAt: '2026-07-10T14:00:00', importedBy: 'L2 陳人資' },
];
