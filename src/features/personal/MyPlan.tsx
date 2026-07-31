/**
 * L3 My Plan — hero-card composition plus a reaction layer.
 *
 * The layout is unchanged: one hero card holding the figures, the composition
 * circle and its exact figures; then a recommendation card beside a summary
 * card; then the caveat.
 *
 * On top of that sits a *reaction*. Alpha reads the employee's situation and
 * responds to it — one message, one mascot pose, one expressive animation, one
 * decoration, and one highlighted figure, all arriving as a single composed
 * event.
 *
 * Which reaction, and why, is decided entirely by `@/domain/engines/planMood`.
 * This file holds no thresholds and writes no copy: it feeds the engine the
 * figures already on the page, receives one `MoodResult`, and renders it. The
 * engine's rules — one trigger per message, every warning naming its cause,
 * reassurance that describes what Alpha does rather than promising an outcome
 * — are documented there.
 *
 * No reaction alters a figure. The hero card shows the same numbers in every
 * state; only the emphasis, the message and the character change. Demo
 * scenarios that need figures this account does not have change the engine's
 * *input* only, and the strip says so on screen.
 *
 * Every reaction element is keyed by `${scenario}-${nonce}`, so switching
 * state remounts it and the animation replays immediately, with no reload and
 * no dependence on page-load timing. `DEMO_REACTIONS` turns the demo control
 * off in one line without touching anything else — automatic mode still runs.
 *
 * Composition only: every engine call, route, disclosure and figure below is
 * the same one this page has always shown.
 */

import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

import { Disclosure } from '@/components/ui/Disclosure';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/states';
import { DemoController } from '@/components/platform/DemoController';
import { ANCHOR, anchor } from '@/features/tour/anchors';
import { useRegisterPageContext } from '@/features/assistant/AssistantProvider';
import type { PageContext } from '@/features/assistant/assistantModel';
import {
  MascotReaction,
  ReactionStrip,
  focusRing,
  preloadMascots,
} from '@/components/platform/Reaction';
import { reactionDelay } from '@/components/platform/reactionModel';
import {
  DataLegend,
  HeroFigure,
  MetricRow,
  Pill,
  ProgressTrack,
} from '@/components/platform/figures';
import { useCountUp, usePrefersReducedMotion, useReplay } from '@/hooks/useMotion';
import {
  monthlyContribution,
  projectAgeReachingTarget,
  projectAssetsAtAge,
  projectRetirement,
  retirementProgressPct,
} from '@/domain/engines/retirement';
import { computePreparation } from '@/domain/engines/preparation';
import { evaluatePlanMood, evaluateSpecificMood } from '@/domain/engines/planMood';
import type { MoodInput, MoodResult } from '@/domain/engines/planMood';
import { MOOD_SCENARIOS } from '@/domain/engines/planMoodDemo';
import type { MoodScenario } from '@/domain/engines/planMoodDemo';
import { formatCurrency, formatNT, formatRatio, formatTimestamp } from '@/lib/format';
import { useDataFreshness, useProfile, useTransactions } from '@/features/personal/usePersonal';
import type { EmployeeFinancialProfile, Transaction } from '@/domain/types';
import mascotGuidingLeft from '@/assets/brand/mascot/guiding-left.png';

/** Set to false to remove the demo control without touching anything else. */
const DEMO_REACTIONS = true;

const RISK_LABELS: Record<string, string> = {
  RR3: '保守型 (RR3)',
  RR4: '穩健型 (RR4)',
  RR5: '積極型 (RR5)',
};

const TRANSACTION_STATUS: Record<string, string> = {
  confirmed: '已確認',
  pending: '處理中',
};

/**
 * The circle's three fills, flat and opaque. Employer is Alpha blue — the same
 * blue as the panel stating NT$580,000. Growth is purple: far enough from blue
 * in hue to stay readable at a 5.4% slice, and clear of the warning ramp.
 */
const SLICE = {
  employer: 'var(--color-blue-600)',
  employee: 'var(--color-ink-navy)',
  growth: 'var(--color-purple)',
} as const;

