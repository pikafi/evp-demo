/**
 * Onboarding model — 05_ONBOARDING.md.
 *
 * Step lists, per-step form shapes, defaults, demo data, and validation live
 * here so the flow components stay presentational and the step count/order is
 * verifiable against the specification in one place.
 */

import type { RiskKey, RoleKey } from '@/domain/types';
import { isComplete as kycComplete } from '@/domain/kyc';

export interface OnboardingStepDef {
  id: string;
  /** Short label for the progress indicator. */
  label: string;
  heading: string;
  description: string;
  /** 05_ONBOARDING.md: skip is allowed only for non-required steps. */
  skippable: boolean;
}

/* ============================================================
   Step definitions
   ============================================================ */

const L1_STEPS: OnboardingStepDef[] = [
  {
    id: 'profile',
    label: '管理者資料',
    heading: '設定您的管理者資料',
    description: '這些資料會出現在稽核紀錄與通知寄送設定中。',
    skippable: false,
  },
  {
    id: 'organization',
    label: '首個機構',
    heading: '新增第一個客戶機構',
    description: '先建立一個機構，稍後可於機構管理中新增其他客戶。',
    skippable: false,
  },
  {
    id: 'models',
    label: '投組模型',
    heading: '設定投組模型庫',
    description: '從保守型 RR3、穩健型 RR4 與積極型 RR5 三個範本開始，確認風險假設與標的配置。',
    skippable: false,
  },
  {
    id: 'employees',
    label: '匯入員工',
    heading: '匯入員工名單',
    description: '上傳 Excel 或 CSV 名單，或稍後於機構管理中匯入。',
    skippable: true,
  },
  {
    id: 'review',
    label: '檢視與啟用',
    heading: '檢視設定並啟用',
    description: '確認以下設定無誤後即可進入管理平台。',
    skippable: false,
  },
];

const L2_STEPS: OnboardingStepDef[] = [
  {
    id: 'profile',
    label: '管理者資料',
    heading: '設定您的管理者資料',
    description: '確認您的身分與可存取的權限範圍。',
    skippable: false,
  },
  {
    id: 'plan',
    label: '計畫設定',
    heading: '設定公司計畫條件',
    description: '這些條件會決定員工的提撥金額與試算基準。',
    skippable: false,
  },
  {
    id: 'employees',
    label: '匯入員工',
    heading: '匯入員工名單',
    description: '上傳 Excel 或 CSV 名單，或稍後於員工管理中匯入。',
    skippable: true,
  },
  {
    id: 'models',
    label: '投組模型',
    heading: '檢視投組模型',
    description: '確認員工可使用的風險模型。依權限設定，公司端為唯讀檢視。',
    skippable: false,
  },
  {
    id: 'evp',
    label: '留才基準',
    heading: '留才價值基準',
    description: '依目前已提供的資料計算初始基準；資料不足的項目會明確列出。',
    skippable: false,
  },
  {
    id: 'review',
    label: '檢視與啟用',
    heading: '檢視設定並啟用',
    description: '確認以下設定無誤後即可進入公司管理平台。',
    skippable: false,
  },
];

const L3_STEPS: OnboardingStepDef[] = [
  {
    id: 'identity',
    label: '身分確認',
    heading: '確認您的基本資料',
    description: '以下資料由您的雇主提供。',
    skippable: false,
  },
  {
    id: 'goal',
    label: '退休目標',
    heading: '設定您的退休目標',
    description: '這些數字決定後續的試算基準，日後都可以調整。',
    skippable: false,
  },
  {
    id: 'kyc',
    label: '風險屬性',
    heading: '風險屬性評估',
    description: '五個問題，用來配對適合您的投資組合。',
    skippable: false,
  },
  {
    id: 'contribution',
    label: '自提設定',
    heading: '設定您的自提金額',
    description: '雇主提撥之外，您可以額外投入個人資金。',
    skippable: true,
  },
  {
    id: 'preview',
    label: '計畫預覽',
    heading: '您的計畫預覽',
    description: '依您填寫的條件推估，以下為估算值，非保證報酬。',
    skippable: false,
  },
  {
    id: 'complete',
    label: '完成',
    heading: '設定完成',
    description: '您的計畫已建立，隨時可以在規劃工具中調整假設。',
    skippable: false,
  },
];

