/**
 * Plan mood engine — what Alpha reacts to, and why.
 *
 * The L3 My Plan page shows one reaction at a time: a headline, a supporting
 * sentence, a highlighted figure, a mascot pose and a decoration. This module
 * decides *which* reaction, from the numbers alone.
 *
 * Three rules shape everything below.
 *
 *  1. One trigger, one message. Positive progress is not one idea. Having
 *     accumulated a lot, being on course to finish early, moving faster than
 *     usual, receiving a large employer contribution, and gaining from a
 *     recommendation are five different facts and get five different moods.
 *     `快到了` is only ever said about funded progress — never about a
 *     projection that finishes early.
 *
 *  2. Every warning names its cause. `needs-attention` never fires on its own;
 *     it carries an `AttentionCause`, and headline, body, highlighted figure
 *     and pose all come from that cause. Markets *can* fall is not a cause.
 *
 *  3. Reassurance describes what Alpha does, not what Alpha promises. It may
 *     say Alpha keeps updating, re-estimates from the latest data, and helps
 *     the employee review the next step. It may not say the target will be
 *     reached, that losses can be prevented, or that there is nothing to worry
 *     about.
 *
 * Every threshold lives in `MOOD_THRESHOLDS`, so the numbers can be reviewed
 * and tuned in one place instead of being read out of the page's JSX.
 *
 * The engine returns tokens (`pose: 'thinking'`, `decor: 'rain'`), not assets
 * or class names. Mapping those onto images and colours is the page's job.
 */

import type { Reaction, ReactionSeverity } from '@/components/platform/reactionModel';
import type { MonthlyBalancePoint } from '@/domain/types';
import { formatCurrency, formatRatio } from '@/lib/format';

/* ---------------------------------------------------------------- config */

/**
 * Every numeric boundary the engine uses. Percentages are 0–100, money is
 * whole NTD, ages and years are decimal years, staleness is in days.
 */
export const MOOD_THRESHOLDS = {
  /** Employer share of *current* assets. */
  employerSharePct: {
    /** Employer contribution is making a meaningful difference. */
    meaningful: 40,
    /** Employer contribution is more than half the balance. */
    half: 50,
    /** Employer contribution is the major part of the balance. */
    major: 70,
  },

  /** Funded progress: current assets ÷ retirement target. */
  fundedProgressPct: {
    /** Below this, the page never says anything about being close. */
    approaching: 70,
    almost: 90,
    reached: 100,
  },

  /** Projected target age vs the target retirement age, in years earlier. */
  yearsEarly: {
    slight: 0.5,
    clear: 2,
    significant: 5,
  },

  /**
   * Latest monthly asset increase vs the mean of the three months before it.
   * Positive numbers are "faster than usual", negative are "slower".
   */
  pacePct: {
    fasterSlight: 5,
    fasterClear: 15,
    fasterSignificant: 30,
    /** Below-average by this much is worth mentioning, but does not outrank good news. */
    slowerNotice: 5,
    /** Below-average by this much takes priority over positive states. */
    slowerWarning: 10,
  },

  /** Improvement in projected assets at retirement from the recommendation. */
  recommendationGainPct: {
    modest: 5,
    meaningful: 5,
    strong: 15,
  },

  /** A fall in total assets over the latest month, as a share of the balance. */
  declinePct: {
    /** Any fall is worth saying; this much is a warning-level fall. */
    warning: 1,
  },

  /**
   * Data freshness. Deliberately generous: a demo dataset carries a fixed
   * as-of date, and a stale-data warning must not quietly take over the page
   * just because time has passed since the fixture was written.
   */
  staleDays: {
    notice: 14,
    warning: 60,
  },

  /** A missed self-contribution smaller than this is treated as rounding. */
  missedContributionMin: 100,

  /** History rows needed before any pace comparison is attempted. */
  minHistoryForPace: 5,
} as const;

/* ----------------------------------------------------------------- types */

export type MoodId =
  | 'steady'
  | 'employer-milestone'
  | 'recommendation-impact'
  | 'ahead-of-schedule'
  | 'faster-than-usual'
  | 'near-target'
  | 'target-reached'
  | 'needs-attention';