/** The page-load reveal. Unchanged; the reaction layer replays on top of it. */
const BEAT = {
  hero: 0,
  circle: 180,
  assets: 380,
  employer: 740,
  lower: 1000,
  progress: 1060,
  gain: 1280,
  mascot: 880,
} as const;

/* ------------------------------------------------------------ reactions */

/**
 * The reaction is decided in `@/domain/engines/planMood` and rendered by the
 * shared components in `@/components/platform/Reaction`. Nothing on this page
 * tests a threshold, writes a message, or styles a tone: the engine returns a
 * platform `Reaction`, and the platform renders it.
 */

export function MyPlan() {
  const { data: profile, status, error, reload } = useProfile();
  const transactions = useTransactions();
  const { data: asOf } = useDataFreshness();

  // The demo selection, not the mood. `auto` lets the engine choose; every
  // other key pins one state for presentation.
  const [scenarioKey, setScenarioKey] = useState('auto');
  const { nonce, replay } = useReplay();
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(preloadMascots, []);

  const pick = (next: string) => {
    setScenarioKey(next);
    replay();
  };

  return (
    <div className="pb-2">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="text-h1 text-ink">我的計畫</h1>
        {asOf ? (
          <p className="tnum text-small text-muted">資料更新時間 {formatTimestamp(asOf)}</p>
        ) : null}
      </header>

      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入個人計畫" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入個人計畫" error={error} onRetry={reload} />
      ) : null}
      {profile ? (
        <PlanBody
          profile={profile}
          transactions={transactions.data ?? []}
          asOf={asOf ?? null}
          scenarioKey={scenarioKey}
          nonce={nonce}
        />
      ) : null}

      {DEMO_REACTIONS ? (
        <DemoController
          options={MOOD_SCENARIOS}
          active={scenarioKey}
          onPick={pick}
          open={panelOpen}
          onToggle={() => setPanelOpen((v) => !v)}
        />
      ) : null}
    </div>
  );
}

