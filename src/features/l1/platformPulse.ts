/**
 * L1 Overview reactions — what a fund manager needs to hear first.
 *
 * This page's job is "read the platform state in under 30 seconds", so the
 * reaction answers exactly that: is anything wrong, and if not, what changed.
 *
 * Its triggers are its own. None of L3 My Plan's retirement thresholds appear
 * here and none may be borrowed — an employee's funded progress and a
 * platform's allocation drift are different quantities with different
 * meanings, and sharing a number between them would be a coincidence dressed
 * up as a rule. What *is* shared is the contract: one trigger per message,
 * every warning naming its cause, and reassurance that describes what Alpha
 * does rather than promising an outcome.
 *
 * The audience differs too. A fund manager is looking at other people's money
 * in a professional capacity, so the register is calmer than L3's: no
 * celebration language for routine growth, no reassurance where none is
 * needed, and the mascot appears only when there is something genuinely worth
 * marking or genuinely worth checking.
 */

import type { Reaction } from '@/components/platform/reactionModel';
import type { DemoOption } from '@/components/platform/DemoController';
import { formatCurrency, formatPercent, formatRatio } from '@/lib/format';
import type { Employee, Organization } from '@/domain/types';

/** Which figure on L1 Overview a reaction is about. */
export type PulseFocus = 'aum' | 'organizations' | 'employees' | 'alerts';

export type PulseReaction = Reaction<PulseFocus> & {
  /** Developer-facing. Never rendered. */
  reason: string;
};

/**
 * L1's own boundaries. Drift is the platform's standing operational threshold
 * (3%, from the legacy build and used by the exceptions list on this page and
 * on L2); the rest are set here.
 */
export const PULSE_THRESHOLDS = {
  /** Absolute allocation drift, in points, that makes an account an exception. */
  driftPct: 3,
  /** Share of funded accounts breaching drift, 0–100. */
  driftShare: {
    /** Worth mentioning under everything else. */
    notice: 5,
    /** Takes priority over any positive message. */
    warning: 15,
  },
  /** Weighted month-over-month AUM change, 0–100. */
  aumChangePct: {
    /** A fall this size is a warning; anything negative is at least a notice. */
    declineWarning: 2,
    /** Growth worth remarking on at all. */
    growth: 1,
    /** Growth worth marking. */
    strongGrowth: 3,
  },
  /** Days since the data stamp. Generous, so a fixed demo fixture does not
   *  quietly take over the page as time passes. */
  staleDays: {
    notice: 14,
    warning: 60,
  },
} as const;

export interface PulseInput {
  organizations: Organization[];
  employees: Employee[];
  /** AUM-weighted month-over-month change across every organization, 0–100. */
  weightedChangePct: number;
  totalAum: number;
  asOf: string | null;
  now: Date;
}

/* ----------------------------------------------------------------- pieces */

function fundedEmployees(employees: Employee[]): Employee[] {
  return employees.filter((e) => e.marketValue > 0);
}

function driftBreaches(employees: Employee[]): Employee[] {
  return fundedEmployees(employees).filter(
    (e) => Math.abs(e.driftPct) >= PULSE_THRESHOLDS.driftPct,
  );
}

function staleDays(asOf: string | null, now: Date): number | null {
  if (!asOf) return null;
  const stamped = new Date(asOf.replace(' ', 'T'));
  if (Number.isNaN(stamped.getTime())) return null;
  return Math.floor((now.getTime() - stamped.getTime()) / 86_400_000);
}

/* ------------------------------------------------------------- candidates */

function driftPressure(input: PulseInput): PulseReaction | null {
  const funded = fundedEmployees(input.employees);
  const breaching = driftBreaches(input.employees);
  if (breaching.length === 0 || funded.length === 0) return null;

  const share = (breaching.length / funded.length) * 100;
  const severe = share >= PULSE_THRESHOLDS.driftShare.warning;
  if (share < PULSE_THRESHOLDS.driftShare.notice) return null;

  const worst = breaching.reduce((a, b) => (Math.abs(b.driftPct) > Math.abs(a.driftPct) ? b : a));

  return {
    id: 'drift-pressure',
    severity: severe ? 'warning' : 'notice',
    tone: 'attention',
    reason: `${breaching.length}/${funded.length} funded accounts breach ${PULSE_THRESHOLDS.driftPct}% drift`,
    headline: `有 ${breaching.length} 個帳戶配置偏離超過 ${PULSE_THRESHOLDS.driftPct}%`,
    body: `占已投資帳戶的 ${formatRatio(share)}，最大偏離 ${formatPercent(worst.driftPct)}。`,
    reassurance: 'Alpha 會持續依最新市值重新計算偏離幅度，並在再平衡試算中列出建議調整。',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'alert',
    focus: 'alerts',
    usesDemoData: false,
  };
}

