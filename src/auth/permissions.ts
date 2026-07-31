/**
 * Role capabilities — port of the legacy `ROLES` config (index.html:821), which
 * DEV_10 designates as the RBAC source of truth.
 *
 * Two rules from DEV_10 that the legacy build asserted but did not enforce
 * (Task 0 risk R4) are enforced here instead:
 *  - L2 may read employee investment data but NOT employee identity; the
 *    adapter de-identifies rows before they reach a component.
 *  - Portfolio models are read-only for L2.
 */

import type { RoleKey } from '@/domain/types';

export type Capability =
  | 'organizations.view'
  | 'organizations.manage'
  | 'models.view'
  | 'models.edit'
  | 'advice.execute'
  | 'employees.view'
  /** Read real names/IDs. Withheld from L2 per DEV_10 L1-4. */
  | 'employees.viewIdentity'
  | 'employees.edit'
  | 'employees.import'
  | 'trades.view'
  | 'trades.record'
  | 'simulation.execute'
  | 'evp.execute'
  | 'system.manage'
  | 'personal.view'
  | 'personal.download'
  | 'personal.edit';

const L1_CAPABILITIES: Capability[] = [
  'organizations.view',
  'organizations.manage',
  'models.view',
  'models.edit',
  'advice.execute',
  'employees.view',
  'employees.viewIdentity',
  'employees.edit',
  'employees.import',
  'trades.view',
  'trades.record',
  'simulation.execute',
  'system.manage',
];

const L2_CAPABILITIES: Capability[] = [
  'organizations.view',
  // 'models.edit' deliberately absent — models are read-only for L2.
  'models.view',
  'advice.execute',
  'employees.view',
  // 'employees.viewIdentity' deliberately absent — DEV_10 L1-4.
  'employees.edit',
  'employees.import',
  'trades.view',
  'trades.record',
  'simulation.execute',
  'evp.execute',
];

const L3_CAPABILITIES: Capability[] = ['personal.view', 'personal.download', 'personal.edit'];

export const ROLE_CAPABILITIES: Record<RoleKey, Capability[]> = {
  L1: L1_CAPABILITIES,
  L2: L2_CAPABILITIES,
  L3: L3_CAPABILITIES,
};

export function can(role: RoleKey, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

/** Human-readable capability names, used by the onboarding permission summary. */
export const CAPABILITY_LABELS: Record<Capability, string> = {
  'organizations.view': '檢視機構資料',
  'organizations.manage': '新增與管理機構',
  'models.view': '檢視投組模型',
  'models.edit': '編輯與發佈投組模型',
  'advice.execute': '執行投組建議試算',
  'employees.view': '檢視員工投資資料',
  'employees.viewIdentity': '檢視員工身分資料',
  'employees.edit': '編輯員工資料',
  'employees.import': '匯入員工名單',
  'trades.view': '檢視交易紀錄',
  'trades.record': '登錄成交回報',
  'simulation.execute': '執行市場模擬',
  'evp.execute': '執行留才效益試算',
  'system.manage': '管理系統設定與全域監控',
  'personal.view': '檢視個人資產',
  'personal.download': '下載個人交易憑證',
  'personal.edit': '編輯個人設定與試算',
};

/**
 * The slice of data a role may read. Enforced in the adapter, never in a view,
 * so a component cannot accidentally widen it.
 */
export type DataScope =
  | { kind: 'global' }
  | { kind: 'organization'; organizationId: string }
  | { kind: 'self'; employeeId: string };

export const ROLE_LABELS: Record<RoleKey, string> = {
  L1: 'L1 投研管理',
  L2: 'L2 公司管理人',
  L3: 'L3 員工',
};

export const ROLE_DESCRIPTIONS: Record<RoleKey, string> = {
  L1: '全域存取。管理機構、投組模型、員工投資、交易與市場模擬。',
  L2: '公司範圍。檢視投資成效與留才價值、管理員工、執行試算與交易。',
  L3: '個人資產。檢視投組成長、退休準備、成交明細與風險屬性。',
};

/** Where each role lands after sign-in or onboarding completion. */
export const ROLE_HOME: Record<RoleKey, string> = {
  L1: '/l1/overview',
  L2: '/l2/overview',
  L3: '/l3/plan',
};

/** URL prefix a role is confined to. Used by the route guard. */
export const ROLE_PREFIX: Record<RoleKey, string> = {
  L1: '/l1',
  L2: '/l2',
  L3: '/l3',
};