function PlanBody({
  profile,
  transactions,
  asOf,
  scenarioKey,
  nonce,
}: {
  profile: EmployeeFinancialProfile;
  transactions: Transaction[];
  asOf: string | null;
  scenarioKey: string;
  nonce: number;
}) {
  const reduced = usePrefersReducedMotion();

  const progress = retirementProgressPct(profile);
  const targetAge = projectAgeReachingTarget(profile);
  const preparation = computePreparation(profile);
  const returnLabel = formatRatio(profile.assumedAnnualReturnRate * 100, 1);

  const history = profile.monthlyHistory;
  const latest = history[history.length - 1];
  const previous = history[history.length - 2];
  const monthChange = previous ? latest.totalAssets - previous.totalAssets : 0;

  // Legacy heuristic (index.html:3094): the suggested self-contribution closes
  // the gap to the employer's contribution.
  const contributionGap = Math.max(
    0,
    profile.monthlyEmployerContribution - profile.monthlyEmployeeContribution,
  );
  const suggestedSelf = profile.monthlyEmployeeContribution + contributionGap;

  const currentPlan = projectRetirement({
    age: profile.currentAge,
    retireAge: profile.targetRetirementAge,
    monthly: monthlyContribution(profile),
    start: profile.totalAssets,
    r: profile.assumedAnnualReturnRate,
  });
  const boostedPlan = projectRetirement({
    age: profile.currentAge,
    retireAge: profile.targetRetirementAge,
    monthly: profile.monthlyEmployerContribution + suggestedSelf,
    start: profile.totalAssets,
    r: profile.assumedAnnualReturnRate,
  });
  // Display-only subtraction of two existing engine results: never make the
  // user subtract two large numbers themselves. Rounded to the nearest
  // thousand for display — the raw difference is 1,757,204.xx, and quoting a
  // 25-year projection to the dollar is false precision. Both engine results
  // are untouched; only this presented figure is rounded.
  const boostDelta = Math.round((boostedPlan.final - currentPlan.final) / 1000) * 1000;

  const reachesTarget = Number.isFinite(targetAge) && targetAge <= profile.targetRetirementAge;
  const recentTransaction = transactions[0];
  const monthlyTotal = monthlyContribution(profile);
  const target = profile.retirementTargetAssets;

  const employerPct = share(profile.employerContributionBalance, profile.totalAssets);
  const employeePct = share(profile.employeeContributionBalance, profile.totalAssets);
  const growthPct = share(profile.investmentGrowthBalance, profile.totalAssets);

  const assets = useCountUp(profile.totalAssets, {
    duration: 640,
    delay: BEAT.assets,
    enabled: !reduced,
  });
  const employer = useCountUp(profile.employerContributionBalance, {
    duration: 630,
    delay: BEAT.employer,
    enabled: !reduced,
  });

  // ------------------------------------------------- the reaction, decided
  // Everything the mood engine is allowed to look at, all of it already
  // computed above for the card itself. No figure is invented for the engine.
  const moodInput: MoodInput = {
    totalAssets: profile.totalAssets,
    retirementTargetAssets: target,
    fundedProgressPct: progress,
    currentAge: profile.currentAge,
    targetRetirementAge: profile.targetRetirementAge,
    projectedTargetAge: targetAge,
    projectedAssetsAtRetirement: projectAssetsAtAge(profile, profile.targetRetirementAge),
    employerContributionBalance: profile.employerContributionBalance,
    monthlyEmployerContribution: profile.monthlyEmployerContribution,
    monthlyEmployeeContribution: profile.monthlyEmployeeContribution,
    suggestedSelfContribution: suggestedSelf,
    recommendationGainAmount: boostDelta,
    recommendationBaselineAssets: currentPlan.final,
    history,
    asOf,
    now: new Date(),
  };

  const spec = resolveMood(moodInput, scenarioKey);
  const replayKey = `${scenarioKey}-${nonce}`;
  // Reaction elements are keyed by state so switching replays them. Keying
  // also remounts them, which would re-run the page-load reveal and leave a
  // figure blank for the length of its delay — so the reveal only runs on the
  // very first render, and after that only the reaction animates.
  const boot = nonce === 0;
  const reactDelay = reactionDelay(boot, BEAT.mascot);

  // ------------------------------------------- what the assistant may say
  // Only figures already on this page, pre-formatted here so the assistant
  // never formats money itself. The reaction object is passed through
  // untouched, so a warning is explained in exactly the words the strip uses.
  const assistantContext = useMemo<PageContext>(
    () => ({
      pageId: 'l3-my-plan',
      title: '我的計畫',
      summary:
        '這一頁把你的退休準備整理成一個畫面：目前累積了多少、公司幫你出了多少、離目標還有多遠，以及下一步可以怎麼調整。',
      metrics: [
        {
          key: 'assets',
          label: '目前退休資產',
          value: formatCurrency(profile.totalAssets),
          hint: '公司提撥、你的自提與投資成長加總後的金額。',
        },
        {
          key: 'employer',
          label: '公司已為你投入',
          value: `${formatCurrency(profile.employerContributionBalance)}（占 ${formatRatio(employerPct)}）`,
          hint: '雇主每月提撥累積至今的金額，不需要你額外負擔。',
        },
        {
          key: 'progress',
          label: '目標進度',
          value: `${formatRatio(progress)}（目標 ${formatCurrency(target)}）`,
          hint: '目前資產 ÷ 退休目標。',
          route: '/l3/planning/progress',
        },
        {
          key: 'targetAge',
          label: '預估達標年齡',
          value: Number.isFinite(targetAge) ? `${targetAge.toFixed(1)} 歲` : '—',
          hint: '依目前每月投入與假設年化報酬推估，資產首次達到目標的年齡。',
          route: '/l3/planning/retirement',
        },
        {
          key: 'change',
          label: '本月變動',
          value: `${monthChange >= 0 ? '+' : '−'}${formatCurrency(Math.abs(monthChange))}`,
          route: '/l3/portfolio/performance',
        },
      ],
      reaction: spec,
      recommendation:
        contributionGap > 0
          ? {
              headline: '每月多投入一些，退休時的差距會很明顯',
              detail: `自提由 ${formatCurrency(profile.monthlyEmployeeContribution)} 提高到 ${formatCurrency(suggestedSelf)}，${profile.targetRetirementAge} 歲時預估可多累積 ${formatCurrency(boostDelta)}。`,
              action: { label: '查看退休規劃', kind: 'route', to: '/l3/planning/retirement' },
            }
          : undefined,
      actions: [
        { label: '查看退休規劃', kind: 'route', to: '/l3/planning/retirement' },
        { label: '查看準備進度', kind: 'route', to: '/l3/planning/progress' },
        { label: '查看成交明細', kind: 'route', to: '/l3/portfolio/transactions' },
      ],
      glossary: ['公提金與自提金', '投資成長', '達標年齡', '風險屬性 RR3／RR4／RR5'],
      suggestions: [
        '我的退休進度如何？',
        '公司幫我累積了多少？',
        `為什麼預估 ${Number.isFinite(targetAge) ? targetAge.toFixed(1) : ''} 歲達標？`,
        '每月多投入有什麼差別？',
        '投資成長是什麼？',
      ],
      provenance: spec.usesDemoData ? 'demo' : 'seeded',
      asOf,
    }),
    [
      profile,
      employerPct,
      progress,
      target,
      targetAge,
      monthChange,
      spec,
      contributionGap,
      suggestedSelf,
      boostDelta,
      asOf,
    ],
  );
  useRegisterPageContext(assistantContext);

  return (
    <div className="space-y-6">
      {/* ==================================================== the hero card */}
      <Card
        tone="hero"
        padding="none"
        className="relative px-7 py-9 sm:px-10 sm:py-10"
        style={lift(reduced, BEAT.hero)}
      >
        <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
          {/* ------------------------- what you have, and who built it ---- */}
          <div className="min-w-0 max-w-[30rem]">
            <div {...anchor(ANCHOR.l3Assets)}>
              <HeroFigure
                key={`assets-${replayKey}`}
                label="目前退休資產"
                value={formatCurrency(assets)}
                style={focusRing(reduced, spec.focus === 'assets', spec.tone, reactDelay + 260)}
              />
            </div>

            {/* ------------------------------------ the reaction, in one place */}
            <ReactionStrip
              key={`strip-${replayKey}`}
              reaction={spec}
              reduced={reduced}
              delay={reactDelay}
              className="mt-6"
            />

            {/* The employer panel. Same blue as the circle's dominant wedge —
                one fact, stated twice, in one colour. */}
            <div
              key={`employer-${replayKey}`}
              {...anchor(ANCHOR.l3Employer)}
              className="mt-6 inline-block rounded-[1.375rem] bg-blue-600 px-7 py-6"
              style={{
                ...(boot ? land(reduced, BEAT.employer) : {}),
                ...focusRing(reduced, spec.focus === 'employer', spec.tone, reactDelay + 260),
              }}
            >
              <p className="text-body text-white/85">公司已為您投入</p>
              <p className="tnum mt-1 text-[2.5rem] leading-[2.75rem] font-bold text-white">
                {formatCurrency(employer)}
              </p>
              <p className="tnum mt-1.5 text-body text-white/85">
                佔目前資產 {formatRatio(employerPct)}
              </p>
            </div>

            {/* ------------------------------------------------- progress */}
            <div className="mt-8" {...anchor(ANCHOR.l3Progress)}>
              <ProgressTrack
                key={`progress-${replayKey}`}
                value={progress}
                animate={!reduced && boot}
                delay={BEAT.progress}
                style={focusRing(reduced, spec.focus === 'progress', spec.tone, reactDelay + 260)}
                label={
                  <>
                    已達成退休目標{' '}
                    <span className="text-h3 font-bold text-blue-600">{formatRatio(progress)}</span>
                  </>
                }
                detail={`目標 ${formatCurrency(target)}${
                  Number.isFinite(targetAge) ? `．預估 ${targetAge.toFixed(1)} 歲達成` : ''
                }`}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Pill>{RISK_LABELS[profile.riskKey]}</Pill>
                <Pill tone={reachesTarget ? 'positive' : 'attention'}>
                  {reachesTarget ? '預估可達成目標' : '目前推估未達目標'}
                </Pill>
              </div>
              <div className="mt-3">
                <Disclosure label="查看推估依據">
                  依每月投入 NT${monthlyTotal.toLocaleString('zh-TW')} 與假設年化報酬 {returnLabel}{' '}
                  推估。此為估算值，非保證報酬。
                </Disclosure>
              </div>
            </div>
          </div>

          {/* ------------------ the circle and its exact figures, one unit -- */}
          <div className="justify-self-center xl:justify-self-end">
            <div
              {...anchor(ANCHOR.l3Composition)}
              className="flex flex-col items-center gap-7 rounded-inset bg-inset px-6 py-7 sm:flex-row sm:items-center sm:gap-8 sm:px-8"
            >
              <CompositionCircle
                play={!reduced}
                delay={BEAT.circle}
                pulseKey={spec.focus === 'employer' ? replayKey : null}
                pulseDelay={reactDelay + 180}
                ariaLabel={`目前資產 ${formatCurrency(profile.totalAssets)}，其中雇主提撥 ${formatCurrency(
                  profile.employerContributionBalance,
                )}（${formatRatio(employerPct)}）、個人自提 ${formatCurrency(
                  profile.employeeContributionBalance,
                )}（${formatRatio(employeePct)}）、投資成長 ${formatCurrency(
                  profile.investmentGrowthBalance,
                )}（${formatRatio(growthPct)}）。`}
                slices={[
                  { key: 'employer', pct: employerPct, color: SLICE.employer },
                  { key: 'employee', pct: employeePct, color: SLICE.employee },
                  { key: 'growth', pct: growthPct, color: SLICE.growth },
                ]}
              />

              {/* The total rule is what makes the circle read as a whole
                  rather than as three unrelated numbers. */}
              <DataLegend
                className="sm:w-[15rem]"
                entries={[
                  {
                    key: 'employer',
                    label: '雇主提撥',
                    value: formatCurrency(profile.employerContributionBalance),
                    pct: employerPct,
                    color: SLICE.employer,
                  },
                  {
                    key: 'employee',
                    label: '個人自提',
                    value: formatCurrency(profile.employeeContributionBalance),
                    pct: employeePct,
                    color: SLICE.employee,
                  },
                  {
                    key: 'growth',
                    label: '投資成長',
                    value: formatCurrency(profile.investmentGrowthBalance),
                    pct: growthPct,
                    color: SLICE.growth,
                  },
                ]}
                total={{ label: '目前資產', value: formatCurrency(profile.totalAssets) }}
              />
            </div>
          </div>
        </div>

        {/* The character. Pose and entrance both come from the active state;
            keyed by state so the reaction replays on every switch. */}
        <MascotReaction
          key={`mascot-${replayKey}`}
          reaction={spec}
          reduced={reduced}
          delay={reactDelay}
          className="absolute right-4 bottom-[-2.5rem] hidden w-[11.5rem] lg:block xl:right-8 xl:w-[13rem]"
        />
      </Card>

      {/* ================================ recommendation + one-minute view */}
      <div className="grid gap-6 lg:grid-cols-[1.32fr_1fr]">
        <Card
          tone="brand"
          padding="none"
          data-tour={ANCHOR.l3Recommendation}
          className="relative overflow-hidden rounded-hero px-7 py-9 sm:px-10"
          style={lift(reduced, BEAT.lower)}
        >
          <p className="text-small font-semibold text-white/90">下一步</p>

          {contributionGap > 0 ? (
            <>
              {/* The concrete change, on one line so the before → after
                  relationship never breaks across a wrap. */}
              <p className="mt-3.5 text-small text-white/85">每月自提</p>
              <div className="mt-1 flex items-center gap-3 whitespace-nowrap">
                <span className="tnum text-h2 font-bold text-white/60">
                  NT${profile.monthlyEmployeeContribution.toLocaleString('zh-TW')}
                </span>
                <span aria-hidden className="text-h3 text-white/50">
                  →
                </span>
                <span className="tnum text-h2 font-bold text-white">
                  NT${suggestedSelf.toLocaleString('zh-TW')}
                </span>
              </div>

              <p className="mt-7 text-body text-white/85">
                {profile.targetRetirementAge} 歲退休時，預估可多累積
              </p>
              <p
                key={`gain-${replayKey}`}
                className="tnum mt-1 inline-block rounded-2xl text-[3rem] leading-[3.25rem] font-bold tracking-[-0.02em] text-white sm:text-[3.5rem] sm:leading-[3.75rem]"
                style={{
                  ...(boot ? land(reduced, BEAT.gain) : {}),
                  ...focusRing(reduced, spec.focus === 'gain', 'onBrand', reactDelay + 260),
                }}
              >
                {formatCurrency(boostDelta)}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                <WhiteCta to="/l3/planning/retirement">調整我的規劃</WhiteCta>
                <LightDisclosure label="查看假設">
                  自提由每月 NT${profile.monthlyEmployeeContribution.toLocaleString('zh-TW')} 提高至
                  NT${suggestedSelf.toLocaleString('zh-TW')} 後，{profile.targetRetirementAge}{' '}
                  歲推估資產由 {formatNT(currentPlan.final)} 提升至 {formatNT(boostedPlan.final)}。
                  年化報酬 {returnLabel}、每月固定投入、期間 {currentPlan.years} 年。
                  此為估算值，非保證報酬。
                </LightDisclosure>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3.5 text-h2 text-white">目前自提已達雇主提撥水準</p>
              <p className="mt-3 text-body text-white/85">
                每月自提 NT${profile.monthlyEmployeeContribution.toLocaleString('zh-TW')}
                ，可依需要再調整。
              </p>
              <div className="mt-7">
                <WhiteCta to="/l3/planning/retirement">調整我的規劃</WhiteCta>
              </div>
            </>
          )}

          {/* Guiding-left: the content it points at sits to its left. */}
          <img
            src={mascotGuidingLeft}
            alt=""
            aria-hidden
            className="pointer-events-none absolute right-[-1.25rem] bottom-[-1.75rem] hidden w-[9.5rem] max-w-none select-none lg:block xl:right-[-1.5rem] xl:w-[11rem]"
          />
        </Card>

        <Card
          tone="hero"
          padding="none"
          className="px-7 py-8 sm:px-8"
          style={lift(reduced, BEAT.lower + 90)}
        >
          <p className="text-small font-semibold text-slate">一分鐘總覽</p>
          <dl className="mt-3">
            <MetricRow
              label="每月投入"
              value={formatCurrency(monthlyTotal)}
              detail={`雇主 ${profile.monthlyEmployerContribution.toLocaleString(
                'zh-TW',
              )}．自提 ${profile.monthlyEmployeeContribution.toLocaleString('zh-TW')}`}
            />
            <MetricRow
              key={`change-${replayKey}`}
              label="本月變動"
              value={`${monthChange >= 0 ? '+' : '−'}${formatCurrency(Math.abs(monthChange))}`}
              valueClassName={monthChange >= 0 ? 'text-blue-600' : 'text-red-600'}
              style={focusRing(reduced, spec.focus === 'change', spec.tone, reactDelay + 260)}
              detail={`提撥 NT$${(
                latest.employerContribution + latest.employeeContribution
              ).toLocaleString('zh-TW')}．投資${
                latest.investmentReturn >= 0 ? '獲利' : '虧損'
              } ${formatCurrency(Math.abs(latest.investmentReturn))}`}
              link={{ to: '/l3/portfolio/performance', label: '查看配置與績效' }}
            />
            <MetricRow
              label="退休準備預覽"
              value={formatNT(preparation.estimatedAssets)}
              detail={`${profile.targetRetirementAge} 歲時的推估資產`}
              link={{ to: '/l3/planning/progress', label: '查看準備進度' }}
            />
            {recentTransaction ? (
              <MetricRow
                label="最近一筆交易"
                value={formatCurrency(recentTransaction.amount)}
                detail={`${recentTransaction.date}．${recentTransaction.type}．${
                  recentTransaction.securityLabel
                }．${TRANSACTION_STATUS[recentTransaction.status] ?? '失敗'}`}
                link={{ to: '/l3/portfolio/transactions', label: '查看成交明細' }}
              />
            ) : (
              <MetricRow label="最近一筆交易" value="—" detail="尚無交易紀錄。" />
            )}
          </dl>
        </Card>
      </div>

      <p className="text-small text-slate">
        本頁推估未考慮薪資調整、費用變動與市場波動，僅供規劃參考。
      </p>
    </div>
  );
}

