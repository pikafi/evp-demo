/**
 * Demo scenarios for the plan mood engine.
 *
 * The presentation needs every mood reachable on demand, but the seeded
 * account only satisfies some of them — it is 33.9% funded, ahead of schedule,
 * and has no missed contribution, no decline and no shortfall. Rather than
 * hand-writing fake messages for the rest, each scenario here supplies a
 * *labelled patch to the engine's input* and lets the real trigger functions
 * produce the copy. Every sentence the page shows therefore comes from the
 * same code path automatic mode uses, computed from whatever numbers the
 * scenario set.
 *
 * Two rules:
 *
 *  - `usesDemoData: false` scenarios hold for the actual account. Those are
 *    live facts and are shown without a badge.
 *  - `usesDemoData: true` scenarios change a figure the account does not
 *    support. The page must label these on screen. They never touch the
 *    figures the page displays — only the numbers the mood is judged from —
 *    so a demo message can disagree with the hero card, which is exactly why
 *    the badge is not optional.
 */

import type { AttentionCause, MoodId, MoodInput } from '@/domain/engines/planMood';
import type { MonthlyBalancePoint } from '@/domain/types';

export interface MoodScenario {
  /** Stable key, also the demo control's React key. */
  key: string;
  /** Button label, Traditional Chinese. */
  label: string;
  /** Null selects automatic evaluation. */
  mood: MoodId | null;
  cause?: AttentionCause;
  /** True when the scenario alters figures the account does not support. */
  usesDemoData: boolean;
  /** Shown on screen whenever `usesDemoData`. States what was changed. */
  demoLabel?: string;
  /** Applied to the engine input only. Never to anything the page renders. */
  patch?: (input: MoodInput) => MoodInput;
}

/** Replace the newest history row, keeping the rest of the series intact. */
function withLatest(
  history: MonthlyBalancePoint[],
  change: Partial<MonthlyBalancePoint>,
): MonthlyBalancePoint[] {
  if (history.length === 0) return history;
  const next = history.slice();
  next[next.length - 1] = { ...next[next.length - 1], ...change };
  return next;
}

/** The month-on-month increase the trailing three months averaged. */
function baselineDelta(history: MonthlyBalancePoint[]): number {
  if (history.length < 5) return 0;
  const d: number[] = [];
  for (let i = history.length - 4; i < history.length; i++) {
    d.push(history[i].totalAssets - history[i - 1].totalAssets);
  }
  const prior = d.slice(0, 3);
  return prior.reduce((sum, x) => sum + x, 0) / prior.length;
}

function previousTotal(history: MonthlyBalancePoint[]): number {
  return history.length >= 2 ? history[history.length - 2].totalAssets : 0;
}

export const MOOD_SCENARIOS: MoodScenario[] = [
  {
    key: 'auto',
    label: '自動判斷',
    mood: null,
    usesDemoData: false,
  },
  {
    key: 'steady',
    label: '穩定累積',
    mood: 'steady',
    usesDemoData: false,
  },
  {
    key: 'employer-milestone',
    label: '公司提撥',
    mood: 'employer-milestone',
    usesDemoData: false,
  },
  {
    key: 'ahead-of-schedule',
    label: '超前進度',
    mood: 'ahead-of-schedule',
    usesDemoData: false,
  },
  {
    key: 'recommendation-impact',
    label: '調整有感',
    mood: 'recommendation-impact',
    usesDemoData: false,
  },
  {
    key: 'faster-than-usual',
    label: '加速中',
    mood: 'faster-than-usual',
    usesDemoData: true,
    // Real pace is +1.6% — true, and below the 5% floor, so the state cannot
    // fire on live data. The scenario lifts the newest month to 18% above the
    // trailing mean and lets the engine measure it.
    demoLabel: '展示情境：本月累積速度高於近三個月平均',
    patch: (input) => {
      const base = baselineDelta(input.history);
      const prev = previousTotal(input.history);
      if (base <= 0) return input;
      const boosted = Math.round(base * 1.18);
      return {
        ...input,
        history: withLatest(input.history, {
          totalAssets: prev + boosted,
          investmentReturn:
            boosted - input.monthlyEmployerContribution - input.monthlyEmployeeContribution,
        }),
      };
    },
  },
  {
    key: 'near-target',
    label: '接近目標',
    mood: 'near-target',
    usesDemoData: true,
    demoLabel: '展示情境：資產已累積至退休目標的 78%',
    patch: (input) => {
      const assets = Math.round(input.retirementTargetAssets * 0.78);
      return { ...input, totalAssets: assets, fundedProgressPct: 78 };
    },
  },
  {
    key: 'target-reached',
    label: '達成目標',
    mood: 'target-reached',
    usesDemoData: true,
    demoLabel: '展示情境：資產已達到退休目標',
    patch: (input) => {
      const assets = Math.round(input.retirementTargetAssets * 1.02);
      return { ...input, totalAssets: assets, fundedProgressPct: 102 };
    },
  },
  {
    key: 'attention-shortfall',
    label: '推估不足',
    mood: 'needs-attention',
    cause: 'projected-shortfall',
    usesDemoData: true,
    demoLabel: '展示情境：65 歲推估資產低於目標',
    patch: (input) => ({
      ...input,
      projectedAssetsAtRetirement: input.retirementTargetAssets - 420000,
      projectedTargetAge: Infinity,
    }),
  },
  {
    key: 'attention-missed',
    label: '少了一筆',
    mood: 'needs-attention',
    cause: 'missed-contribution',
    usesDemoData: true,
    demoLabel: '展示情境：本月未收到自提',
    patch: (input) => ({
      ...input,
      history: withLatest(input.history, { employeeContribution: 0 }),
    }),
  },
  {
    key: 'attention-decline',
    label: '市場回落',
    mood: 'needs-attention',
    cause: 'asset-decline',
    usesDemoData: true,
    demoLabel: '展示情境：本月資產下跌',
    patch: (input) => {
      const prev = previousTotal(input.history);
      const contributions =
        input.monthlyEmployerContribution + input.monthlyEmployeeContribution;
      return {
        ...input,
        history: withLatest(input.history, {
          totalAssets: prev - 18000,
          investmentReturn: -18000 - contributions,
        }),
      };
    },
  },
  {
    key: 'attention-slower',
    label: '速度變慢',
    mood: 'needs-attention',
    cause: 'pace-slower',
    usesDemoData: true,
    demoLabel: '展示情境：本月累積速度低於近三個月平均',
    patch: (input) => {
      const base = baselineDelta(input.history);
      const prev = previousTotal(input.history);
      if (base <= 0) return input;
      const slowed = Math.round(base * 0.88);
      return {
        ...input,
        history: withLatest(input.history, {
          totalAssets: prev + slowed,
          investmentReturn:
            slowed - input.monthlyEmployerContribution - input.monthlyEmployeeContribution,
        }),
      };
    },
  },
  {
    key: 'attention-stale',
    label: '資料過舊',
    mood: 'needs-attention',
    cause: 'stale-data',
    usesDemoData: true,
    demoLabel: '展示情境：帳戶資料超過 90 天未更新',
    patch: (input) => ({
      ...input,
      asOf: new Date(input.now.getTime() - 90 * 86_400_000).toISOString().slice(0, 19),
    }),
  },
];

export const AUTO_SCENARIO = MOOD_SCENARIOS[0];
