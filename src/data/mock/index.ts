/**
 * Mock adapter.
 *
 * Seed values are transcribed from the legacy build so the rebuilt app
 * reproduces the current demo: personas from `ROLES` (index.html:821),
 * notification content derived from `AUDIT_LOGS` (index.html:150).
 */

import type { DataScope } from '@/auth/permissions';
import type {
  DataAdapter,
  DemoPersona,
  EmployeeIdentity,
  EvidenceDocument,
  NewEmployeeInput,
  NewOrganizationInput,
  NewTradeBatchInput,
  NotificationPreferences,
  PersonalDetails,
} from '@/data/adapter';
import type {
  AdviceRun,
  AumHistoryPoint,
  Employee,
  EmployeeFinancialProfile,
  InvestmentAccount,
  IsoDateTime,
  KycAssessment,
  FaqEntry,
  Notification,
  OnboardingProgress,
  Organization,
  PortfolioModel,
  RoleKey,
  Security,
  TradeBatch,
  Transaction,
  User,
} from '@/domain/types';
import type { ImportedEmployeeRow } from '@/domain/onboarding';
import { MOCK_MODELS } from '@/data/mock/models';
import {
  MOCK_EMPLOYEE_PROFILE,
  MOCK_KYC,
  MOCK_NOTIFICATION_PREFERENCES,
  MOCK_PERSONAL_DETAILS,
  MOCK_POSITIONS,
  MOCK_TRANSACTIONS,
} from '@/data/mock/l3';
import {
  ALPHA_ORGANIZATION_ID,
  MOCK_ACCOUNTS,
  MOCK_AUM_HISTORY,
  MOCK_EMPLOYEES,
  MOCK_ORGANIZATION,
  MOCK_SECURITIES,
  MOCK_TRADE_BATCHES,
} from '@/data/mock/l2';
import {
  AUDIT_EVENTS,
  BETA_ACCOUNTS,
  BETA_AUM_HISTORY,
  BETA_EMPLOYEES,
  BETA_ORGANIZATION,
  BETA_ORGANIZATION_ID,
  BETA_TRADE_BATCHES,
  IMPORT_RESULTS,
} from '@/data/mock/l1';
import { readJson, removeKey, writeJson } from '@/lib/storage';

/** Legacy demo organization. */
const ALPHA_ORG_ID = ALPHA_ORGANIZATION_ID;

/** Matches the legacy hard-coded stamp at index.html:3098. */
const DATA_AS_OF: IsoDateTime = '2026-07-06T14:00:00';

const USERS: Record<RoleKey, User> = {
  L1: {
    id: 'U-L1-001',
    name: '林經理',
    role: 'L1',
    title: '投研管理',
    email: 'manager@alpha-fund.example',
  },
  L2: {
    id: 'U-L2-001',
    name: '陳人資',
    role: 'L2',
    title: '人力資源部',
    email: 'hr@alpha-tech.example',
    organizationId: ALPHA_ORG_ID,
  },
  L3: {
    id: 'U-L3-001',
    name: '王小明',
    role: 'L3',
    title: '資深工程師',
    email: 'ming.wang@alpha-tech.example',
    organizationId: ALPHA_ORG_ID,
    employeeId: 'E001',
  },
};

const PERSONAS: DemoPersona[] = [
  { role: 'L1', name: '林經理', title: '投研管理' },
  { role: 'L2', name: '陳人資', title: '人力資源部', organizationName: '阿爾發科技' },
  { role: 'L3', name: '王小明', title: '資深工程師', organizationName: '阿爾發科技' },
];

/**
 * Notifications, with per-role destinations.
 *
 * A notification's link has to resolve to a route the *reader* may enter.
 * Previously every seed carried a single `/l1/...` href, so the one
 * notification an L2 administrator receives sent them to
 * `/l1/organizations/accounts` and straight into the 403 state — the route
 * guard was working exactly as designed while the product handed the user a
 * forbidden link.
 *
 * `hrefByRole` fixes that at the source: each role gets the route where *it*
 * can act on the alert. A role with no useful destination gets no link rather
 * than a broken one.
 */
