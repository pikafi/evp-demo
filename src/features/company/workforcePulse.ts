/**
 * L2 Overview reactions — what a company administrator needs to hear first.
 *
 * This page answers "is the benefit working, and for whom". Its reactions are
 * therefore about *people*: how many are covered, whether any department is
 * being left behind, and whether accounts need rebalancing — not about an
 * individual's retirement projection, and not about platform-wide AUM.
 *
 * Its thresholds are its own. Nothing here is borrowed from L3 My Plan's
 * retirement engine or from L1's platform pulse; the only number shared with
 * L1 is the 3% allocation drift, which is a standing operational threshold of
 * the product rather than a page-level judgement.
 *
 * The register sits between L1 and L3. An administrator is looking at their
 * colleagues, so a genuine coverage milestone is worth marking warmly — but a
 * gap is a fact about a department, not a criticism of it, and the copy stays
 * on the side of describing rather than blaming.
 */

import type { DemoOption } from '@/components/platform/DemoController';
import type { Reaction } from '@/components/platform/reactionModel';
import { computeCoverage } from '@/domain/engines/evp';
import { formatCurrency, formatPercent, formatRatio } from '@/lib/format';
import type { Employee } from '@/domain/types';

/** Which figure on L2 Overview a reaction is about. */
export type WorkforceFocus = 'aum' | 'coverage' | 'selfContribution' | 'exceptions';

export type WorkforceReaction = Reaction<WorkforceFocus> & {
  /** Developer-facing. Never rendered. */
  reason: string;
};

export const WORKFORCE_THRESHOLDS = {
  /** Participation, 0–100. */
  coveragePct: {
    /** Below this, coverage is the thing to talk about. */
    low: 60,
    /** Worth marking. */
    strong: 85,
    /** Everyone is in. */
    complete: 100,
  },
  /**
   * Gap in participation points between the whole company and its weakest
   * department. Below this it is a small-headcount rounding artifact rather
   * than a pattern.
   */
  departmentGapPts: 10,
  /** Allocation drift, in points — the product's standing operational threshold. */
  driftPct: 3,
  /** Share of funded accounts breaching drift, 0–100. */
  driftShare: { notice: 10, warning: 25 },
  /** Employee self-contribution as a share of all contributions, 0–100. */
  selfContributionPct: { low: 20, strong: 40 },
} as const;

export interface WorkforceInput {
  employees: Employee[];
  organizationAum: number;
  monthlyChangePct: number;
}

/* ----------------------------------------------------------------- pieces */

function funded(employees: Employee[]): Employee[] {
  return employees.filter((e) => e.marketValue > 0);
}

function breaches(employees: Employee[]): Employee[] {
  return funded(employees).filter((e) => Math.abs(e.driftPct) >= WORKFORCE_THRESHOLDS.driftPct);
}

interface DepartmentGap {
  department: string;
  coveragePct: number;
  gapPts: number;
}

function weakestDepartment(employees: Employee[], companyPct: number): DepartmentGap | null {
  const groups = new Map<string, Employee[]>();
  employees.forEach((e) => {
    const list = groups.get(e.department) ?? [];
    list.push(e);
    groups.set(e.department, list);
  });
  if (groups.size < 2) return null;

  let worst: DepartmentGap | null = null;
  groups.forEach((list, department) => {
    const pct = computeCoverage(list).coveragePct;
    if (!worst || pct < worst.coveragePct) {
      worst = { department, coveragePct: pct, gapPts: companyPct - pct };
    }
  });
  return worst;
}

/* ------------------------------------------------------------- candidates */