export const ONBOARDING_STEPS: Record<RoleKey, OnboardingStepDef[]> = {
  L1: L1_STEPS,
  L2: L2_STEPS,
  L3: L3_STEPS,
};

/** Label of the final call to action, per 05_ONBOARDING.md. */
export const COMPLETION_CTA: Record<RoleKey, string> = {
  L1: '進入管理平台',
  L2: '進入公司管理平台',
  L3: '查看我的計畫',
};

/* ============================================================
   Form shapes
   ============================================================ */

export type NotificationPreference = 'all' | 'important' | 'none';
export type OrganizationStatusInput = 'signed' | 'negotiating';
export type EmployerContributionRule = 'percentage' | 'fixed';

export interface ImportedEmployeeRow {
  employeeId: string;
  name: string;
  department: string;
  riskKey: RiskKey | '';
  employerContribution: number | null;
  employeeContribution: number | null;
}

export interface EmployeeImportState {
  rows: ImportedEmployeeRow[];
  fileName: string | null;
  /** True when the user explicitly chose to import later. */
  skipped: boolean;
}

export interface L1OnboardingData {
  profile: { name: string; team: string; email: string; notification: NotificationPreference };
  organization: {
    name: string;
    code: string;
    administrator: string;
    status: OrganizationStatusInput;
    initialAum: number | null;
  };
  models: { availableModelIds: string[]; acknowledged: boolean };
  employees: EmployeeImportState;
}

export interface L2OnboardingData {
  profile: { name: string; company: string; department: string; email: string };
  plan: {
    employerRule: EmployerContributionRule;
    employerValue: number | null;
    selfContributionEnabled: boolean;
    effectiveDate: string;
    currency: string;
  };
  employees: EmployeeImportState;
  models: { availableModelIds: string[]; acknowledged: boolean };
}

export interface L3OnboardingData {
  identity: { name: string; employer: string; department: string; employerContribution: number };
  goal: {
    currentAge: number | null;
    targetRetirementAge: number | null;
    currentAssets: number | null;
    monthlyContribution: number | null;
    targetAssets: number | null;
  };
  kyc: { answers: Record<string, string>; result: RiskKey | null; confirmed: boolean };
  contribution: { monthlyContribution: number | null };
}

export type OnboardingData = L1OnboardingData | L2OnboardingData | L3OnboardingData;

/* ============================================================
   Defaults
   ============================================================ */

const EMPTY_IMPORT: EmployeeImportState = { rows: [], fileName: null, skipped: false };

export function defaultData(role: RoleKey): OnboardingData {
  switch (role) {
    case 'L1':
      return {
        profile: { name: '', team: '', email: '', notification: 'important' },
        organization: {
          name: '',
          code: '',
          administrator: '',
          status: 'negotiating',
          initialAum: null,
        },
        models: { availableModelIds: ['RR3', 'RR4', 'RR5'], acknowledged: false },
        employees: { ...EMPTY_IMPORT },
      } satisfies L1OnboardingData;
    case 'L2':
      return {
        profile: { name: '', company: '', department: '', email: '' },
        plan: {
          employerRule: 'percentage',
          employerValue: null,
          selfContributionEnabled: true,
          effectiveDate: '',
          currency: 'TWD',
        },
        employees: { ...EMPTY_IMPORT },
        models: { availableModelIds: ['RR3', 'RR4', 'RR5'], acknowledged: false },
      } satisfies L2OnboardingData;
    case 'L3':
      return {
        identity: { name: '', employer: '', department: '', employerContribution: 0 },
        goal: {
          currentAge: null,
          targetRetirementAge: null,
          currentAssets: null,
          monthlyContribution: null,
          targetAssets: null,
        },
        kyc: { answers: {}, result: null, confirmed: false },
        contribution: { monthlyContribution: null },
      } satisfies L3OnboardingData;
  }
}

/**
 * Merges persisted data over the defaults so a schema addition never crashes a
 * resumed session with a missing key.
 */
export function hydrateData(role: RoleKey, stored: unknown): OnboardingData {
  const base = defaultData(role) as unknown as Record<string, unknown>;
  if (!stored || typeof stored !== 'object') return base as unknown as OnboardingData;

  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(stored as Record<string, unknown>)) {
    if (!(key in base)) continue;
    const fallback = base[key];
    merged[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? { ...(fallback as object), ...(value as object) }
        : value;
  }
  return merged as unknown as OnboardingData;
}

