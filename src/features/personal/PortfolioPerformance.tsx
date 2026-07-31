/**
 * L3 allocation and performance — 06_SCREEN_SPECS.md §L3 Portfolio overview
 * ("Performance over time", "Contributions versus investment growth",
 * "Time-range selector").
 */

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ChartPanel } from '@/components/charts/ChartPanel';
import {
  AXIS_PROPS,
  CHART_COLORS,
  GRID_PROPS,
  TOOLTIP_CONTENT_STYLE,
} from '@/components/charts/theme';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/states';
import { formatCurrency, formatNT, formatPercent } from '@/lib/format';
import { useDataFreshness, useProfile } from '@/features/personal/usePersonal';
import type { EmployeeFinancialProfile } from '@/domain/types';

const RANGES = [
  { key: '6m', label: '近 6 個月', months: 6 },
  { key: '1y', label: '近 12 個月', months: 12 },
  { key: 'all', label: '全部', months: Number.POSITIVE_INFINITY },
] as const;

type RangeKey = (typeof RANGES)[number]['key'];

export function PortfolioPerformance() {
  const { data: profile, status, error, reload } = useProfile();
  const freshness = useDataFreshness();

  return (
    <SectionPage
      title="配置與績效"
      description="期間績效走勢，以及提撥與投資成長的組成變化。"
      showFreshness
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入績效資料" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入績效資料" error={error} onRetry={reload} />
      ) : null}
      {profile ? <PerformanceBody profile={profile} asOf={freshness.data} /> : null}
    </SectionPage>
  );
}

