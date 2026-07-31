/**
 * L3 dynamic withdrawal — 06_SCREEN_SPECS.md §L3 Dynamic withdrawal.
 * Estimates how long a retirement balance lasts at a given withdrawal rate,
 * warns when it depletes before the horizon, and states the planning caveat.
 */

import { useMemo, useState } from 'react';

import { usePersistentState } from '@/hooks/usePersistentState';
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import {
  DEFAULT_WITHDRAWAL_RETURN,
  WITHDRAWAL_MAX_AGE,
  projectWithdrawal,
} from '@/domain/engines/withdrawal';
import { projectAssetsAtAge } from '@/domain/engines/retirement';
import { formatCurrency, formatNT, formatRatio } from '@/lib/format';
import { useProfile } from '@/features/personal/usePersonal';
import type { EmployeeFinancialProfile } from '@/domain/types';

interface Inputs {
  startingAssets: number | null;
  startAge: number | null;
  monthlyWithdrawal: number | null;
  expectedReturnPct: number | null;
}

/** Rejects a stored value whose shape no longer matches this form. */
function isInputs(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const keys: (keyof Inputs)[] = [
    'startingAssets',
    'startAge',
    'monthlyWithdrawal',
    'expectedReturnPct',
  ];
  return keys.every((key) => {
    const v = (value as Record<string, unknown>)[key];
    return v === null || typeof v === 'number';
  });
}

type Errors = Partial<Record<keyof Inputs, string>>;

function validate(inputs: Inputs): Errors {
  const errors: Errors = {};

  if (inputs.startingAssets === null) errors.startingAssets = '請輸入起始退休資產。';
  else if (inputs.startingAssets <= 0) errors.startingAssets = '起始退休資產須大於 0。';

  if (inputs.startAge === null) errors.startAge = '請輸入開始提領年齡。';
  else if (inputs.startAge < 45 || inputs.startAge >= WITHDRAWAL_MAX_AGE)
    errors.startAge = `開始提領年齡請介於 45 至 ${WITHDRAWAL_MAX_AGE - 1} 歲。`;

  if (inputs.monthlyWithdrawal === null) errors.monthlyWithdrawal = '請輸入每月提領金額。';
  else if (inputs.monthlyWithdrawal <= 0) errors.monthlyWithdrawal = '每月提領金額須大於 0。';

  if (inputs.expectedReturnPct === null) errors.expectedReturnPct = '請輸入預期年化報酬。';
  else if (inputs.expectedReturnPct < 0 || inputs.expectedReturnPct > 15)
    errors.expectedReturnPct = '預期年化報酬請介於 0% 至 15%。';

  return errors;
}

export function Withdrawal() {
  const { data: profile, status, error, reload } = useProfile();

  return (
    <SectionPage
      title="動態提領試算"
      description="推估退休後的資產可以支撐多久，以及每月提領金額的影響。"
      showFreshness
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入試算條件" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入試算條件" error={error} onRetry={reload} />
      ) : null}
      {profile ? <WithdrawalBody profile={profile} /> : null}
    </SectionPage>
  );
}