/* ============================================================
   Demo data — 05_ONBOARDING.md §Shared: "Demo data option for presentations."
   Values mirror the legacy seed so a demo matches the current system.
   ============================================================ */

export function demoData(role: RoleKey): OnboardingData {
  switch (role) {
    case 'L1':
      return {
        profile: {
          name: '林經理',
          team: '投研管理部',
          email: 'manager@alpha-fund.example',
          notification: 'important',
        },
        organization: {
          name: '阿爾發科技股份有限公司',
          code: 'ALPHA',
          administrator: '陳人資',
          status: 'signed',
          initialAum: 12500000,
        },
        models: { availableModelIds: ['RR3', 'RR4', 'RR5'], acknowledged: true },
        employees: { rows: demoEmployeeRows(), fileName: '示範名單.xlsx', skipped: false },
      } satisfies L1OnboardingData;
    case 'L2':
      return {
        profile: {
          name: '陳人資',
          company: '阿爾發科技股份有限公司',
          department: '人力資源部',
          email: 'hr@alpha-tech.example',
        },
        plan: {
          employerRule: 'percentage',
          employerValue: 6,
          selfContributionEnabled: true,
          effectiveDate: '2026-01-01',
          currency: 'TWD',
        },
        employees: { rows: demoEmployeeRows(), fileName: '示範名單.xlsx', skipped: false },
        models: { availableModelIds: ['RR3', 'RR4', 'RR5'], acknowledged: true },
      } satisfies L2OnboardingData;
    case 'L3':
      return {
        identity: {
          name: '王小明',
          employer: '阿爾發科技股份有限公司',
          department: '研發部',
          employerContribution: 6000,
        },
        goal: {
          currentAge: 40,
          targetRetirementAge: 65,
          currentAssets: 814000,
          monthlyContribution: 3000,
          // Resolved retirement target. Previously 16,800,000, derived from
          // the replacement-ratio formula that produced the contradictory
          // 4.8% progress reading (Task 0 risk R2).
          targetAssets: 2400000,
        },
        kyc: {
          answers: {
            horizon: 'long',
            experience: 'some',
            drawdown: 'hold',
            income: 'stable',
            priority: 'balance',
          },
          result: 'RR4',
          confirmed: true,
        },
        contribution: { monthlyContribution: 3000 },
      } satisfies L3OnboardingData;
  }
}

/** Transcribed from the legacy `EMPLOYEES` seed (index.html:113). */
function demoEmployeeRows(): ImportedEmployeeRow[] {
  return [
    { employeeId: 'E001', name: '王大明', department: '研發部', riskKey: 'RR5', employerContribution: 15000, employeeContribution: 8000 },
    { employeeId: 'E002', name: '李阿姨', department: '財務部', riskKey: 'RR3', employerContribution: 5000, employeeContribution: 3000 },
    { employeeId: 'E003', name: '陳經理', department: '業務部', riskKey: 'RR4', employerContribution: 25000, employeeContribution: 0 },
    { employeeId: 'E004', name: '林小華', department: '行銷部', riskKey: 'RR5', employerContribution: 10000, employeeContribution: 5000 },
    { employeeId: 'E005', name: '張工程師', department: '研發部', riskKey: 'RR4', employerContribution: 12000, employeeContribution: 12000 },
    { employeeId: 'E006', name: '劉醫師', department: '醫療研發', riskKey: 'RR4', employerContribution: 0, employeeContribution: 0 },
    { employeeId: 'E007', name: '吳護理長', department: '照護中心', riskKey: 'RR3', employerContribution: 0, employeeContribution: 0 },
    { employeeId: 'E008', name: '游投資長', department: '投資部', riskKey: 'RR5', employerContribution: 0, employeeContribution: 0 },
  ];
}

/* ============================================================
   Validation
   ============================================================ */

export type FieldErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireText(value: string, message: string): string | null {
  return value.trim() ? null : message;
}

