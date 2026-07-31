/**
 * Role-aware navigation model — 03_APP_STRUCTURE.md.
 *
 * The old build gave nearly every screenshot its own sidebar entry. This is the
 * replacement: at most six primary items per role (06_SCREEN_SPECS.md), each
 * grouping related tasks behind page-level tabs.
 *
 * This module is the single source of truth for both the top bar and the tab
 * strips. Routes are declared in `routes.tsx` against the same paths.
 */

import type { RoleKey } from '@/domain/types';

export interface NavItem {
  key: string;
  label: string;
  /** Route the primary nav item links to. */
  to: string;
  /** Any route starting with one of these marks the item active. */
  match: string[];
  /** Page-level tabs shown beneath the page header for this section. */
  tabs?: TabItem[];
}

export interface TabItem {
  label: string;
  to: string;
  /** Match the route exactly instead of by prefix. Needed for index routes. */
  end?: boolean;
}

const L1_NAV: NavItem[] = [
  {
    key: 'overview',
    label: '總覽',
    to: '/l1/overview',
    match: ['/l1/overview'],
  },
  {
    key: 'organizations',
    label: '機構',
    to: '/l1/organizations',
    match: ['/l1/organizations'],
    tabs: [
      { label: '機構列表', to: '/l1/organizations', end: true },
      { label: '員工', to: '/l1/organizations/employees' },
      { label: '帳號與權限', to: '/l1/organizations/accounts' },
    ],
  },
  {
    key: 'portfolios',
    label: '投資組合',
    to: '/l1/portfolios',
    match: ['/l1/portfolios'],
    tabs: [
      { label: '模型庫', to: '/l1/portfolios', end: true },
      { label: '建議試算', to: '/l1/portfolios/advice' },
      { label: '配置比較', to: '/l1/portfolios/comparison' },
    ],
  },
  {
    key: 'operations',
    label: '交易作業',
    to: '/l1/operations/trades',
    match: ['/l1/operations'],
    tabs: [
      { label: '新增交易', to: '/l1/operations/trades/new' },
      { label: '交易紀錄', to: '/l1/operations/trades', end: true },
      { label: '匯入紀錄', to: '/l1/operations/imports' },
    ],
  },
  {
    key: 'simulation',
    label: '市場模擬',
    to: '/l1/simulation',
    match: ['/l1/simulation'],
  },
  {
    key: 'system',
    label: '系統',
    to: '/l1/system',
    match: ['/l1/system'],
    tabs: [
      { label: '全域監控', to: '/l1/system', end: true },
      { label: '通知', to: '/l1/system/notifications' },
      { label: '系統設定', to: '/l1/system/settings' },
      { label: '稽核紀錄', to: '/l1/system/audit' },
    ],
  },
];

const L2_NAV: NavItem[] = [
  {
    key: 'overview',
    label: '總覽',
    to: '/l2/overview',
    match: ['/l2/overview'],
  },
  {
    key: 'people',
    label: '員工',
    to: '/l2/people',
    match: ['/l2/people'],
    tabs: [
      { label: '員工列表', to: '/l2/people', end: true },
      { label: '匯入與紀錄', to: '/l2/people/imports' },
    ],
  },
  {
    key: 'plan',
    label: '計畫',
    to: '/l2/plan/evp',
    match: ['/l2/plan'],
    tabs: [
      { label: '留才價值', to: '/l2/plan/evp' },
      { label: '投組模型', to: '/l2/plan/models' },
      { label: '建議試算', to: '/l2/plan/advice' },
    ],
  },
  {
    key: 'operations',
    label: '交易作業',
    to: '/l2/operations/trades',
    match: ['/l2/operations'],
    tabs: [
      { label: '新增交易', to: '/l2/operations/trades/new' },
      { label: '交易紀錄', to: '/l2/operations/trades', end: true },
    ],
  },
  {
    key: 'simulation',
    label: '市場模擬',
    to: '/l2/simulation',
    match: ['/l2/simulation'],
  },
];

const L3_NAV: NavItem[] = [
  {
    key: 'plan',
    label: '我的計畫',
    to: '/l3/plan',
    match: ['/l3/plan'],
  },
  {
    key: 'portfolio',
    label: '投資組合',
    to: '/l3/portfolio',
    match: ['/l3/portfolio'],
    tabs: [
      { label: '投組總覽', to: '/l3/portfolio', end: true },
      { label: '配置與績效', to: '/l3/portfolio/performance' },
      { label: '成交明細', to: '/l3/portfolio/transactions' },
    ],
  },
  {
    key: 'planning',
    label: '規劃工具',
    to: '/l3/planning/retirement',
    match: ['/l3/planning'],
    tabs: [
      { label: '退休試算', to: '/l3/planning/retirement' },
      { label: '動態提領', to: '/l3/planning/withdrawal' },
      { label: '準備進度', to: '/l3/planning/progress' },
    ],
  },
  {
    key: 'profile',
    label: '個人設定',
    to: '/l3/profile',
    match: ['/l3/profile'],
    tabs: [
      { label: '個人資料', to: '/l3/profile', end: true },
      { label: '風險屬性', to: '/l3/profile/kyc' },
      { label: '安全設定', to: '/l3/profile/security' },
      { label: '通知設定', to: '/l3/profile/notifications' },
    ],
  },
];

export const NAVIGATION: Record<RoleKey, NavItem[]> = {
  L1: L1_NAV,
  L2: L2_NAV,
  L3: L3_NAV,
};

/** The primary nav item that owns the given pathname, if any. */
export function findNavItem(role: RoleKey, pathname: string): NavItem | undefined {
  return NAVIGATION[role].find((item) =>
    item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)),
  );
}