function lowCoverage(input: WorkforceInput): WorkforceReaction | null {
  const coverage = computeCoverage(input.employees);
  if (coverage.headcount === 0) return null;
  if (coverage.coveragePct >= WORKFORCE_THRESHOLDS.coveragePct.low) return null;

  const missing = coverage.headcount - coverage.participants;
  return {
    id: 'low-coverage',
    severity: 'warning',
    tone: 'attention',
    reason: `coverage ${coverage.coveragePct.toFixed(1)}% is below ${WORKFORCE_THRESHOLDS.coveragePct.low}%`,
    headline: '參與率偏低',
    body: `${coverage.headcount} 位員工中有 ${missing} 位尚未開始提撥，參與率 ${formatRatio(
      coverage.coveragePct,
    )}。`,
    reassurance: 'Alpha 會持續追蹤參與狀況，並協助你檢視哪些單位需要再次說明制度內容。',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'alert',
    focus: 'coverage',
    usesDemoData: false,
  };
}

function departmentGap(input: WorkforceInput): WorkforceReaction | null {
  const coverage = computeCoverage(input.employees);
  const worst = weakestDepartment(input.employees, coverage.coveragePct);
  if (!worst || worst.gapPts < WORKFORCE_THRESHOLDS.departmentGapPts) return null;

  return {
    id: 'department-gap',
    severity: 'notice',
    tone: 'attention',
    reason: `${worst.department} is ${worst.gapPts.toFixed(1)}pts below company coverage`,
    headline: `${worst.department}的參與率落後`,
    body: `該單位參與率 ${formatRatio(worst.coveragePct)}，比全公司低 ${worst.gapPts.toFixed(
      1,
    )} 個百分點。`,
    reassurance: 'Alpha 會持續更新各單位的參與狀況，供你判斷是否需要補充說明。',
    pose: 'peeking',
    entrance: 'mood-peek',
    idles: false,
    decor: 'alert',
    focus: 'coverage',
    usesDemoData: false,
  };
}

function driftExceptions(input: WorkforceInput): WorkforceReaction | null {
  const pool = funded(input.employees);
  const off = breaches(input.employees);
  if (pool.length === 0 || off.length === 0) return null;

  const share = (off.length / pool.length) * 100;
  if (share < WORKFORCE_THRESHOLDS.driftShare.notice) return null;
  const severe = share >= WORKFORCE_THRESHOLDS.driftShare.warning;

  return {
    id: 'drift-exceptions',
    severity: severe ? 'warning' : 'notice',
    tone: 'attention',
    reason: `${off.length}/${pool.length} funded accounts breach ${WORKFORCE_THRESHOLDS.driftPct}% drift`,
    headline: `有 ${off.length} 位員工的配置需要檢視`,
    body: `配置偏離超過 ${WORKFORCE_THRESHOLDS.driftPct}%，占已投資帳戶的 ${formatRatio(share)}。`,
    reassurance: 'Alpha 會依最新市值持續計算偏離幅度，並在再平衡試算中提供建議調整。',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'alert',
    focus: 'exceptions',
    usesDemoData: false,
  };
}

function fullCoverage(input: WorkforceInput): WorkforceReaction | null {
  const coverage = computeCoverage(input.employees);
  if (coverage.headcount === 0) return null;
  if (coverage.coveragePct < WORKFORCE_THRESHOLDS.coveragePct.complete) return null;

  return {
    id: 'full-coverage',
    severity: 'positive',
    tone: 'bright',
    reason: 'every employee is contributing',
    headline: 'YAY！全體員工都已參與',
    body: `${coverage.headcount} 位員工全部都有提撥，每月合計投入 ${formatCurrency(
      coverage.monthlyEmployerTotal + coverage.monthlyEmployeeTotal,
    )}。`,
    pose: 'celebrating',
    entrance: 'mood-cheer',
    idles: true,
    decor: 'confetti',
    focus: 'coverage',
    usesDemoData: false,
  };
}