function WithdrawalBody({ profile }: { profile: EmployeeFinancialProfile }) {
  // Seeded from the projected balance at the target retirement age, so the two
  // calculators tell one continuous story rather than two unrelated ones.
  const projectedAtRetirement = Math.round(
    projectAssetsAtAge(profile, profile.targetRetirementAge),
  );

  const seeded: Inputs = {
    startingAssets: projectedAtRetirement,
    startAge: profile.targetRetirementAge,
    monthlyWithdrawal: 30000,
    expectedReturnPct: DEFAULT_WITHDRAWAL_RETURN * 100,
  };

  // See the note in RetirementProjection — both the edited and the applied
  // set are persisted so the chart never outlives the values that produced it.
  const [inputs, setInputs] = usePersistentState<Inputs>('withdrawal.inputs', seeded, isInputs);
  const [applied, setApplied] = usePersistentState<Inputs>('withdrawal.applied', seeded, isInputs);
  const [errors, setErrors] = useState<Errors>({});

  const set = (patch: Partial<Inputs>) => setInputs({ ...inputs, ...patch });

  const recalculate = () => {
    const found = validate(inputs);
    setErrors(found);
    if (Object.keys(found).length === 0) setApplied(inputs);
  };

  const result = useMemo(
    () =>
      projectWithdrawal({
        asset: applied.startingAssets ?? 0,
        age: applied.startAge ?? 65,
        monthly: applied.monthlyWithdrawal ?? 0,
        r: (applied.expectedReturnPct ?? 0) / 100,
      }),
    [applied],
  );

  const annualWithdrawal = (applied.monthlyWithdrawal ?? 0) * 12;
  const withdrawalRate =
    (applied.startingAssets ?? 0) > 0
      ? (annualWithdrawal / (applied.startingAssets ?? 1)) * 100
      : 0;
  const dirty = JSON.stringify(inputs) !== JSON.stringify(applied);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <Card>
        <h2 className="text-h3 text-ink">試算條件</h2>
        <p className="mt-1 text-small text-muted">
          起始金額預設為退休試算的推估結果，可自行調整。
        </p>

        <div className="mt-5 space-y-5">
          <Field label="起始退休資產" required error={errors.startingAssets}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.startingAssets}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                onChange={(startingAssets) => set({ startingAssets })}
              />
            )}
          </Field>

          <Field label="開始提領年齡" required error={errors.startAge}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.startAge}
                invalid={invalid}
                describedBy={describedBy}
                unit="歲"
                min={45}
                max={WITHDRAWAL_MAX_AGE - 1}
                onChange={(startAge) => set({ startAge })}
              />
            )}
          </Field>

          <Field label="每月提領" required error={errors.monthlyWithdrawal}>
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={inputs.monthlyWithdrawal}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                step={1000}
                onChange={(monthlyWithdrawal) => set({ monthlyWithdrawal })}
              />
            )}
          </Field>

          <Field
            label="預期年化報酬"
            required
            error={errors.expectedReturnPct}
            hint="退休後通常採較保守的配置，預設低於累積期的假設。"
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

          <div className="flex items-center gap-3">
            <Button onClick={recalculate}>重新試算</Button>
            {dirty ? <span className="text-small text-orange-600">條件已變更，尚未套用</span> : null}
          </div>
        </div>
      </Card>

      <div className="space-y-6">
        <Card>
          <h2 className="text-h3 text-ink">試算結果</h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-label text-muted">
                {result.sustainable ? '資產可支撐至' : '資產預估歸零年齡'}
              </dt>
              <dd
                className={`tnum mt-1 text-h1 ${result.sustainable ? 'text-green-600' : 'text-orange-600'}`}
              >
                {result.sustainable ? `${WITHDRAWAL_MAX_AGE} 歲以上` : `${result.depletionAge} 歲`}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted">可提領年數</dt>
              <dd className="tnum mt-1 text-h1 text-ink">{result.years} 年</dd>
            </div>
            <div>
              <dt className="text-label text-muted">年提領率</dt>
              <dd className="tnum mt-1 text-h1 text-ink">{formatRatio(withdrawalRate)}</dd>
              <p className="mt-1 text-small text-muted">
                年提領 {formatNT(annualWithdrawal)} ÷ 起始資產
              </p>
            </div>
          </dl>

          <div className="mt-5">
            {result.sustainable ? (
              <InlineAlert tone="info" title="依此假設資產可支撐至試算上限">
                在 {WITHDRAWAL_MAX_AGE} 歲前資產未歸零。此為估算值，實際結果會受市場波動與通膨影響。
              </InlineAlert>
            ) : (
              <InlineAlert tone="warning" title={`資產預估於 ${result.depletionAge} 歲用罄`}>
                若希望延長可支撐年數，可降低每月提領金額、延後開始提領年齡，或提高退休時的起始資產。
              </InlineAlert>
            )}
          </div>
        </Card>

        <ChartPanel
          title="資產餘額變化"
          description="每年年底的剩餘資產。提領金額固定，餘額同時受提領與報酬影響。"
          unit="新臺幣"
          period={`${applied.startAge} 歲 – ${result.depletionAge} 歲`}
        >
          <div style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.points} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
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
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), '剩餘資產']}
                />
                <Area
                  type="monotone"
                  dataKey="assets"
                  name="剩餘資產"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  fill={CHART_COLORS.primary}
                  fillOpacity={0.12}
                />
                {!result.sustainable ? (
                  <ReferenceLine
                    x={result.depletionAge}
                    stroke="var(--color-orange-600)"
                    strokeDasharray="4 4"
                    label={{
                      value: `${result.depletionAge} 歲歸零`,
                      position: 'insideTopRight',
                      fill: 'var(--color-orange-600)',
                      fontSize: 12,
                    }}
                  />
                ) : null}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartPanel>

        <Card>
          <h2 className="text-h3 text-ink">試算假設</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-body text-muted">
            <li>每月提領金額固定，未隨通膨調整。</li>
            <li>
              假設年化報酬 {formatRatio(applied.expectedReturnPct ?? 0)}，以每月複利計算，未扣除稅負與費用。
            </li>
            <li>試算上限為 {WITHDRAWAL_MAX_AGE} 歲；超過上限不再往後推估。</li>
            <li>
              本試算為退休提領的規劃估算，不是保證可提領金額，也不構成投資建議。實際可提領金額會隨市場表現、通膨與個人支出而改變。
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