/**
 * Resolve the reaction for the active demo selection.
 *
 * `auto` runs the engine's priority list against the real account. Any other
 * key applies that scenario's patch to the engine *input* and asks for its
 * mood specifically — so demo copy is produced by the same trigger function
 * automatic mode would use, from whatever numbers the scenario supplied.
 *
 * If a pinned mood's condition still does not hold after its patch, the page
 * falls back to automatic evaluation rather than showing an empty or
 * hand-written state.
 */
function resolveMood(input: MoodInput, scenarioKey: string): MoodResult {
  const scenario: MoodScenario | undefined = MOOD_SCENARIOS.find((s) => s.key === scenarioKey);
  if (!scenario || !scenario.mood) return evaluatePlanMood(input);

  const patched = scenario.patch ? scenario.patch(input) : input;
  const result = evaluateSpecificMood(patched, scenario.mood, scenario.cause);
  if (!result) return evaluatePlanMood(input);

  return scenario.usesDemoData
    ? { ...result, usesDemoData: true, demoLabel: scenario.demoLabel }
    : result;
}


/* --------------------------------------------------------------- motion */

/** The scale-in used by the employer panel and the projected gain. */
function land(reduced: boolean, delay: number): React.CSSProperties {
  if (reduced) return {};
  return { animation: `plan-land 520ms ${delay}ms cubic-bezier(0.16,1,0.3,1) both` };
}