function strongCoverage(input: WorkforceInput): WorkforceReaction | null {
  const coverage = computeCoverage(input.employees);
  if (coverage.headcount === 0) return null;
  const { strong, complete } = WORKFORCE_THRESHOLDS.coveragePct;
  if (coverage.coveragePct < strong || coverage.coveragePct >= complete) return null;

  return {
    id: 'strong-coverage',
    severity: 'positive',
    tone: 'bright',
    reason: `coverage ${coverage.coveragePct.toFixed(1)}% is at or above ${strong}%`,
    headline: '參與率維持在高水準',
    body: `${coverage.headcount} 位員工中有 ${coverage.participants} 位持續提撥，參與率 ${formatRatio(
      coverage.coveragePct,
    )}。`,
    pose: 'presenting',
    entrance: 'mood-present',
    idles: true,
    decor: 'chevrons',
    focus: 'coverage',
    usesDemoData: false,
  };
}

function selfContributionStrength(input: WorkforceInput): WorkforceReaction | null {
  const coverage = computeCoverage(input.employees);
  if (coverage.selfContributionRatioPct === null) return null;
  if (coverage.selfContributionRatioPct < WORKFORCE_THRESHOLDS.selfContributionPct.strong) {
    return null;
  }

  return {
    id: 'self-contribution-strength',
    severity: 'positive',
    tone: 'bright',
    reason: `employee share of contributions is ${coverage.selfContributionRatioPct.toFixed(1)}%`,
    headline: '員工自提意願很高',
    body: `每月投入中有 ${formatRatio(
      coverage.selfContributionRatioPct,
    )} 來自員工自提，合計 ${formatCurrency(coverage.monthlyEmployeeTotal)}。`,
    pose: 'celebrating',
    entrance: 'mood-dash',
    idles: true,
    decor: 'speed',
    focus: 'selfContribution',
    usesDemoData: false,
  };
}

function steady(input: WorkforceInput): WorkforceReaction {
  const coverage = computeCoverage(input.employees);
  return {
    id: 'steady',
    severity: 'neutral',
    tone: 'calm',
    reason: 'no warning and no milestone condition met',
    headline: '制度運作穩定',
    body: `${coverage.participants} / ${coverage.headcount} 位員工持續提撥，投資總資產 ${formatCurrency(
      input.organizationAum,
    )}（月變動 ${formatPercent(input.monthlyChangePct)}）。`,
    pose: 'neutral',
    entrance: 'mood-settle',
    idles: true,
    decor: 'dots',
    focus: 'aum',
    usesDemoData: false,
  };
}

/* --------------------------------------------------------------- priority */

type Candidate = (input: WorkforceInput) => WorkforceReaction | null;

const ALL: Candidate[] = [
  lowCoverage,
  driftExceptions,
  departmentGap,
  fullCoverage,
  strongCoverage,
  selfContributionStrength,
  steady,
];

/**
 * People before portfolios: someone excluded from the benefit outranks an
 * account that needs rebalancing, because only one of those is a person
 * missing out. Positives then run from the broadest fact (everyone is in) to
 * the narrowest (self-contribution is strong). Notices sit below the positives
 * but above `steady`.
 */
const PRIORITY: Candidate[] = [
  (i) => firstWith(ALL, i, (r) => r.severity === 'warning'),
  fullCoverage,
  strongCoverage,
  selfContributionStrength,
  (i) => firstWith(ALL, i, (r) => r.severity === 'notice'),
  steady,
];

function firstWith(
  candidates: Candidate[],
  input: WorkforceInput,
  accept: (r: WorkforceReaction) => boolean,
): WorkforceReaction | null {
  for (const candidate of candidates) {
    const result = candidate(input);
    if (result && accept(result)) return result;
  }
  return null;
}

export function evaluateWorkforcePulse(input: WorkforceInput): WorkforceReaction {
  for (const candidate of PRIORITY) {
    const result = candidate(input);
    if (result) return result;
  }
  return steady(input);
}

/* ------------------------------------------------------------ demo states */

export interface WorkforceScenario extends DemoOption {
  patch?: (input: WorkforceInput) => WorkforceInput;
}

