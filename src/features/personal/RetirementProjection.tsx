/**
 * L3 retirement projection — 06_SCREEN_SPECS.md §L3 Retirement projection.
 *
 * Inputs are staged and applied only on 重新試算, so a validation error never
 * discards what the user typed (07_DESIGN_SYSTEM.md §Forms).
 */

import { useMemo, useState } from 'react';

import { usePersistentState } from '@/hooks/usePersistentState';
import { ANCHOR } from '@/features/tour/anchors';
import { useRegisterPageContext } from '@/features/assistant/AssistantProvider';
import type { PageContext } from '@/features/assistant/assistantModel';
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, NumberInput } from '@/components/ui/Field';
import { ChartPanel } from '@/components/charts/ChartPanel';
import {
  AXIS_PROPS,
  CHART_COLORS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
} from '@/components/charts/theme';
import { ErrorState, InlineAlert, LoadingSkeleton } from '@/components/feedback/states';
import { MOCK_MODELS } from '@/data/mock/models';
import { projectRetirement } from '@/domain/engines/retirement';
import { monteCarlo } from '@/domain/engines/montecarlo';
import { formatCurrency, formatNT, formatRatio } from '@/lib/format';
import { useProfile } from '@/features/personal/usePersonal';
import type { EmployeeFinancialProfile } from '@/domain/types';

interface Inputs {
  currentAssets: number | null;
  currentAge: number | null;
  retirementAge: number | null;
  monthlyContribution: number | null;
  expectedReturnPct: number | null;
  targetAssets: number | null;
}

/** Rejects a stored value whose shape no longer matches this form. */
function isInputs(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const keys: (keyof Inputs)[] = [
    'currentAssets',
    'currentAge',
    'retirementAge',
    'monthlyContribution',
    'expectedReturnPct',
    'targetAssets',
  ];
  return keys.every((key) => {
    const v = (value as Record<string, unknown>)[key];
    return v === null || typeof v === 'number';
  });
}

type Errors = Partial<Record<keyof Inputs, string>>;

function validate(inputs: Inputs): Errors {
  const errors: Errors = {};

  if (inputs.currentAssets === null) errors.currentAssets = '請輸入目前資產，若尚未累積請填 0。';
  else if (inputs.currentAssets < 0) errors.currentAssets = '金額不得為負數。';

  if (inputs.currentAge === null) errors.currentAge = '請輸入目前年齡。';
  else if (inputs.currentAge < 18 || inputs.currentAge > 75)
    errors.currentAge = '目前年齡請介於 18 至 75 歲。';

  if (inputs.retirementAge === null) errors.retirementAge = '請輸入退休年齡。';
  else if (inputs.retirementAge > 90) errors.retirementAge = '退休年齡請小於 90 歲。';
  else if (inputs.currentAge !== null && inputs.retirementAge <= inputs.currentAge)
    errors.retirementAge = '退休年齡須大於目前年齡。';

  if (inputs.monthlyContribution === null)
    errors.monthlyContribution = '請輸入每月投入，若暫不投入請填 0。';
  else if (inputs.monthlyContribution < 0) errors.monthlyContribution = '金額不得為負數。';

  if (inputs.expectedReturnPct === null) errors.expectedReturnPct = '請輸入預期年化報酬。';
  else if (inputs.expectedReturnPct < 0 || inputs.expectedReturnPct > 15)
    errors.expectedReturnPct = '預期年化報酬請介於 0% 至 15%，超出此範圍的假設不具規劃意義。';

  if (inputs.targetAssets === null) errors.targetAssets = '請輸入目標退休資產。';
  else if (inputs.targetAssets <= 0) errors.targetAssets = '目標退休資產須大於 0。';

  return errors;
}

export function RetirementProjection() {
  const { data: profile, status, error, reload } = useProfile();

  return (
    <SectionPage
      title="退休規劃試算"
      description="依提撥與報酬假設推估退休時的資產，並與您的目標對照。"
      showFreshness
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入試算條件" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入試算條件" error={error} onRetry={reload} />
      ) : null}
      {profile ? <ProjectionBody profile={profile} /> : null}
    </SectionPage>
  );
}