function aumDecline(input: PulseInput): PulseReaction | null {
  if (input.weightedChangePct >= 0) return null;
  const fall = Math.abs(input.weightedChangePct);
  const severe = fall >= PULSE_THRESHOLDS.aumChangePct.declineWarning;

  return {
    id: 'aum-decline',
    severity: severe ? 'warning' : 'notice',
    tone: 'attention',
    reason: `weighted monthly AUM change is ${input.weightedChangePct.toFixed(2)}%`,
    headline: '本月平台資產下滑',
    body: `全平台加權月變動 ${formatPercent(input.weightedChangePct)}，目前總 AUM ${formatCurrency(
      input.totalAum,
    )}。`,
    reassurance: '市場短期波動屬常態。Alpha 會持續更新各機構的績效與偏離狀況，供你檢視是否需要調整。',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'rain',
    focus: 'aum',
    usesDemoData: false,
  };
}

function staleData(input: PulseInput): PulseReaction | null {
  const days = staleDays(input.asOf, input.now);
  if (days === null || days < PULSE_THRESHOLDS.staleDays.notice) return null;
  const severe = days >= PULSE_THRESHOLDS.staleDays.warning;

  return {
    id: 'stale-data',
    severity: severe ? 'warning' : 'notice',
    tone: 'attention',
    reason: `platform data is ${days} days old`,
    headline: '資料可能還沒更新',
    body: `最新結算資料距今已 ${days} 天，本頁數字可能未反映最新狀況。`,
    reassurance: 'Alpha 會在收到新的結算檔後重新計算平台指標。',
    pose: 'peeking',
    entrance: 'mood-peek',
    idles: false,
    decor: 'alert',
    focus: 'aum',
    usesDemoData: false,
  };
}

function aumGrowth(input: PulseInput): PulseReaction | null {
  const { growth, strongGrowth } = PULSE_THRESHOLDS.aumChangePct;
  if (input.weightedChangePct < growth) return null;
  const strong = input.weightedChangePct >= strongGrowth;

  return {
    id: 'aum-growth',
    severity: 'positive',
    tone: 'bright',
    reason: `weighted monthly AUM change is +${input.weightedChangePct.toFixed(2)}%`,
    headline: strong ? '本月平台資產成長明顯' : '本月平台資產穩定成長',
    body: `全平台加權月變動 ${formatPercent(input.weightedChangePct)}，目前總 AUM ${formatCurrency(
      input.totalAum,
    )}。`,
    pose: 'celebrating',
    entrance: strong ? 'mood-cheer' : 'mood-dash',
    idles: true,
    decor: strong ? 'confetti' : 'speed',
    focus: 'aum',
    usesDemoData: false,
  };
}

function allClear(input: PulseInput): PulseReaction | null {
  const funded = fundedEmployees(input.employees);
  if (funded.length === 0) return null;
  if (driftBreaches(input.employees).length > 0) return null;

  return {
    id: 'all-clear',
    severity: 'positive',
    tone: 'bright',
    reason: 'no funded account breaches the drift threshold',
    headline: '目前沒有待處理的配置警示',
    body: `${funded.length} 個已投資帳戶的配置偏離都在 ${PULSE_THRESHOLDS.driftPct}% 以內。`,
    pose: 'presenting',
    entrance: 'mood-present',
    idles: true,
    decor: 'chevrons',
    focus: 'alerts',
    usesDemoData: false,
  };
}

function steady(input: PulseInput): PulseReaction {
  const active = input.organizations.filter((o) => o.status === 'signed').length;
  return {
    id: 'steady',
    severity: 'neutral',
    tone: 'calm',
    reason: 'no warning and no notable movement',
    headline: '平台運作正常',
    body: `${active} 個有效機構、${fundedEmployees(input.employees).length} 個已投資帳戶，總 AUM ${formatCurrency(
      input.totalAum,
    )}。`,
    pose: 'neutral',
    entrance: 'mood-settle',
    idles: true,
    decor: 'dots',
    focus: 'aum',
    usesDemoData: false,
  };
}