interface NotificationSeed extends Omit<Notification, 'href'> {
  hrefByRole: Partial<Record<RoleKey, string>>;
}

const NOTIFICATION_SEEDS: NotificationSeed[] = [
  {
    id: 'N-001',
    severity: 'warning',
    title: '貝塔生醫研發：綜合偏離率 4.5%，已超過 3% 門檻',
    body: '建議執行再平衡試算。',
    createdAt: '2026-07-06T09:12:00',
    hrefByRole: { L1: '/l1/portfolios/advice', L2: '/l2/plan/advice' },
  },
  {
    id: 'N-002',
    severity: 'error',
    title: '機構權限變更申請未通過（阿爾發科技 · HR 權限）',
    body: '申請人 L1 林經理，需補件後重新送出。',
    createdAt: '2026-06-26T14:05:32',
    // L2 cannot manage admin accounts, so it is sent to its own people list
    // rather than to the L1 accounts screen it may not open.
    hrefByRole: { L1: '/l1/organizations/accounts', L2: '/l2/people' },
  },
  {
    id: 'N-003',
    severity: 'success',
    title: '全域模型策略已發佈（穩健型 RR4）',
    createdAt: '2026-06-24T15:10:22',
    hrefByRole: { L1: '/l1/portfolios', L2: '/l2/plan/models' },
  },
];

/**
 * FAQ entries — verbatim port of `FAQS` (index.html:172), the only FAQ content
 * the product has. Three categories, eight questions; wording unchanged so the
 * help drawer says exactly what the legacy build said.
 *
 * `roles` is net-new: the legacy FAQ page showed all eight to everyone, but
 * several are meaningless to a fund manager (「公司公提金與自提金有什麼差別？」)
 * and several to an employee (偏離率 thresholds they cannot act on). The
 * entries themselves are untouched — this only controls who is shown what.
 */
const FAQS: FaqEntry[] = [
  {
    id: 'F-01',
    category: '使用機器人理財前',
    question: '什麼是機器人理財？',
    answer:
      '機器人理財（Robo-Advisor）透過演算法依您的風險屬性自動建議並管理投資組合，降低人為情緒干擾，同時大幅降低管理成本。',
    roles: ['L1', 'L2', 'L3'],
  },
  {
    id: 'F-02',
    category: '使用機器人理財前',
    question: '什麼是目標導向投資？',
    answer:
      '先設定明確目標（如退休金、購屋），再由系統推算所需的每月投入與適合的投資組合，並持續追蹤達成度。',
    roles: ['L1', 'L2', 'L3'],
  },
  {
    id: 'F-03',
    category: '使用機器人理財前',
    question: '什麼是資產配置？為什麼需要？',
    answer:
      '資產配置是將資金分散到股票、債券、現金等不同資產。研究顯示長期報酬 9 成以上由資產配置決定，能有效降低單一市場的波動風險。',
    roles: ['L1', 'L2', 'L3'],
  },
  {
    id: 'F-04',
    category: '阿爾發可以幫您',
    question: '投資組合比例如何產生？我可以自行調整嗎？',
    answer:
      '系統依 KYC 風險屬性（RR3/RR4/RR5）配對合適的投資組合模型。員工端為檢視權限；如風險屬性改變，可於會員中心重新評估後由系統重新配對。',
    roles: ['L1', 'L2', 'L3'],
  },
  {
    id: 'F-05',
    category: '阿爾發可以幫您',
    question: '公司公提金與自提金有什麼差別？',
    answer:
      '公提金是雇主每月為您投入的福利金；自提金是您自願額外投入的部分。兩者都進入您專屬的信託帳戶並依相同投組管理。',
    roles: ['L2', 'L3'],
  },
  {
    id: 'F-06',
    category: '下單後一定要注意',
    question: '成交後我會收到通知嗎？',
    answer:
      '會。每筆交易完成後可在「成交明細」查看，並可下載買賣通知書與交易憑證；您也可以在會員中心設定 Email 通知。',
    roles: ['L3'],
  },
  {
    id: 'F-07',
    category: '下單後一定要注意',
    question: '什麼是偏離率？超過會怎樣？',
    answer:
      '偏離率是實際持倉與目標配置的差距。超過門檻時系統會提示再平衡建議，由投研端（或公司端授權）執行調整，讓組合回到目標軌道。',
    roles: ['L1', 'L2'],
  },
];