/** A warning is never generic — it is always one of these. */
export type AttentionCause =
  | 'projected-shortfall'
  | 'missed-contribution'
  | 'asset-decline'
  | 'pace-slower'
  | 'stale-data';

/** @deprecated Use `ReactionSeverity`. Kept as an alias so callers read naturally. */
export type Severity = ReactionSeverity;

/** Which real figure on the L3 My Plan page this state is about. */
export type MoodFocus = 'assets' | 'employer' | 'progress' | 'gain' | 'change';

/**
 * One evaluated mood.
 *
 * This is the platform `Reaction` contract plus the things only a *decision*
 * needs: which cause fired, which threshold band it landed in, an English
 * reason for developers, and the figures the call was made from. The rendering
 * half is entirely the shared contract, so My Plan's reactions display through
 * the same components as any other page's.
 */
export interface MoodResult extends Reaction<MoodFocus> {
  id: MoodId;
  /** Present only on `needs-attention`. */
  cause?: AttentionCause;
  /** Which band of the trigger fired, for tuning and for the demo readout. */
  tier?: string;
  /** Developer-facing, English. Never rendered as user copy. */
  reason: string;
  /** The figures the decision was made from, for the demo readout and for tests. */
  metrics: Record<string, number>;
}

/** Everything the engine is allowed to look at. All engine- or account-derived. */
export interface MoodInput {
  totalAssets: number;
  retirementTargetAssets: number;
  /** Funded progress, 0–100. */
  fundedProgressPct: number;

  currentAge: number;
  targetRetirementAge: number;
  /** Age the target is first reached at current contributions. May be Infinity. */
  projectedTargetAge: number;
  /** Projected balance at `targetRetirementAge`. */
  projectedAssetsAtRetirement: number;

  employerContributionBalance: number;
  monthlyEmployerContribution: number;
  monthlyEmployeeContribution: number;

  /** The recommendation card's suggested self-contribution and its modelled effect. */
  suggestedSelfContribution: number;
  recommendationGainAmount: number;
  /**
   * The projection the gain was measured *from*, so the percentage divides two
   * outputs of the same model. `projectedAssetsAtRetirement` comes from the
   * closed-form FV and `recommendationGainAmount` from the month-by-month
   * loop; the two disagree by about 2% on this profile, and dividing one by
   * the other would quote a percentage no single projection supports.
   */
  recommendationBaselineAssets: number;

  /** Oldest → newest. Pace and month-change facts come from here. */
  history: MonthlyBalancePoint[];

  /** Data-freshness stamp, and the clock to measure it against. */
  asOf: string | null;
  now: Date;
}

/* -------------------------------------------------------------- measures */

interface PaceReading {
  /** Latest month's increase in total assets. */
  latestDelta: number;
  /** Mean increase over the three months before the latest. */
  baselineDelta: number;
  /** Latest vs baseline, signed, 0–100. Positive = faster than usual. */
  changePct: number;
}

/**
 * Latest monthly increase against the trailing three-month mean.
 *
 * Returns null when there is not enough history, or when the baseline is not
 * positive — a percentage against a zero or negative baseline is not a
 * meaningful "faster than usual", and inventing one would be worse than
 * staying silent.
 */
export function readPace(history: MonthlyBalancePoint[]): PaceReading | null {
  if (history.length < MOOD_THRESHOLDS.minHistoryForPace) return null;

  const deltas: number[] = [];
  for (let i = 1; i < history.length; i++) {
    deltas.push(history[i].totalAssets - history[i - 1].totalAssets);
  }
  const latestDelta = deltas[deltas.length - 1];
  const prior = deltas.slice(-4, -1);
  if (prior.length < 3) return null;

  const baselineDelta = prior.reduce((sum, d) => sum + d, 0) / prior.length;
  if (baselineDelta <= 0) return null;

  return {
    latestDelta,
    baselineDelta,
    changePct: ((latestDelta - baselineDelta) / baselineDelta) * 100,
  };
}