/* --------------------------------------------------------------- priority */

type Candidate = (input: PulseInput) => PulseReaction | null;

const ALL: Candidate[] = [driftPressure, aumDecline, staleData, aumGrowth, allClear, steady];

/**
 * Warnings first, by concreteness: an account-level exception a manager can
 * act on outranks a market movement they cannot, which outranks a data
 * staleness note. Then the positive readings. Notices sit below the positives
 * so a fortnight-old timestamp cannot displace real news, but above `steady`
 * so they are still seen.
 */
const PRIORITY: Candidate[] = [
  (i) => firstWith(ALL, i, (r) => r.severity === 'warning'),
  aumGrowth,
  allClear,
  (i) => firstWith(ALL, i, (r) => r.severity === 'notice'),
  steady,
];

function firstWith(
  candidates: Candidate[],
  input: PulseInput,
  accept: (r: PulseReaction) => boolean,
): PulseReaction | null {
  for (const candidate of candidates) {
    const result = candidate(input);
    if (result && accept(result)) return result;
  }
  return null;
}

export function evaluatePlatformPulse(input: PulseInput): PulseReaction {
  for (const candidate of PRIORITY) {
    const result = candidate(input);
    if (result) return result;
  }
  return steady(input);
}

/* ------------------------------------------------------------ demo states */

/**
 * Demo scenarios patch the *evaluator input* only — never the figures the page
 * renders — and every synthetic one is labelled on screen. Scenarios that hold
 * for the real data carry no badge, because they are not demos.
 */
export interface PulseScenario extends DemoOption {
  patch?: (input: PulseInput) => PulseInput;
}

export const PULSE_SCENARIOS: PulseScenario[] = [
  { key: 'auto', label: '自動判斷' },
  { key: 'steady', label: '運作正常' },
  { key: 'aum-growth', label: '資產成長' },
  {
    key: 'all-clear',
    label: '無警示',
    // The seeded platform really does have two accounts over the drift
    // threshold, so this state cannot hold on live data. Without a patch the
    // button would silently fall back to the warning, which in a demo reads
    // as the control being broken.
    usesDemoData: true,
    demoLabel: '展示情境：所有帳戶配置皆在門檻內',
    patch: (input) => ({
      ...input,
      employees: input.employees.map((e) => ({ ...e, driftPct: 0 })),
    }),
  },
  {
    key: 'drift-pressure',
    label: '偏離警示',
    usesDemoData: true,
    demoLabel: '展示情境：多數帳戶配置偏離超過門檻',
    patch: (input) => ({
      ...input,
      employees: input.employees.map((e, i) =>
        e.marketValue > 0 && i % 2 === 0 ? { ...e, driftPct: 4.6 } : e,
      ),
    }),
  },
  {
    key: 'aum-decline',
    label: '資產下滑',
    usesDemoData: true,
    demoLabel: '展示情境：本月平台資產下滑',
    patch: (input) => ({ ...input, weightedChangePct: -2.4 }),
  },
  {
    key: 'stale-data',
    label: '資料過舊',
    usesDemoData: true,
    demoLabel: '展示情境：結算資料超過 90 天未更新',
    patch: (input) => ({
      ...input,
      asOf: new Date(input.now.getTime() - 90 * 86_400_000).toISOString().slice(0, 19),
    }),
  },
];

const BY_ID: Record<string, Candidate> = {
  steady,
  'aum-growth': aumGrowth,
  'all-clear': allClear,
  'drift-pressure': driftPressure,
  'aum-decline': aumDecline,
  'stale-data': staleData,
};

/**
 * Resolve the reaction for the active demo selection. A pinned state is still
 * produced by its own trigger function, from whatever numbers the scenario
 * supplied — so demo copy and automatic copy come from the same code path.
 */
export function resolvePlatformPulse(input: PulseInput, scenarioKey: string): PulseReaction {
  const scenario = PULSE_SCENARIOS.find((s) => s.key === scenarioKey);
  if (!scenario || scenario.key === 'auto') return evaluatePlatformPulse(input);

  const patched = scenario.patch ? scenario.patch(input) : input;
  const result = BY_ID[scenario.key]?.(patched);
  if (!result) return evaluatePlatformPulse(input);

  return scenario.usesDemoData
    ? { ...result, usesDemoData: true, demoLabel: scenario.demoLabel }
    : result;
}