/** Read receipts live in localStorage, like onboarding progress. */
const NOTIFICATIONS_READ_KEY = 'evp.notifications.read';

function readReceipts(): Record<string, string> {
  return readJson<Record<string, string>>(NOTIFICATIONS_READ_KEY) ?? {};
}

/** Resolve seeds for one role: correct destination, plus any stored read stamp. */
function notificationsFor(role: RoleKey, ids: string[]): Notification[] {
  const receipts = readReceipts();
  return NOTIFICATION_SEEDS.filter((seed) => ids.includes(seed.id)).map(({ hrefByRole, ...rest }) => ({
    ...rest,
    href: hrefByRole[role],
    readAt: receipts[rest.id],
  }));
}

/**
 * Employer-supplied identity for L3 onboarding. `E001` matches the legacy
 * `EMPLOYEES` seed; the employer contribution is `monthlyEmployerContribution`
 * from `MOCK_EMPLOYEE_PROFILE` (index.html:404).
 */
const EMPLOYEE_IDENTITIES: Record<string, EmployeeIdentity> = {
  E001: {
    name: '王小明',
    employer: '阿爾發科技股份有限公司',
    department: '研發部',
    employerContribution: 6000,
  },
};

const onboardingKey = (role: RoleKey) => `evp.onboarding.${role}`;
const kycKey = (employeeId: string) => `evp.kyc.${employeeId}`;
const detailsKey = (employeeId: string) => `evp.details.${employeeId}`;
const prefsKey = (employeeId: string) => `evp.prefs.${employeeId}`;
const employeesKey = (organizationId: string) => `evp.employees.${organizationId}`;
const tradesKey = (organizationId: string) => `evp.trades.${organizationId}`;
const adviceKey = (organizationId: string) => `evp.advice.${organizationId}`;
const ORGANIZATIONS_KEY = 'evp.organizations';
const MODELS_KEY = 'evp.models';

/**
 * Seed registries keyed by organization id — the platform has two client
 * organizations (`alpha`, `beta`); L1 screens read across both instead of the
 * ALPHA-only shortcuts Tasks 2–4 used while only one organization existed.
 */
const SEED_ORGANIZATIONS: Record<string, Organization> = {
  [ALPHA_ORG_ID]: MOCK_ORGANIZATION,
  [BETA_ORGANIZATION_ID]: BETA_ORGANIZATION,
};
const SEED_EMPLOYEES: Record<string, Employee[]> = {
  [ALPHA_ORG_ID]: MOCK_EMPLOYEES,
  [BETA_ORGANIZATION_ID]: BETA_EMPLOYEES,
};
const SEED_TRADE_BATCHES: Record<string, TradeBatch[]> = {
  [ALPHA_ORG_ID]: MOCK_TRADE_BATCHES,
  [BETA_ORGANIZATION_ID]: BETA_TRADE_BATCHES,
};
const SEED_AUM_HISTORY: Record<string, AumHistoryPoint[]> = {
  [ALPHA_ORG_ID]: MOCK_AUM_HISTORY,
  [BETA_ORGANIZATION_ID]: BETA_AUM_HISTORY,
};
const SEED_ACCOUNTS: InvestmentAccount[] = [...MOCK_ACCOUNTS, ...BETA_ACCOUNTS];

/** Organizations added at runtime via 「新增機構」, on top of the two seeded ones. */
function getAddedOrganizations(): Organization[] {
  return readJson<Organization[]>(ORGANIZATIONS_KEY) ?? [];
}

function getAllOrganizations(): Organization[] {
  return [...Object.values(SEED_ORGANIZATIONS), ...getAddedOrganizations()];
}

function findOrganization(organizationId: string): Organization | undefined {
  return getAllOrganizations().find((org) => org.id === organizationId);
}

/**
 * Session-local roster: seeded per organization, then whatever this browser
 * session has added or imported. There is no backend (Task 0 risk R6), so
 * "persistence" here means surviving a refresh, not a real database.
 */