function ProjectionBody({ profile }: { profile: EmployeeFinancialProfile }) {
  const seeded: Inputs = {
    currentAssets: profile.totalAssets,
    currentAge: profile.currentAge,
    retirementAge: profile.targetRetirementAge,
    monthlyContribution:
      profile.monthlyEmployerContribution + profile.monthlyEmployeeContribution,
    expectedReturnPct: profile.assumedAnnualReturnRate * 100,
    targetAssets: profile.retirementTargetAssets,
  };

  // Persisted so a user who tunes the assumptions, navigates away to check a
  // figure and comes back does not have to re-enter them. `applied` is the
  // last recalculated set — persisting both keeps the chart and the fields in
  // agreement across a reload instead of showing a curve for values the form
  // no longer displays.
  const [inputs, setInputs] = usePersistentState<Inputs>(
    'retirement.inputs',
    seeded,
    isInputs,
  );
  const [applied, setApplied] = usePersistentState<Inputs>(
    'retirement.applied',
    seeded,
    isInputs,
  );
  const [errors, setErrors] = useState<Errors>({});

  const model = MOCK_MODELS.find((candidate) => candidate.riskKey === profile.riskKey);
  const set = (patch: Partial<Inputs>) => setInputs({ ...inputs, ...patch });

  const recalculate = () => {
    const found = validate(inputs);
    setErrors(found);
    if (Object.keys(found).length === 0) setApplied(inputs);
  };

  const result = useMemo(() => {
    const age = applied.currentAge ?? 0;
    const retireAge = applied.retirementAge ?? age + 1;
    const monthly = applied.monthlyContribution ?? 0;
    const start = applied.currentAssets ?? 0;
    const r = (applied.expectedReturnPct ?? 0) / 100;

    const deterministic = projectRetirement({ age, retireAge, monthly, start, r });

    // Scenario band: the same expected return drives the drift, and the matched
    // model supplies the volatility, so the band cannot contradict the line.
    const bands = monteCarlo({
      start,
      monthly,
      mu: r,
      sigma: (model?.volatilityPct ?? 10) / 100,
      years: deterministic.years,
    });

    const series = deterministic.points.map((point, index) => ({
      age: point.age,
      projected: point.assets,
      p10: bands.p10[index] ?? point.assets,
      p90: bands.p90[index] ?? point.assets,
      // Recharts stacks the band as a floor plus a height.
      bandFloor: bands.p10[index] ?? point.assets,
      bandHeight: Math.max(0, (bands.p90[index] ?? point.assets) - (bands.p10[index] ?? point.assets)),
    }));

    return { deterministic, bands, series };
  }, [applied, model]);

  const target = applied.targetAssets ?? 0;
  const projected = result.deterministic.final;
  const achievementPct = target > 0 ? (projected / target) * 100 : 0;
  const meetsTarget = projected >= target;
  const gap = target - projected;
  const returnLabel = formatRatio(applied.expectedReturnPct ?? 0);
  const dirty = JSON.stringify(inputs) !== JSON.stringify(applied);

  // ------------------------------------------- what the assistant may say
  const assistantContext = useMemo<PageContext>(
    () => ({
      pageId: 'l3-retirement-projection',
      title: '退休規劃試算',
      summary:
        '這個工具讓你調整年齡、每月投入與報酬假設，看看退休時預估能累積多少，並與你的目標對照。改完按「重新試算」就會更新。',
      metrics: [
        {
          key: 'projected',
          label: `${applied.retirementAge ?? '—'} 歲預估資產`,
          value: formatNT(projected),
          hint: '依你目前輸入的每月投入與年化報酬假設推估。',
        },
        {
          key: 'target',
          label: '目標退休資產',
          value: formatNT(target),
        },
        {
          key: 'achievement',
          label: '達成度',
          value: formatRatio(achievementPct),
          hint: '預估資產 ÷ 目標資產。',
        },
        {
          key: 'gap',
          label: meetsTarget ? '超出目標' : '距離目標',
          value: formatNT(Math.abs(gap)),
        },
        {
          key: 'return',
          label: '假設年化報酬',
          value: returnLabel,
          hint: '這是試算假設，不是保證報酬。',
        },
      ],
      actions: [
        { label: '查看我的計畫', kind: 'route', to: '/l3/plan' },
        { label: '查看準備進度', kind: 'route', to: '/l3/planning/progress' },
        { label: '試算退休後提領', kind: 'route', to: '/l3/planning/withdrawal' },
      ],
      glossary: ['達標年齡', '公提金與自提金', '風險屬性 RR3／RR4／RR5'],
      suggestions: [
        '這一頁是做什麼用的？',
        '達成度怎麼算？',
        '假設年化報酬是什麼？',
        '我下一步應該做什麼？',
      ],
      // The user is editing the assumptions, so these are their own scenario
      // rather than a statement about the account.
      provenance: 'demo',
    }),
    [applied, projected, target, achievementPct, meetsTarget, gap, returnLabel],
  );
  useRegisterPageContext(assistantContext);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      {/* ------------------------------------------------------- Inputs */}
      <Card data-tour={ANCHOR.l3Tools}>
        <h2 className="text-h3 text-ink">試算條件</h2>
        <p className="mt-1 text-small text-muted">
          預設值來自您目前的計畫，可自由調整後重新試算。
        </p>

        <div className="mt-5 space-y-5">
          <Field label="目前資產" required error={errors.currentAssets}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.currentAssets}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                onChange={(currentAssets) => set({ currentAssets })}
              />
            )}
          </Field>

          <Field label="目前年齡" required error={errors.currentAge}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.currentAge}
                invalid={invalid}
                describedBy={describedBy}
                unit="歲"
                min={18}
                max={75}
                onChange={(currentAge) => set({ currentAge })}
              />
            )}
          </Field>

          <Field label="退休年齡" required error={errors.retirementAge}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.retirementAge}
                invalid={invalid}
                describedBy={describedBy}
                unit="歲"
                min={19}
                max={90}
                onChange={(retirementAge) => set({ retirementAge })}
              />
            )}
          </Field>

          <Field
            label="每月投入"
            required
            error={errors.monthlyContribution}
            hint="雇主提撥與個人自提的合計金額。"
          >
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.monthlyContribution}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                step={500}
                onChange={(monthlyContribution) => set({ monthlyContribution })}
              />
            )}
          </Field>

          <Field
            label="預期年化報酬"
            required
            error={errors.expectedReturnPct}
            hint="退休規劃的假設值，與投組模型本身的長期預期報酬是不同的數字。"
          >
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.expectedReturnPct}
                invalid={invalid}
                describedBy={describedBy}
                unit="%"
                min={0}
                max={15}
                step={0.1}
                onChange={(expectedReturnPct) => set({ expectedReturnPct })}
              />
            )}
          </Field>

          <Field label="目標退休資產" required error={errors.targetAssets}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.targetAssets}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                onChange={(targetAssets) => set({ targetAssets })}
              />
            )}
          </Field>

          <div className="flex items-center gap-3">
            <Button onClick={recalculate}>重新試算</Button>
            {dirty ? <span className="text-small text-orange-600">條件已變更，尚未套用</span> : null}
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------ Outputs */}
      <div className="space-y-6">
        <Card>
          <h2 className="text-h3 text-ink">試算結果</h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-label text-muted">
                {applied.retirementAge} 歲時推估資產
              </dt>
              <dd className="tnum mt-1 text-h1 text-ink">{formatNT(projected)}</dd>
              <p className="mt-1 text-small text-muted">{formatCurrency(projected)}</p>
            </div>
            <div>
              <dt className="text-label text-muted">目標退休資產</dt>
              <dd className="tnum mt-1 text-h1 text-ink">{formatNT(target)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">達成度</dt>
              <dd
                className={`tnum mt-1 text-h1 ${meetsTarget ? 'text-green-600' : 'text-orange-600'}`}
              >
                {formatRatio(achievementPct)}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            {meetsTarget ? (
              <InlineAlert tone="info" title="依此假設可達成目標">
                推估資產超出目標 {formatNT(projected - target)}。此為估算值，實際結果會隨市場波動而不同。
              </InlineAlert>
            ) : (
              <InlineAlert tone="warning" title="依此假設尚未達成目標">
                距離目標還差 {formatNT(gap)}。可調整每月投入、退休年齡或目標金額後重新試算。
              </InlineAlert>
            )}
          </div>
        </Card>

        <ChartPanel
          title="資產成長推估"
          description="實線為依假設報酬的推估路徑；淺色區間為考量波動後的 P10–P90 情境範圍。"
          unit="新臺幣"
          period={`${applied.currentAge} 歲 – ${applied.retirementAge} 歲`}
        >
          <div style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={result.series} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis
                  dataKey="age"
                  {...AXIS_PROPS}
                  tickFormatter={(value: number) => `${value}歲`}
                />
                <YAxis
                  {...AXIS_PROPS}
                  width={72}
                  tickFormatter={(value: number) => formatNT(value)}
                />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelFormatter={(label) => `${label} 歲`}
                  formatter={(value, name) => {
                    if (name === '情境範圍下緣' || name === '情境範圍 (P10–P90)') return [null, ''];
                    return [formatCurrency(Number(value ?? 0)), String(name)];
                  }}
                />
                <Legend
                  formatter={(value: string) => (
                    <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>{value}</span>
                  )}
                />
                <Area
                  dataKey="bandFloor"
                  stackId="band"
                  name="情境範圍下緣"
                  stroke="none"
                  fill="transparent"
                  legendType="none"
                />
                <Area
                  dataKey="bandHeight"
                  stackId="band"
                  name="情境範圍 (P10–P90)"
                  stroke="none"
                  fill={CHART_COLORS.primary}
                  fillOpacity={0.12}
                />
                <Line
                  type="monotone"
                  dataKey="projected"
                  name="推估資產"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <ReferenceLine
                  y={target}
                  stroke={CHART_COLORS.target}
                  strokeDasharray="4 4"
                  label={{
                    value: `目標 ${formatNT(target)}`,
                    position: 'insideTopLeft',
                    fill: 'var(--color-muted)',
                    fontSize: 12,
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartPanel>

        <Card>
          <h2 className="text-h3 text-ink">試算假設</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-body text-muted">
            <li>
              每月投入 NT${(applied.monthlyContribution ?? 0).toLocaleString('zh-TW')}
              ，投入期間 {result.deterministic.years} 年，期間金額不隨薪資調整。
            </li>
            <li>假設年化報酬 {returnLabel}，以每月複利計算，且不扣除稅負與交易費用。</li>
            <li>
              情境範圍以蒙地卡羅模擬 400 條路徑產生，波動度採用您目前投組模型
              {model ? `（${model.name}，年化波動度 ${formatRatio(model.volatilityPct)}）` : ''}
              的假設。
            </li>
            <li>
              所有數字為規劃估算，非保證報酬。實際結果會隨市場波動、提撥變動與費用而不同。
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
