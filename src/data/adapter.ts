/**
 * The mock ⇄ live boundary (01_MASTER_PROMPT.md §16).
 *
 * Components never import from `data/mock` or `data/live` directly — they call
 * `useAdapter()` and receive this interface. Swapping to a real backend means
 * implementing `DataAdapter` once, not editing screens.
 *
 * The interface grows one task at a time. What is declared here is what Task 1
 * needs; each later task adds its own methods rather than stubbing the whole
 * surface up front, so "unimplemented" is a compile error rather than a
 * runtime surprise.
 */

import type { DataScope } from '@/auth/permissions';
import type {
  AccountPosition,
  AdviceRun,
  AumHistoryPoint,
  AuditEvent,
  Employee,
  EmployeeFinancialProfile,
  ImportResult,
  InvestmentAccount,
  IsoDateTime,
  KycAssessment,
  FaqEntry,
  Notification,
  OnboardingProgress,
  Organization,
  OrganizationStatus,
  PortfolioModel,
  RiskKey,
  RoleKey,
  Security,
  TradeBatch,
  Transaction,
  User,
} from '@/domain/types';
import type { ImportedEmployeeRow } from '@/domain/onboarding';
import type { NotificationPreferences, PersonalDetails } from '@/data/mock/l3';

export type { NotificationPreferences, PersonalDetails } from '@/data/mock/l3';

/** An employee's holdings plus the model they are matched to. */
export interface PersonalPortfolio {
  positions: AccountPosition[];
  marketValue: number;
  cost: number;
  modelId: string;
  riskKey: RiskKey;
}

/**
 * Locally generated execution evidence. There is no document service (Task 0
 * risk R6), so the file is produced in the browser from data already on screen
 * and is labelled as a demo document inside its own body.
 */
export interface EvidenceDocument {
  fileName: string;
  mimeType: string;
  content: string;
}

/** A selectable persona in the demo role switcher. Demo mode only. */
export interface DemoPersona {
  role: RoleKey;
  name: string;
  title: string;
  organizationName?: string;
}

/**
 * Employer-supplied identity shown read-only in L3 onboarding step 1
 * (05_ONBOARDING.md: "these values come from the employer and may be read-only").
 */
export interface EmployeeIdentity {
  name: string;
  employer: string;
  department: string;
  /** Monthly employer contribution. */
  employerContribution: number;
}

/** Manual employee creation — 「新增員工」. */
export interface NewEmployeeInput {
  organizationId: string;
  id: string;
  name: string;
  department: string;
  riskKey: RiskKey;
  employerContribution: number;
  employeeContribution: number;
}

/** A trade batch before it is assigned an id, status, and submission stamp. */
export type NewTradeBatchInput = Omit<TradeBatch, 'id' | 'status' | 'submittedAt'>;

/** New client organization — 「新增機構」 (L1 Organizations). */
export interface NewOrganizationInput {
  name: string;
  code: string;
  status: OrganizationStatus;
  primaryAdministrator: string;
  /** Left null when the org has not been funded yet; AUM then accumulates from trade batches. */
  initialAum: number | null;
}

export interface DataAdapter {
  /** Labelled in code only — never surfaced in the UI (09_CHART_AND_DATA_REQUIREMENTS.md). */
  readonly source: 'mock' | 'live';

  // ---- Task 1: session, shell chrome ----
  getSession(role: RoleKey): Promise<User>;
  listDemoPersonas(): Promise<DemoPersona[]>;
  listNotifications(scope: DataScope): Promise<Notification[]>;
  /** Stamps one notification read. Persisted, so the badge stays cleared. */
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(ids: string[]): Promise<void>;
  /** Help/FAQ content for the drawer, filtered to the role by the caller. */
  listFaqs(): Promise<FaqEntry[]>;
  /** Timestamp shown by `DataFreshness` wherever financial data appears. */
  getDataFreshness(): Promise<IsoDateTime>;