function getStoredEmployees(organizationId: string): Employee[] {
  const stored = readJson<Employee[]>(employeesKey(organizationId));
  if (stored) return stored;
  return SEED_EMPLOYEES[organizationId] ?? [];
}

function getStoredTrades(organizationId: string): TradeBatch[] {
  const stored = readJson<TradeBatch[]>(tradesKey(organizationId));
  if (stored) return stored;
  return SEED_TRADE_BATCHES[organizationId] ?? [];
}

/**
 * De-identifies an employee for an organization-scoped (L2) reader, per
 * DEV_10 L1-4. This is the enforcement point Task 0 risk R4 found missing in
 * the legacy build.
 */
function maskEmployee(employee: Employee): Employee {
  return { ...employee, name: employee.maskedName ?? employee.name };
}

function maskedNameFor(employeeId: string): string {
  const digits = employeeId.replace(/[^0-9]/g, '');
  return digits ? `EMP-${digits.padStart(3, '0')}` : `EMP-${employeeId}`;
}

/**
 * De-identifies a trade batch's participant labels for an organization-scoped
 * (L2) reader, per DEV_10 L1-4 — the same boundary `maskEmployee` enforces for
 * the employee roster. Seed batches (`data/mock/l2.ts`) were authored with
 * real names baked into `TradeLine.employeeLabel`; batches submitted through
 * this session already carry a masked label because `TradeEntry` builds it
 * from the already-masked `Employee.name` it read for an L2 session. Masking
 * here again is a no-op for those and the real fix for the seed data.
 */
function maskTradeBatch(batch: TradeBatch): TradeBatch {
  return {
    ...batch,
    lines: batch.lines.map((line) => ({
      ...line,
      employeeLabel: `${maskedNameFor(line.employeeId)} ${line.employeeId}`,
    })),
  };
}

function contributionRatio(employer: number, employee: number): number | undefined {
  return employer > 0 ? (employee / employer) * 100 : undefined;
}

/** Small, deliberate latency so loading states are exercised in the demo. */
const LATENCY_MS = 120;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS));
}