/** A card lifting into place. */
function lift(reduced: boolean, delay: number): React.CSSProperties | undefined {
  if (reduced) return undefined;
  return { animation: `plan-lift 640ms ${delay}ms cubic-bezier(0.16,1,0.3,1) both` };
}




/* ---------------------------------------------------------------- parts */

function share(amount: number, total: number): number {
  return total > 0 ? (amount / total) * 100 : 0;
}

function clamp(pct: number): number {
  return Math.min(Math.max(pct, 0), 100);
}

interface CircleSlice {
  key: string;
  /** Share of the whole, 0–100. */
  pct: number;
  color: string;
}

/**
 * One solid circle whose wedges sum to the employee's total assets.
 *
 * Contiguous by construction: every wedge is generated from its own `pct`,
 * they all share the same centre and the same radius, and each starts exactly
 * where the last one ended. No wedge is positioned independently, so changing
 * any figure changes the proportions and nothing else.
 *
 * Two emphases, and both preserve that property:
 *
 *  - the reaction pulse scales the whole group about its own centre, moving
 *    every wedge together;
 *  - hover lifts one wedge outward **along its own bisector**, an offset
 *    derived from the same angles that drew it. The slice separates but its
 *    shape and proportion are untouched, and it returns on leave — the chart
 *    is never left in a state that misrepresents the split.
 *
 * `r` leaves `POP` units of headroom inside the viewBox, and the reveal mask is
 * widened by the same amount, so a lifted wedge is clipped by neither.
 */