/** Whole days between the data stamp and now. Null when there is no stamp. */
export function readStaleness(asOf: string | null, now: Date): number | null {
  if (!asOf) return null;
  const stamped = new Date(asOf.replace(' ', 'T'));
  if (Number.isNaN(stamped.getTime())) return null;
  return Math.floor((now.getTime() - stamped.getTime()) / 86_400_000);
}

function sharePct(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

function ntd(value: number): string {
  return formatCurrency(Math.abs(value));
}

/* ------------------------------------------------------------- reassurance */

/**
 * The only reassurance sentences the page may show.
 *
 * Each says what Alpha keeps doing. None says the target will be reached, that
 * losses can be avoided, or that the employee need not worry — a system that
 * promises an outcome it cannot control is worse than one that says nothing.
 */
const REASSURANCE: Record<AttentionCause, string> = {
  'projected-shortfall':
    'Alpha 會依你的投入、時間與市場變化持續更新推估，並協助你檢視可以調整的下一步。',
  'missed-contribution': '補上後，系統會依最新資料重新計算預估進度與達標時間。',
  'asset-decline':
    '市場短期起伏不代表長期計畫失效。Alpha 會持續更新推估，並協助你檢視是否需要調整。',
  'pace-slower': '短期變動很常見。Alpha 會持續觀察你的進度，並在需要調整時提供建議。',
  'stale-data': 'Alpha 會在收到最新資料後，重新計算進度與達標時間。',
};

/* ---------------------------------------------------------- the candidates */

/**
 * Each mood is built by its own function, from its own numbers, so no message
 * can quote a figure its trigger did not test. A function returns null when
 * its condition is not met.
 */

function attentionShortfall(input: MoodInput): MoodResult | null {
  const gap = input.retirementTargetAssets - input.projectedAssetsAtRetirement;
  if (gap <= 0) return null;

  return {
    id: 'needs-attention',
    cause: 'projected-shortfall',
    severity: 'warning',
    tier: 'shortfall',
    reason: `projected assets at ${input.targetRetirementAge} are ${Math.round(gap)} below target`,
    headline: '需要留意一下',
    body: `依目前投入，${input.targetRetirementAge} 歲時預估仍會低於目標 ${ntd(gap)}。`,
    reassurance: REASSURANCE['projected-shortfall'],
    focus: 'progress',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'alert',
    tone: 'attention',
    metrics: {
      projectedAssetsAtRetirement: input.projectedAssetsAtRetirement,
      retirementTargetAssets: input.retirementTargetAssets,
      shortfall: gap,
    },
    usesDemoData: false,
  };
}

function attentionMissedContribution(input: MoodInput): MoodResult | null {
  const latest = input.history[input.history.length - 1];
  if (!latest) return null;
  const expected = input.monthlyEmployeeContribution;
  const missing = expected - latest.employeeContribution;
  if (missing < MOOD_THRESHOLDS.missedContributionMin) return null;

  return {
    id: 'needs-attention',
    cause: 'missed-contribution',
    severity: 'warning',
    tier: 'missed',
    reason: `latest month self-contribution ${latest.employeeContribution} vs expected ${expected}`,
    headline: '這個月少了一筆投入',
    body: `本月尚未收到預計的自提金額 ${ntd(missing)}。`,
    reassurance: REASSURANCE['missed-contribution'],
    focus: 'change',
    pose: 'peeking',
    entrance: 'mood-peek',
    idles: false,
    decor: 'alert',
    tone: 'attention',
    metrics: {
      expectedEmployeeContribution: expected,
      actualEmployeeContribution: latest.employeeContribution,
      missing,
    },
    usesDemoData: false,
  };
}

function attentionAssetDecline(input: MoodInput): MoodResult | null {
  const n = input.history.length;
  if (n < 2) return null;
  const latest = input.history[n - 1];
  const previous = input.history[n - 2];
  const change = latest.totalAssets - previous.totalAssets;
  if (change >= 0) return null;

  const declinePct = sharePct(Math.abs(change), previous.totalAssets);
  const severe = declinePct >= MOOD_THRESHOLDS.declinePct.warning;

  return {
    id: 'needs-attention',
    cause: 'asset-decline',
    severity: severe ? 'warning' : 'notice',
    tier: severe ? 'decline-warning' : 'decline-notice',
    reason: `total assets fell ${Math.round(Math.abs(change))} (${declinePct.toFixed(2)}%) in the latest month`,
    headline: '這個月退了一小步 :(',
    body:
      latest.investmentReturn < 0
        ? `本月資產減少 ${ntd(change)}，主要受到市場波動影響（投資損益 −${ntd(latest.investmentReturn)}）。`
        : `本月資產減少 ${ntd(change)}。`,
    reassurance: REASSURANCE['asset-decline'],
    focus: 'change',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'rain',
    tone: 'attention',
    metrics: {
      monthChange: change,
      declinePct,
      investmentReturn: latest.investmentReturn,
    },
    usesDemoData: false,
  };
}

function attentionPaceSlower(input: MoodInput): MoodResult | null {
  const pace = readPace(input.history);
  if (!pace) return null;
  const behind = -pace.changePct;
  if (behind < MOOD_THRESHOLDS.pacePct.slowerNotice) return null;

  const severe = behind >= MOOD_THRESHOLDS.pacePct.slowerWarning;

  return {
    id: 'needs-attention',
    cause: 'pace-slower',
    severity: severe ? 'warning' : 'notice',
    tier: severe ? 'slower-warning' : 'slower-notice',
    reason: `latest month increase is ${behind.toFixed(1)}% below the trailing 3-month mean`,
    headline: '這個月慢了一點',
    body: `本月累積 ${ntd(pace.latestDelta)}，比近三個月平均低 ${formatRatio(behind)}。`,
    reassurance: REASSURANCE['pace-slower'],
    focus: 'change',
    pose: 'thinking',
    entrance: 'mood-dip',
    idles: false,
    decor: 'rain',
    tone: 'attention',
    metrics: {
      latestDelta: pace.latestDelta,
      baselineDelta: pace.baselineDelta,
      behindPct: behind,
    },
    usesDemoData: false,
  };
}

function attentionStaleData(input: MoodInput): MoodResult | null {
  const days = readStaleness(input.asOf, input.now);
  if (days === null || days < MOOD_THRESHOLDS.staleDays.notice) return null;

  const severe = days >= MOOD_THRESHOLDS.staleDays.warning;

  return {
    id: 'needs-attention',
    cause: 'stale-data',
    severity: severe ? 'warning' : 'notice',
    tier: severe ? 'stale-warning' : 'stale-notice',
    reason: `account data is ${days} days old`,
    headline: '資料可能還沒更新',
    body: `最新資料時間距今已 ${days} 天，本頁推估可能未反映最新狀況。`,
    reassurance: REASSURANCE['stale-data'],
    focus: 'assets',
    pose: 'peeking',
    entrance: 'mood-peek',
    idles: false,
    decor: 'alert',
    tone: 'attention',
    metrics: { staleDays: days },
    usesDemoData: false,
  };
}

function targetReached(input: MoodInput): MoodResult | null {
  if (input.fundedProgressPct < MOOD_THRESHOLDS.fundedProgressPct.reached) return null;

  return {
    id: 'target-reached',
    severity: 'positive',
    tier: 'reached',
    reason: `funded progress ${input.fundedProgressPct.toFixed(1)}% ≥ 100%`,
    headline: 'YAY！你達成目標了',
    body: `目前資產 ${ntd(input.totalAssets)} 已達到退休目標 ${ntd(input.retirementTargetAssets)}。`,
    focus: 'progress',
    pose: 'celebrating',
    entrance: 'mood-cheer',
    idles: true,
    decor: 'confetti',
    tone: 'bright',
    metrics: {
      fundedProgressPct: input.fundedProgressPct,
      totalAssets: input.totalAssets,
      retirementTargetAssets: input.retirementTargetAssets,
    },
    usesDemoData: false,
  };
}

/**
 * Funded progress only. This is the sole owner of 快到了 — a projection that
 * finishes early is a different fact and gets `ahead-of-schedule` instead.
 */
function nearTarget(input: MoodInput): MoodResult | null {
  const p = input.fundedProgressPct;
  const { approaching, almost, reached } = MOOD_THRESHOLDS.fundedProgressPct;
  if (p < approaching || p >= reached) return null;

  const close = p >= almost;

  return {
    id: 'near-target',
    severity: 'positive',
    tier: close ? 'almost' : 'approaching',
    reason: `funded progress ${p.toFixed(1)}% in the ${close ? 'almost' : 'approaching'} band`,
    headline: close ? '就差一點！' : '離目標越來越近了',
    body: `目前已完成退休目標的 ${formatRatio(p)}（${ntd(input.totalAssets)} / ${ntd(
      input.retirementTargetAssets,
    )}）。`,
    focus: 'progress',
    pose: close ? 'celebrating' : 'guiding-left',
    entrance: close ? 'mood-cheer' : 'mood-lean',
    idles: close,
    decor: close ? 'confetti' : 'chevrons',
    tone: 'bright',
    metrics: {
      fundedProgressPct: p,
      totalAssets: input.totalAssets,
      retirementTargetAssets: input.retirementTargetAssets,
    },
    usesDemoData: false,
  };
}

function fasterThanUsual(input: MoodInput): MoodResult | null {
  const pace = readPace(input.history);
  if (!pace) return null;
  const { fasterSlight, fasterClear, fasterSignificant } = MOOD_THRESHOLDS.pacePct;
  if (pace.changePct < fasterSlight) return null;

  const tier =
    pace.changePct >= fasterSignificant
      ? 'significant'
      : pace.changePct >= fasterClear
        ? 'clear'
        : 'slight';

  return {
    id: 'faster-than-usual',
    severity: 'positive',
    tier,
    reason: `latest month increase is ${pace.changePct.toFixed(1)}% above the trailing 3-month mean`,
    headline:
      tier === 'significant'
        ? '這個月走得快多了！'
        : tier === 'clear'
          ? '這個月走得更快了！'
          : '這個月稍微快了一些',
    body: `本月累積 ${ntd(pace.latestDelta)}，比近三個月平均快 ${formatRatio(pace.changePct)}。`,
    focus: 'change',
    pose: 'celebrating',
    entrance: 'mood-dash',
    idles: true,
    decor: 'speed',
    tone: 'bright',
    metrics: {
      latestDelta: pace.latestDelta,
      baselineDelta: pace.baselineDelta,
      fasterPct: pace.changePct,
    },
    usesDemoData: false,
  };
}

function aheadOfSchedule(input: MoodInput): MoodResult | null {
  if (!Number.isFinite(input.projectedTargetAge)) return null;
  const yearsEarly = input.targetRetirementAge - input.projectedTargetAge;
  const { slight, clear, significant } = MOOD_THRESHOLDS.yearsEarly;
  if (yearsEarly < slight) return null;

  const tier =
    yearsEarly >= significant ? 'significant' : yearsEarly >= clear ? 'clear' : 'slight';

  return {
    id: 'ahead-of-schedule',
    // Only a clearly early finish competes with the milestone states.
    severity: 'positive',
    tier,
    reason: `projected target age ${input.projectedTargetAge.toFixed(1)} is ${yearsEarly.toFixed(1)} years before ${input.targetRetirementAge}`,
    headline:
      tier === 'significant'
        ? '進度比預期更快！'
        : tier === 'clear'
          ? '你走在計畫前面'
          : '目前略為超前',
    body: `依目前投入，預估可在 ${input.projectedTargetAge.toFixed(1)} 歲達成目標，比 ${
      input.targetRetirementAge
    } 歲提前 ${yearsEarly.toFixed(1)} 年。`,
    focus: 'progress',
    pose: 'guiding-left',
    entrance: 'mood-lean',
    idles: false,
    decor: 'chevrons',
    tone: 'bright',
    metrics: {
      projectedTargetAge: input.projectedTargetAge,
      targetRetirementAge: input.targetRetirementAge,
      yearsEarly,
    },
    usesDemoData: false,
  };
}

function recommendationImpact(input: MoodInput): MoodResult | null {
  const extra = input.suggestedSelfContribution - input.monthlyEmployeeContribution;
  if (extra <= 0 || input.recommendationGainAmount <= 0) return null;
  if (input.recommendationBaselineAssets <= 0) return null;

  const gainPct = sharePct(input.recommendationGainAmount, input.recommendationBaselineAssets);
  const { modest, strong } = MOOD_THRESHOLDS.recommendationGainPct;
  const tier = gainPct >= strong ? 'strong' : gainPct >= modest ? 'meaningful' : 'modest';

  return {
    id: 'recommendation-impact',
    severity: 'positive',
    tier,
    reason: `+${extra}/mo raises projected assets by ${Math.round(input.recommendationGainAmount)} (${gainPct.toFixed(1)}%)`,
    headline:
      tier === 'strong' ? '這一步很有感' : tier === 'meaningful' ? '這一步會有差別' : '小小調整也有幫助',
    body: `每月自提多投入 ${ntd(extra)}，${input.targetRetirementAge} 歲時預估可多累積 ${ntd(
      input.recommendationGainAmount,
    )}（約 +${formatRatio(gainPct)}）。`,
    focus: 'gain',
    pose: 'presenting',
    entrance: 'mood-present',
    idles: true,
    decor: 'rise',
    tone: 'bright',
    metrics: {
      extraMonthly: extra,
      gainAmount: input.recommendationGainAmount,
      gainPct,
    },
    usesDemoData: false,
  };
}

function employerMilestone(input: MoodInput): MoodResult | null {
  const share = sharePct(input.employerContributionBalance, input.totalAssets);
  const { meaningful, half, major } = MOOD_THRESHOLDS.employerSharePct;
  if (share < meaningful) return null;

  const tier = share >= major ? 'major' : share >= half ? 'half' : 'meaningful';

  return {
    id: 'employer-milestone',
    severity: 'positive',
    tier,
    reason: `employer contribution is ${share.toFixed(1)}% of current assets`,
    headline:
      tier === 'major'
        ? 'YAY！公司已經幫你累積了一大半'
        : tier === 'half'
          ? '公司提撥已經超過一半'
          : '公司提撥幫了不少忙',
    body: `目前資產中有 ${formatRatio(share)} 來自公司提撥，金額 ${ntd(
      input.employerContributionBalance,
    )}。`,
    focus: 'employer',
    pose: 'celebrating',
    entrance: 'mood-cheer',
    idles: true,
    decor: 'confetti',
    tone: 'bright',
    metrics: {
      employerSharePct: share,
      employerContributionBalance: input.employerContributionBalance,
      totalAssets: input.totalAssets,
    },
    usesDemoData: false,
  };
}

/** The floor. Always available, and deliberately not celebratory. */
function steady(input: MoodInput): MoodResult {
  const n = input.history.length;
  const change = n >= 2 ? input.history[n - 1].totalAssets - input.history[n - 2].totalAssets : null;

  return {
    id: 'steady',
    severity: 'neutral',
    tier: 'default',
    reason: 'no warning and no milestone condition met',
    headline: '穩穩前進中',
    body:
      change !== null && change > 0
        ? `你的退休準備正按照目前的節奏持續累積，本月增加 ${ntd(change)}。`
        : '你的退休準備正按照目前的節奏持續累積。',
    focus: 'assets',
    pose: 'neutral',
    entrance: 'mood-settle',
    idles: true,
    decor: 'dots',
    tone: 'calm',
    metrics: {
      totalAssets: input.totalAssets,
      fundedProgressPct: input.fundedProgressPct,
      ...(change !== null ? { monthChange: change } : {}),
    },
    usesDemoData: false,
  };
}

/* ------------------------------------------------------------- priority */

/**
 * Order of precedence when several conditions hold at once.
 *
 * Warnings come first so a positive message can never hide something the
 * employee needs to act on — but only *warning*-severity ones. A `notice`
 * (a slightly slow month, data a fortnight old) is real and still gets shown
 * when nothing better is competing, and sits below the positives so a minor
 * observation cannot displace a genuine milestone. That split is the whole
 * reason `Severity` exists.
 *
 * `ahead-of-schedule` enters twice: a clearly early finish is headline news
 * and outranks the recommendation and the employer milestone; a marginal one
 * is not, and falls in behind them.
 */
type Candidate = (input: MoodInput) => MoodResult | null;

const ATTENTION_CANDIDATES: Candidate[] = [
  // Most concrete cause first, so the message names the thing that happened
  // rather than a downstream symptom of it.
  attentionShortfall,
  attentionMissedContribution,
  attentionAssetDecline,
  attentionPaceSlower,
  attentionStaleData,
];

const PRIORITY: Candidate[] = [
  // 1. Anything warning-severity, by cause.
  (input) => firstOf(ATTENTION_CANDIDATES, input, (m) => m.severity === 'warning'),
  // 2. Target achieved.
  targetReached,
  // 3. Almost at target — funded progress only.
  nearTarget,
  // 4. Moving faster than this employee's own recent pace.
  fasterThanUsual,
  // 5. Finishing clearly ahead of the retirement age.
  (input) => keepTier(aheadOfSchedule(input), ['significant', 'clear']),
  // 6. A measurable gain from the recommendation.
  recommendationImpact,
  // 7. The employer has built a large share of the balance.
  employerMilestone,
  // 8. A marginally early finish.
  (input) => keepTier(aheadOfSchedule(input), ['slight']),
  // 9. Notice-severity observations, once nothing better is competing.
  (input) => firstOf(ATTENTION_CANDIDATES, input, (m) => m.severity === 'notice'),
  // 10. The floor.
  steady,
];

function firstOf(
  candidates: Candidate[],
  input: MoodInput,
  accept: (m: MoodResult) => boolean,
): MoodResult | null {
  for (const candidate of candidates) {
    const result = candidate(input);
    if (result && accept(result)) return result;
  }
  return null;
}

function keepTier(result: MoodResult | null, tiers: string[]): MoodResult | null {
  return result && result.tier && tiers.includes(result.tier) ? result : null;
}

/**
 * The single entry point. Returns the highest-priority mood whose numeric
 * condition holds; `steady` always terminates the list, so this never fails.
 */
export function evaluatePlanMood(input: MoodInput): MoodResult {
  for (const candidate of PRIORITY) {
    const result = candidate(input);
    if (result) return result;
  }
  return steady(input);
}

/**
 * Force one specific mood, for the demo control and for tests.
 *
 * The mood is still *built by its own function from the given input* — the
 * copy and the figures always come from the same code path automatic mode
 * uses. Nothing here writes a message by hand. If the requested mood's
 * condition does not hold for the input, this returns null and the caller is
 * expected to supply a demo scenario that makes it hold.
 */
export function evaluateSpecificMood(
  input: MoodInput,
  id: MoodId,
  cause?: AttentionCause,
): MoodResult | null {
  if (id === 'needs-attention') {
    const byCause: Record<AttentionCause, Candidate> = {
      'projected-shortfall': attentionShortfall,
      'missed-contribution': attentionMissedContribution,
      'asset-decline': attentionAssetDecline,
      'pace-slower': attentionPaceSlower,
      'stale-data': attentionStaleData,
    };
    return cause ? byCause[cause](input) : firstOf(ATTENTION_CANDIDATES, input, () => true);
  }

  const byId: Record<Exclude<MoodId, 'needs-attention'>, Candidate> = {
    steady,
    'employer-milestone': employerMilestone,
    'recommendation-impact': recommendationImpact,
    'ahead-of-schedule': aheadOfSchedule,
    'faster-than-usual': fasterThanUsual,
    'near-target': nearTarget,
    'target-reached': targetReached,
  };
  return byId[id](input);
}