function PerformanceBody({
  profile,
  asOf,
}: {
  profile: EmployeeFinancialProfile;
  asOf: string | null;
}) {
  const [range, setRange] = useState<RangeKey>('1y');
  const months = RANGES.find((candidate) => candidate.key === range)?.months ?? 12;

  const series = useMemo(() => {
    const history = profile.monthlyHistory;
    const sliced = Number.isFinite(months) ? history.slice(-Math.min(months, history.length)) : history;

    // Cumulative buckets are seeded from the opening balance of the window so
    // the three areas always sum to the total on screen.
    const opening = sliced[0];
    const openingContributions =
      opening.employerContribution + opening.employeeContribution;
    const openingGrowth = opening.investmentReturn;
    const openingBase = opening.totalAssets - openingContributions - openingGrowth;

    let employer = 0;
    let employee = 0;
    let growth = 0;

    return sliced.map((point) => {
      employer += point.employerContribution;
      employee += point.employeeContribution;
      growth += point.investmentReturn;
      return {
        month: point.month,
        total: point.totalAssets,
        base: openingBase,
        employer,
        employee,
        growth,
        monthlyReturn: point.investmentReturn,
      };
    });
  }, [profile.monthlyHistory, months]);

  const first = series[0];
  const last = series[series.length - 1];
  const change = last.total - first.total;
  const changePct = first.total > 0 ? (change / first.total) * 100 : 0;
  const period = `${first.month.replace('-', '/')} – ${last.month.replace('-', '/')}`;

  const contributionsInPeriod = last.employer + last.employee;
  const growthInPeriod = last.growth;
  const negativeMonths = series.filter((point) => point.monthlyReturn < 0);

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-h3 text-ink">期間變動</h2>
            <p className="mt-1 text-small text-muted">{period}</p>
          </div>
          <div
            role="group"
            aria-label="時間範圍"
            className="flex rounded-lg border border-line bg-surface p-1"
          >
            {RANGES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setRange(option.key)}
                aria-pressed={range === option.key}
                className={[
                  'rounded-md px-3 py-1.5 text-small transition-colors duration-200',
                  range === option.key
                    ? 'bg-blue-100 font-semibold text-blue-600'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <dl className="mt-5 grid gap-5 sm:grid-cols-4">
          <div>
            <dt className="text-label text-muted">期初資產</dt>
            <dd className="tnum mt-1 text-h3 text-ink">{formatNT(first.total)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">期末資產</dt>
            <dd className="tnum mt-1 text-h3 text-ink">{formatNT(last.total)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">期間增加</dt>
            <dd className="tnum mt-1 text-h3 text-ink">
              {change >= 0 ? '+' : '−'}
              {formatNT(Math.abs(change))}
            </dd>
          </div>
          <div>
            <dt className="text-label text-muted">相對期初</dt>
            <dd
              className={`tnum mt-1 text-h3 ${changePct >= 0 ? 'text-green-600' : 'text-red-600'}`}
            >
              {formatPercent(changePct)}
            </dd>
          </div>
        </dl>
      </Card>

      <ChartPanel
        title="資產成長走勢"
        description="每月結算後的帳戶總市值。"
        unit="新臺幣"
        period={period}
        asOf={asOf}
      >
        <div style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="month" {...AXIS_PROPS} />
              <YAxis
                {...AXIS_PROPS}
                width={72}
                tickFormatter={(value: number) => formatNT(value)}
              />
              <Tooltip
                contentStyle={TOOLTIP_CONTENT_STYLE}
                formatter={(value) => [formatCurrency(Number(value ?? 0)), '帳戶總市值']}
                labelFormatter={(label) => `${label} 月底`}
              />
              <Line
                type="monotone"
                dataKey="total"
                name="帳戶總市值"
                stroke={CHART_COLORS.primary}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      <ChartPanel
        title="提撥與投資成長的組成"
        description="期間內累計的雇主提撥、個人自提與投資成長，堆疊後即為資產增加的來源。"
        unit="新臺幣"
        period={period}
        asOf={asOf}
      >
        <div style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="month" {...AXIS_PROPS} />
              <YAxis
                {...AXIS_PROPS}
                width={72}
                tickFormatter={(value: number) => formatNT(value)}
              />
              <Tooltip
                contentStyle={TOOLTIP_CONTENT_STYLE}
                formatter={(value, name) => [formatCurrency(Number(value ?? 0)), String(name)]}
                labelFormatter={(label) => `${label} 月底`}
              />
              <Legend
                formatter={(value: string) => (
                  <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>{value}</span>
                )}
              />
              <Area
                type="monotone"
                dataKey="base"
                stackId="1"
                name="期初既有資產"
                stroke="var(--color-line)"
                fill="var(--color-subtle)"
              />
              <Area
                type="monotone"
                dataKey="employer"
                stackId="1"
                name="雇主提撥"
                stroke={CHART_COLORS.employer}
                fill={CHART_COLORS.employer}
                fillOpacity={0.85}
              />
              <Area
                type="monotone"
                dataKey="employee"
                stackId="1"
                name="個人自提"
                stroke={CHART_COLORS.employee}
                fill={CHART_COLORS.employee}
                fillOpacity={0.85}
              />
              <Area
                type="monotone"
                dataKey="growth"
                stackId="1"
                name="投資成長"
                stroke={CHART_COLORS.growth}
                fill={CHART_COLORS.growth}
                fillOpacity={0.85}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      <Card>
        <h2 className="text-h3 text-ink">這段期間的說明</h2>
        <ul className="mt-4 space-y-3 text-body text-muted">
          <li>
            期間內共投入 {formatNT(contributionsInPeriod)}（雇主 {formatNT(last.employer)}、個人{' '}
            {formatNT(last.employee)}），投資{growthInPeriod >= 0 ? '成長' : '虧損'}{' '}
            {formatNT(Math.abs(growthInPeriod))}。
          </li>
          <li>
            資產增加的主要來源是持續提撥，而非短期市場波動；這是長期退休準備的正常結構。
          </li>
          <li>
            {negativeMonths.length === 0
              ? '期間內每個月的投資報酬皆為正值。'
              : `期間內有 ${negativeMonths.length} 個月投資報酬為負（${negativeMonths
                  .map((point) => point.month)
                  .join('、')}），但提撥金額持續投入，帳戶總額仍維持成長。`}
          </li>
        </ul>
      </Card>
    </>
  );
}