  // ---- Task 2: onboarding ----
  /** Null when the role has never started onboarding. */
  getOnboardingProgress(role: RoleKey): Promise<OnboardingProgress | null>;
  /** Called after every step, per 05_ONBOARDING.md §Shared. */
  saveOnboardingProgress(progress: OnboardingProgress): Promise<OnboardingProgress>;
  /** Stamps `completedAt`; the guard then stops routing the user to onboarding. */
  completeOnboarding(role: RoleKey): Promise<OnboardingProgress>;
  /** Backs 「重新設定」. */
  resetOnboarding(role: RoleKey): Promise<void>;
  /** R3/R4/R5 library, reviewed in L1 step 3 and L2 step 4. */
  listPortfolioModels(): Promise<PortfolioModel[]>;
  getEmployeeIdentity(employeeId: string): Promise<EmployeeIdentity>;

  // ---- Task 3: L3 employee experience ----
  getEmployeeProfile(employeeId: string): Promise<EmployeeFinancialProfile>;
  getPersonalPortfolio(employeeId: string): Promise<PersonalPortfolio>;
  listTransactions(employeeId: string): Promise<Transaction[]>;
  /** Generates the downloadable execution evidence for one transaction. */
  getTransactionEvidence(employeeId: string, transactionId: string): Promise<EvidenceDocument>;
  getKycAssessment(employeeId: string): Promise<KycAssessment | null>;
  saveKycAssessment(assessment: KycAssessment): Promise<KycAssessment>;
  getPersonalDetails(employeeId: string): Promise<PersonalDetails>;
  savePersonalDetails(details: PersonalDetails): Promise<PersonalDetails>;
  getNotificationPreferences(employeeId: string): Promise<NotificationPreferences>;
  saveNotificationPreferences(
    employeeId: string,
    preferences: NotificationPreferences,
  ): Promise<NotificationPreferences>;

  // ---- Task 4: L2 company experience ----
  getOrganization(organizationId: string): Promise<Organization>;
  getOrganizationAumHistory(organizationId: string): Promise<AumHistoryPoint[]>;
  /**
   * Scope-aware: an `organization` scope (L2) receives de-identified employees
   * (`name` replaced by `maskedName`) per DEV_10 L1-4; a `global` scope (L1)
   * receives real identities. Enforced here, not in a component, closing
   * Task 0 risk R4 (the legacy build asserted this boundary but a stray
   * `|| true` in its filter made it a no-op).
   */
  listEmployees(scope: DataScope): Promise<Employee[]>;
  addEmployee(input: NewEmployeeInput): Promise<Employee>;
  importEmployees(organizationId: string, rows: ImportedEmployeeRow[]): Promise<Employee[]>;
  listInvestmentAccounts(scope: DataScope): Promise<InvestmentAccount[]>;
  listSecurities(): Promise<Security[]>;
  listTradeBatches(scope: DataScope): Promise<TradeBatch[]>;
  submitTradeBatch(input: NewTradeBatchInput): Promise<TradeBatch>;
  listAdviceRuns(scope: DataScope): Promise<AdviceRun[]>;
  saveAdviceRun(run: AdviceRun): Promise<AdviceRun>;

  // ---- Task 5: L1 multi-organization, model library/editor, system monitoring ----
  /** Every organization on the platform. L1 only — L2/L3 read their own via `getOrganization`. */
  listOrganizations(): Promise<Organization[]>;
  addOrganization(input: NewOrganizationInput): Promise<Organization>;
  /** Upserts by `id` — creates a new model when the id is unseen, otherwise updates it. */
  savePortfolioModel(model: PortfolioModel): Promise<PortfolioModel>;
  listAuditEvents(): Promise<AuditEvent[]>;
  listImportResults(): Promise<ImportResult[]>;

  // ---- Task 7: demo QA ----
  /**
   * Clears everything the demo has written and returns the app to its seeded
   * state. Demo affordance only — a live backend would not expose this.
   */
  resetDemoData(): Promise<void>;
}

/** Thrown by the live adapter until the corresponding endpoint exists. */
export class NotImplementedError extends Error {
  constructor(method: string) {
    super(`Live adapter: ${method} 尚未串接後端。`);
    this.name = 'NotImplementedError';
  }
}

/** Resolves the data scope a signed-in user is confined to. */
export function scopeForUser(user: User): DataScope {
  switch (user.role) {
    case 'L1':
      return { kind: 'global' };
    case 'L2':
      return { kind: 'organization', organizationId: user.organizationId ?? '' };
    case 'L3':
      return { kind: 'self', employeeId: user.employeeId ?? '' };
  }
}