/**
 * Move participation to a target share.
 *
 * Employees inside the kept slice are given contributions if they have none,
 * and those outside it have theirs removed — so the resulting coverage really
 * is the requested share rather than "the share, if the seed happened to
 * cooperate".
 */
function coverageAt(input: WorkforceInput, keepShare: number): WorkforceInput {
  const keep = Math.round(input.employees.length * keepShare);
  // A stand-in contribution for employees the seed left at zero. Only ever
  // reached from a labelled demo scenario.
  const DEMO_EMPLOYER = 6000;
  const DEMO_EMPLOYEE = 3000;
  return {
    ...input,
    employees: input.employees.map((e, i) =>
      i < keep
        ? e.employerContribution + e.employeeContribution > 0
          ? e
          : { ...e, employerContribution: DEMO_EMPLOYER, employeeContribution: DEMO_EMPLOYEE }
        : { ...e, employerContribution: 0, employeeContribution: 0 },
    ),
  };
}

export const WORKFORCE_SCENARIOS: WorkforceScenario[] = [
  { key: 'auto', label: '自動判斷' },
  { key: 'steady', label: '運作穩定' },
  { key: 'drift-exceptions', label: '配置待檢視' },
  {
    key: 'full-coverage',
    label: '全員參與',
    // Real coverage is 62.5%, so none of the three states below can hold on
    // live data. Each patches participation to the band it describes rather
    // than falling back and looking broken in a demo.
    usesDemoData: true,
    demoLabel: '展示情境：全體員工皆已提撥',
    patch: (input) => coverageAt(input, 1),
  },
  {
    key: 'strong-coverage',
    label: '高參與率',
    usesDemoData: true,
    demoLabel: '展示情境：參與率提高至約 88%',
    patch: (input) => coverageAt(input, 0.875),
  },
  {
    key: 'self-contribution-strength',
    label: '自提踴躍',
    usesDemoData: true,
    demoLabel: '展示情境：員工自提比重提高',
    patch: (input) => ({
      ...input,
      employees: input.employees.map((e) =>
        e.employerContribution > 0
          ? { ...e, employeeContribution: Math.round(e.employerContribution * 0.9) }
          : e,
      ),
    }),
  },
  {
    key: 'low-coverage',
    label: '參與率偏低',
    usesDemoData: true,
    demoLabel: '展示情境：約半數員工尚未開始提撥',
    patch: (input) => coverageAt(input, 0.5),
  },
  {
    key: 'department-gap',
    label: '單位落後',
    usesDemoData: true,
    demoLabel: '展示情境：單一部門參與率明顯落後',
    patch: (input) => {
      // Zero out one department only, so the company figure stays high while
      // that department's own coverage falls away.
      const target = input.employees.find((e) => e.department)?.department;
      return {
        ...input,
        employees: input.employees.map((e) =>
          e.department === target ? { ...e, employerContribution: 0, employeeContribution: 0 } : e,
        ),
      };
    },
  },
];

const BY_ID: Record<string, Candidate> = {
  steady,
  'full-coverage': fullCoverage,
  'strong-coverage': strongCoverage,
  'self-contribution-strength': selfContributionStrength,
  'drift-exceptions': driftExceptions,
  'low-coverage': lowCoverage,
  'department-gap': departmentGap,
};

export function resolveWorkforcePulse(
  input: WorkforceInput,
  scenarioKey: string,
): WorkforceReaction {
  const scenario = WORKFORCE_SCENARIOS.find((s) => s.key === scenarioKey);
  if (!scenario || scenario.key === 'auto') return evaluateWorkforcePulse(input);

  const patched = scenario.patch ? scenario.patch(input) : input;
  const result = BY_ID[scenario.key]?.(patched);
  if (!result) return evaluateWorkforcePulse(input);

  return scenario.usesDemoData
    ? { ...result, usesDemoData: true, demoLabel: scenario.demoLabel }
    : result;
}