function CompositionCircle({
  slices,
  ariaLabel,
  play,
  delay,
  pulseKey,
  pulseDelay,
}: {
  slices: CircleSlice[];
  ariaLabel: string;
  play: boolean;
  delay: number;
  /** Non-null when the active state is about this chart; also the replay key. */
  pulseKey: string | null;
  pulseDelay: number;
}) {
  const maskId = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  const reduced = usePrefersReducedMotion();

  const size = 100;
  const c = size / 2;
  /** How far a hovered wedge lifts, in viewBox units. */
  const POP = 4;
  // Headroom for the lift, so a raised wedge stays inside the viewBox.
  const r = c - 0.5 - POP;
  const maskRadius = r / 2;
  const maskLength = 2 * Math.PI * maskRadius;
  // The mask must cover the lifted position too, or the raised part vanishes.
  const maskWidth = r + POP * 2;

  let cursor = -Math.PI / 2;
  const drawn = slices.map((slice) => {
    const angle = (clamp(slice.pct) / 100) * Math.PI * 2;
    const start = cursor;
    cursor += angle;
    return { ...slice, start, end: start + angle };
  });

  const wedge = (start: number, end: number) => {
    const x1 = c + r * Math.cos(start);
    const y1 = c + r * Math.sin(start);
    const x2 = c + r * Math.cos(end);
    const y2 = c + r * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return `M ${c} ${c} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
  };

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-[13.5rem] shrink-0 sm:w-[14.5rem] xl:w-[15.5rem]"
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <mask id={maskId}>
          <circle
            cx={c}
            cy={c}
            r={maskRadius}
            fill="none"
            stroke="#fff"
            strokeWidth={maskWidth}
            strokeDasharray={maskLength}
            strokeDashoffset={0}
            transform={`rotate(-90 ${c} ${c})`}
            style={
              play
                ? ({
                    '--arc-total': maskLength,
                    animation: `brand-arc-draw 520ms ${delay}ms cubic-bezier(0.33,0,0.12,1) both`,
                  } as React.CSSProperties)
                : undefined
            }
          />
        </mask>
      </defs>

      <g
        key={pulseKey ?? 'static'}
        mask={`url(#${maskId})`}
        style={
          pulseKey && play
            ? {
                transformOrigin: `${c}px ${c}px`,
                animation: `mood-pie 760ms ${pulseDelay}ms ease-in-out both`,
              }
            : undefined
        }
      >
        {drawn.map((slice) => {
          const lifted = hovered === slice.key;
          // Outward along the wedge's own bisector — the same angles that
          // generated its shape, so the lift can never distort the split.
          const mid = (slice.start + slice.end) / 2;
          const dx = lifted ? Math.cos(mid) * POP : 0;
          const dy = lifted ? Math.sin(mid) * POP : 0;
          return (
            <path
              key={slice.key}
              d={wedge(slice.start, slice.end)}
              fill={slice.color}
              stroke="var(--color-inset)"
              strokeWidth={0.9}
              strokeLinejoin="round"
              onMouseEnter={() => setHovered(slice.key)}
              onMouseLeave={() => setHovered((current) => (current === slice.key ? null : current))}
              style={{
                transform: `translate(${dx}px, ${dy}px)`,
                // Fades the others back rather than brightening the hovered
                // one: the wedge colours carry meaning and must not shift.
                opacity: hovered && !lifted ? 0.72 : 1,
                cursor: 'pointer',
                transition: reduced ? undefined : 'transform 180ms cubic-bezier(0.16,1,0.3,1), opacity 180ms ease',
              }}
            />
          );
        })}
      </g>
    </svg>
  );
}


/**
 * The primary action, as a white pill for the blue card. `Button`'s variants
 * are all coloured fills; overriding one by class is unreliable because the
 * utilities have equal specificity and the winner depends on CSS source
 * order, not on the order they appear in the class string. Rendering the
 * page's own pill is safer than adding a variant to the shared component.
 */
function WhiteCta({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="inline-flex h-13 items-center justify-center rounded-full bg-surface px-8 text-body font-semibold text-blue-600 transition-colors duration-200 hover:bg-white/90"
    >
      {children}
    </Link>
  );
}

/**
 * `Disclosure` for use on the blue card. Same native `<details>` element and
 * the same behaviour as the shared component — only the colours differ, and
 * the shared component is left untouched for every other page.
 */
function LightDisclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-small text-white/85 transition-colors duration-150 hover:text-white">
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-open:rotate-90"
        >
          <path
            d="M6 4l4 4-4 4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {label}
      </summary>
      <div className="mt-2 max-w-2xl pl-5 text-small text-white/85">{children}</div>
    </details>
  );
}