export const mockAdapter: DataAdapter = {
  source: 'mock',

  getSession(role) {
    return delay(USERS[role]);
  },

  listDemoPersonas() {
    return delay(PERSONAS);
  },

  listNotifications(scope: DataScope) {
    // L3 has no operational alerts; L2 sees only its own organization's.
    if (scope.kind === 'self') return delay<Notification[]>([]);
    if (scope.kind === 'organization') {
      return delay(notificationsFor('L2', ['N-002']));
    }
    return delay(notificationsFor('L1', ['N-001', 'N-002', 'N-003']));
  },

  markNotificationRead(id: string) {
    const receipts = readReceipts();
    receipts[id] = new Date().toISOString().slice(0, 19);
    writeJson(NOTIFICATIONS_READ_KEY, receipts);
    return delay(undefined);
  },

  markAllNotificationsRead(ids: string[]) {
    const receipts = readReceipts();
    const now = new Date().toISOString().slice(0, 19);
    ids.forEach((id) => {
      receipts[id] = now;
    });
    writeJson(NOTIFICATIONS_READ_KEY, receipts);
    return delay(undefined);
  },

  listFaqs() {
    return delay(FAQS);
  },

  getDataFreshness() {
    return delay(DATA_AS_OF);
  },

  /* ---------------------------------------------------------- onboarding */

  getOnboardingProgress(role) {
    return delay(readJson<OnboardingProgress>(onboardingKey(role)));
  },

  saveOnboardingProgress(progress) {
    writeJson(onboardingKey(progress.role), progress);
    return delay(progress);
  },

  completeOnboarding(role) {
    const existing = readJson<OnboardingProgress>(onboardingKey(role));
    const completed: OnboardingProgress = {
      role,
      currentStep: existing?.currentStep ?? 0,
      completedSteps: existing?.completedSteps ?? [],
      data: existing?.data ?? {},
      usedDemoData: existing?.usedDemoData ?? false,
      completedAt: new Date().toISOString().slice(0, 19),
    };
    writeJson(onboardingKey(role), completed);
    return delay(completed);
  },

  resetOnboarding(role) {
    removeKey(onboardingKey(role));
    return delay(undefined);
  },

  listPortfolioModels(): Promise<PortfolioModel[]> {
    return delay(readJson<PortfolioModel[]>(MODELS_KEY) ?? MOCK_MODELS);
  },

  getEmployeeIdentity(employeeId): Promise<EmployeeIdentity> {
    const identity = EMPLOYEE_IDENTITIES[employeeId];
    if (!identity) return Promise.reject(new Error(`查無員工資料：${employeeId}`));
    return delay(identity);
  },

  /* ------------------------------------------------------------ L3 */

  getEmployeeProfile(employeeId) {
    if (employeeId !== 'E001') return Promise.reject(new Error(`查無員工資料：${employeeId}`));
    // Onboarding may have overridden the goal inputs; those win over the seed.
    return delay({ ...MOCK_EMPLOYEE_PROFILE, ...storedGoalOverrides() });
  },

  getPersonalPortfolio(employeeId) {
    if (employeeId !== 'E001') return Promise.reject(new Error(`查無投資組合：${employeeId}`));
    const positions = MOCK_POSITIONS;
    return delay({
      positions,
      marketValue: positions.reduce((sum, position) => sum + position.marketValue, 0),
      cost: positions.reduce((sum, position) => sum + position.cost, 0),
      modelId: MOCK_EMPLOYEE_PROFILE.riskKey,
      riskKey: MOCK_EMPLOYEE_PROFILE.riskKey,
    });
  },

  listTransactions(employeeId) {
    return delay(MOCK_TRANSACTIONS.filter((transaction) => transaction.employeeId === employeeId));
  },

  getTransactionEvidence(employeeId, transactionId) {
    const transaction = MOCK_TRANSACTIONS.find(
      (candidate) => candidate.id === transactionId && candidate.employeeId === employeeId,
    );
    if (!transaction) return Promise.reject(new Error(`查無交易紀錄：${transactionId}`));
    if (transaction.status !== 'confirmed') {
      return Promise.reject(new Error('僅已確認的交易可下載交易憑證。'));
    }
    return delay(buildEvidence(transaction));
  },

  getKycAssessment(employeeId) {
    const stored = readJson<KycAssessment>(kycKey(employeeId));
    return delay(stored ?? (employeeId === 'E001' ? MOCK_KYC : null));
  },

  saveKycAssessment(assessment) {
    writeJson(kycKey(assessment.employeeId), assessment);
    return delay(assessment);
  },

  getPersonalDetails(employeeId) {
    const stored = readJson<PersonalDetails>(detailsKey(employeeId));
    return delay(stored ?? MOCK_PERSONAL_DETAILS);
  },

  savePersonalDetails(details) {
    writeJson(detailsKey(details.employeeId), details);
    return delay(details);
  },

  getNotificationPreferences(employeeId) {
    const stored = readJson<NotificationPreferences>(prefsKey(employeeId));
    return delay(stored ?? MOCK_NOTIFICATION_PREFERENCES);
  },

  saveNotificationPreferences(employeeId, preferences) {
    writeJson(prefsKey(employeeId), preferences);
    return delay(preferences);
  },

  /* ------------------------------------------------------------ L2 */

  getOrganization(organizationId) {
    const organization = findOrganization(organizationId);
    if (!organization) return Promise.reject(new Error(`查無機構資料：${organizationId}`));
    return delay(organization);
  },

  getOrganizationAumHistory(organizationId) {
    return delay(SEED_AUM_HISTORY[organizationId] ?? []);
  },

  listEmployees(scope) {
    if (scope.kind === 'self') return delay<Employee[]>([]);
    if (scope.kind === 'organization') {
      return delay(getStoredEmployees(scope.organizationId).map(maskEmployee));
    }
    // global (L1): every organization, real identities (DEV_10 L1-4 only masks organization scope).
    return delay(getAllOrganizations().flatMap((org) => getStoredEmployees(org.id)));
  },

  addEmployee(input: NewEmployeeInput) {
    const employees = getStoredEmployees(input.organizationId);
    if (employees.some((employee) => employee.id === input.id)) {
      return Promise.reject(new Error(`員工編號 ${input.id} 已存在。`));
    }
    const next: Employee = {
      id: input.id,
      organizationId: input.organizationId,
      name: input.name,
      maskedName: maskedNameFor(input.id),
      department: input.department,
      riskKey: input.riskKey,
      employerContribution: input.employerContribution,
      employeeContribution: input.employeeContribution,
      cost: 0,
      marketValue: 0,
      driftPct: 0,
      cumulativeReturnPct: 0,
      contributionRatioPct: contributionRatio(input.employerContribution, input.employeeContribution),
      status: 'pending',
    };
    writeJson(employeesKey(input.organizationId), [...employees, next]);
    return delay(next);
  },

  importEmployees(organizationId, rows: ImportedEmployeeRow[]) {
    const employees = getStoredEmployees(organizationId);
    const existingIds = new Set(employees.map((employee) => employee.id));
    const added: Employee[] = [];

    for (const row of rows) {
      if (!row.employeeId || existingIds.has(row.employeeId)) continue;
      existingIds.add(row.employeeId);
      const employerContribution = row.employerContribution ?? 0;
      const employeeContribution = row.employeeContribution ?? 0;
      added.push({
        id: row.employeeId,
        organizationId,
        name: row.name,
        maskedName: maskedNameFor(row.employeeId),
        department: row.department,
        riskKey: row.riskKey || 'RR4',
        employerContribution,
        employeeContribution,
        cost: 0,
        marketValue: 0,
        driftPct: 0,
        cumulativeReturnPct: 0,
        contributionRatioPct: contributionRatio(employerContribution, employeeContribution),
        status: 'pending',
      });
    }

    writeJson(employeesKey(organizationId), [...employees, ...added]);
    return delay(added);
  },

  listInvestmentAccounts(scope) {
    if (scope.kind === 'self') return delay([]);
    if (scope.kind === 'organization') {
      return delay(SEED_ACCOUNTS.filter((account) => account.organizationId === scope.organizationId));
    }
    return delay(SEED_ACCOUNTS);
  },

  listSecurities(): Promise<Security[]> {
    const fromModels = MOCK_MODELS.flatMap((model) => model.holdings.map((h) => ({ code: h.code, name: h.name })));
    const combined = new Map<string, Security>();
    [...fromModels, ...MOCK_SECURITIES].forEach((security) => combined.set(security.code, security));
    return delay([...combined.values()]);
  },

  listTradeBatches(scope) {
    if (scope.kind === 'self') return delay<TradeBatch[]>([]);
    if (scope.kind === 'organization') {
      return delay(getStoredTrades(scope.organizationId).map(maskTradeBatch));
    }
    return delay(getAllOrganizations().flatMap((org) => getStoredTrades(org.id)));
  },

  submitTradeBatch(input: NewTradeBatchInput) {
    const batches = getStoredTrades(input.organizationId);
    const batch: TradeBatch = {
      ...input,
      id: `TB-${Date.now()}`,
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 19),
    };
    writeJson(tradesKey(input.organizationId), [batch, ...batches]);
    return delay(batch);
  },

  listAdviceRuns(scope) {
    if (scope.kind === 'organization') {
      return delay(readJson<AdviceRun[]>(adviceKey(scope.organizationId)) ?? []);
    }
    const all = getAllOrganizations().flatMap((org) => readJson<AdviceRun[]>(adviceKey(org.id)) ?? []);
    return delay(all);
  },

  saveAdviceRun(run: AdviceRun) {
    const organizationId = run.organizationId ?? ALPHA_ORG_ID;
    const existing = readJson<AdviceRun[]>(adviceKey(organizationId)) ?? [];
    writeJson(adviceKey(organizationId), [run, ...existing]);
    return delay(run);
  },

  /* -------------------------------------------------------------- L1 */

  listOrganizations() {
    return delay(getAllOrganizations());
  },

  addOrganization(input: NewOrganizationInput) {
    const organization: Organization = {
      id: `org-${Date.now()}`,
      name: input.name,
      code: input.code,
      status: input.status,
      aum: input.initialAum ?? 0,
      cost: input.initialAum ?? 0,
      gain: 0,
      gainPct: 0,
      cash: 0,
      driftPct: 0,
      primaryAdministrator: input.primaryAdministrator,
      employeeCount: 0,
      monthlyChangePct: 0,
    };
    writeJson(ORGANIZATIONS_KEY, [...getAddedOrganizations(), organization]);
    return delay(organization);
  },

  savePortfolioModel(model: PortfolioModel) {
    const current = readJson<PortfolioModel[]>(MODELS_KEY) ?? MOCK_MODELS;
    const exists = current.some((candidate) => candidate.id === model.id);
    const next = exists
      ? current.map((candidate) => (candidate.id === model.id ? model : candidate))
      : [...current, model];
    writeJson(MODELS_KEY, next);
    return delay(model);
  },

  listAuditEvents() {
    return delay(AUDIT_EVENTS);
  },

  listImportResults() {
    return delay(IMPORT_RESULTS);
  },

  /**
   * Demo seed reset — Task 7.
   *
   * Everything this adapter writes lives under the `evp.` prefix in
   * localStorage: onboarding progress, KYC answers, personal details and
   * notification preferences, added/imported employees, saved models, trade
   * batches, advice runs, notification read receipts. Clearing that prefix
   * returns the app to its seeded state, because the seeds themselves are
   * module constants that were never mutated.
   *
   * The prefix is swept rather than a hand-listed set of keys: several are
   * templated per organization or per employee (`evp.employees.<orgId>`), so
   * an explicit list would silently rot as new ones are added.
   *
   * The signed-in persona (`evp.demo.role`) is deliberately *kept* — a
   * presenter resetting mid-demo wants their seed data back, not to be thrown
   * out to the sign-in screen.
   */
  resetDemoData() {
    const doomed: string[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('evp.') && key !== 'evp.demo.role') doomed.push(key);
      }
    } catch {
      // Storage unavailable — there is nothing stored to reset.
    }
    doomed.forEach(removeKey);
    return delay(undefined);
  },
};