export function validateStep(role: RoleKey, stepId: string, data: OnboardingData): FieldErrors {
  const errors: FieldErrors = {};
  const set = (field: string, message: string | null) => {
    if (message) errors[field] = message;
  };

  if (role === 'L1') {
    const d = data as L1OnboardingData;
    if (stepId === 'profile') {
      set('name', requireText(d.profile.name, '請輸入姓名。'));
      set('team', requireText(d.profile.team, '請輸入所屬單位。'));
      if (!d.profile.email.trim()) set('email', '請輸入聯絡電子郵件。');
      else if (!EMAIL_PATTERN.test(d.profile.email.trim())) set('email', '電子郵件格式不正確。');
    }
    if (stepId === 'organization') {
      set('name', requireText(d.organization.name, '請輸入機構名稱。'));
      if (!d.organization.code.trim()) set('code', '請輸入機構代碼。');
      else if (!/^[A-Za-z0-9-]{2,20}$/.test(d.organization.code.trim()))
        set('code', '機構代碼僅能使用英數字與連字號，長度 2 至 20 字元。');
      set('administrator', requireText(d.organization.administrator, '請輸入主要管理人。'));
      if (d.organization.initialAum !== null && d.organization.initialAum < 0)
        set('initialAum', '初始資產不得為負數。');
    }
    if (stepId === 'models' && !d.models.acknowledged)
      set('acknowledged', '請確認已檢視三個模型的風險假設與配置。');
    if (stepId === 'models' && d.models.availableModelIds.length === 0)
      set('availableModelIds', '請至少啟用一個投組模型。');
  }

  if (role === 'L2') {
    const d = data as L2OnboardingData;
    if (stepId === 'profile') {
      set('name', requireText(d.profile.name, '請輸入姓名。'));
      set('company', requireText(d.profile.company, '請輸入公司名稱。'));
      set('department', requireText(d.profile.department, '請輸入部門。'));
      if (!d.profile.email.trim()) set('email', '請輸入聯絡電子郵件。');
      else if (!EMAIL_PATTERN.test(d.profile.email.trim())) set('email', '電子郵件格式不正確。');
    }
    if (stepId === 'plan') {
      if (d.plan.employerValue === null) set('employerValue', '請輸入雇主提撥條件。');
      else if (d.plan.employerValue <= 0) set('employerValue', '雇主提撥須大於 0。');
      else if (d.plan.employerRule === 'percentage' && d.plan.employerValue > 100)
        set('employerValue', '提撥比例不得超過 100%。');
      set('effectiveDate', requireText(d.plan.effectiveDate, '請選擇生效日期。'));
    }
    if (stepId === 'models' && !d.models.acknowledged)
      set('acknowledged', '請確認開放給員工的投組模型。');
    if (stepId === 'models' && d.models.availableModelIds.length === 0)
      set('availableModelIds', '請至少開放一個投組模型。');
  }

  if (role === 'L3') {
    const d = data as L3OnboardingData;
    if (stepId === 'goal') {
      const { currentAge, targetRetirementAge, currentAssets, monthlyContribution, targetAssets } =
        d.goal;
      if (currentAge === null) set('currentAge', '請輸入目前年齡。');
      else if (currentAge < 18 || currentAge > 75) set('currentAge', '目前年齡請介於 18 至 75 歲。');

      if (targetRetirementAge === null) set('targetRetirementAge', '請輸入目標退休年齡。');
      else if (targetRetirementAge > 90) set('targetRetirementAge', '目標退休年齡請小於 90 歲。');
      else if (currentAge !== null && targetRetirementAge <= currentAge)
        set('targetRetirementAge', '目標退休年齡須大於目前年齡。');

      if (currentAssets === null) set('currentAssets', '請輸入目前退休資產，若尚未累積請填 0。');
      else if (currentAssets < 0) set('currentAssets', '金額不得為負數。');

      if (monthlyContribution === null) set('monthlyContribution', '請輸入每月個人提撥，若暫不提撥請填 0。');
      else if (monthlyContribution < 0) set('monthlyContribution', '金額不得為負數。');

      if (targetAssets === null) set('targetAssets', '請輸入目標退休資產。');
      else if (targetAssets <= 0) set('targetAssets', '目標退休資產須大於 0。');
    }
    if (stepId === 'kyc') {
      if (!kycComplete(d.kyc.answers)) set('answers', '請回答全部五個問題。');
      else if (!d.kyc.confirmed) set('confirmed', '請確認評估結果後繼續。');
    }
    if (stepId === 'contribution') {
      const value = d.contribution.monthlyContribution;
      if (value !== null && value < 0) set('monthlyContribution', '金額不得為負數。');
    }
  }

  return errors;
}