/**
 * L3 onboarding collects the retirement goal; those answers take precedence
 * over the seed so the plan screens reflect what the employee actually entered.
 */
function storedGoalOverrides(): Partial<EmployeeFinancialProfile> {
  const progress = readJson<OnboardingProgress>(onboardingKey('L3'));
  const data = progress?.data as
    | {
        goal?: {
          currentAge?: number | null;
          targetRetirementAge?: number | null;
          currentAssets?: number | null;
          targetAssets?: number | null;
        };
        contribution?: { monthlyContribution?: number | null };
      }
    | undefined;
  if (!data?.goal) return {};

  const overrides: Partial<EmployeeFinancialProfile> = {};
  if (typeof data.goal.currentAge === 'number') overrides.currentAge = data.goal.currentAge;
  if (typeof data.goal.targetRetirementAge === 'number')
    overrides.targetRetirementAge = data.goal.targetRetirementAge;
  if (typeof data.goal.targetAssets === 'number')
    overrides.retirementTargetAssets = data.goal.targetAssets;
  if (typeof data.contribution?.monthlyContribution === 'number')
    overrides.monthlyEmployeeContribution = data.contribution.monthlyContribution;
  return overrides;
}

function buildEvidence(transaction: Transaction): EvidenceDocument {
  const lines = [
    '交易憑證 / Execution Evidence',
    '（示範文件：本檔案由前端依畫面資料產生，尚未串接正式文件服務）',
    '',
    `交易編號\t${transaction.id}`,
    `交易日期\t${transaction.date}`,
    `資金來源\t${transaction.source === 'employer' ? '機構(公司)' : '個人自提'}`,
    `交易類型\t${transaction.type}`,
    `標的\t\t${transaction.securityLabel}`,
    `金額\t\tNT$${transaction.amount.toLocaleString('zh-TW')}`,
    `狀態\t\t已確認`,
    `申請日期\t${transaction.detail?.appliedAt ?? '—'}`,
    `完成時間\t${transaction.detail?.settledAt ?? '—'}`,
    `憑證編號\t${transaction.detail?.reference ?? '—'}`,
  ];
  return {
    fileName: `${transaction.detail?.reference ?? transaction.id}.txt`,
    mimeType: 'text/plain;charset=utf-8',
    content: lines.join('\n'),
  };
}
