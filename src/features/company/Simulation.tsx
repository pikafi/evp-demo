/**
 * L2 market simulation — 06_SCREEN_SPECS.md §L1 Simulation, reused for L2,
 * scoped to the single company. Reproducible by seed; 「重跑」 draws a new one.
 */

import { useMemo, useState } from 'react';
import {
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
import { Button } from '@/components/ui/Button';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { ALLOCATION_COLORS, AXIS_PROPS, GRID_PROPS, RISK_COLORS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { useEmployees, useOrganization, usePortfolioModels } from '@/features/company/useCompany';
import { buildSimulationRun } from '@/domain/engines/simulation';
import type { OrganizationRiskMix } from '@/domain/engines/simulation';
import { formatCurrency, formatNT, formatPercent } from '@/lib/format';
import type { Employee, Organization, PortfolioModel } from '@/domain/types';

const RISK_LABELS: Record<string, string> = { RR3: '保守型 (RR3)', RR4: '穩健型 (RR4)', RR5: '積極型 (RR5)' };

interface SimulationProps {
  /** When provided (L1), the simulation spans every organization instead of the signed-in company. */
  organizations?: Organization[];
}

export function Simulation({ organizations }: SimulationProps) {
  return organizations ? (
    <MultiOrgSimulation organizations={organizations} />
  ) : (
    <SingleOrgSimulation />
  );
}

function SingleOrgSimulation() {
  const organization = useOrganization();
  const employees = useEmployees();
  const models = usePortfolioModels();

  const loading = organization.status === 'loading' || employees.status === 'loading' || models.status === 'loading';
  const failed = organization.status === 'error' || employees.status === 'error' || models.status === 'error';

  return (
    <SectionPage title="市場模擬（一週）" description="以公司範圍檢視一週行情模擬結果。" showFreshness>
      {loading ? <LoadingSkeleton rows={8} label="載入模擬資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入模擬資料"
          error={organization.error ?? employees.error ?? models.error}
          onRetry={() => {
            organization.reload();
            employees.reload();
            models.reload();
          }}
        />
      ) : null}
      {organization.data && employees.data && models.data ? (
        <SimulationBody organizations={[organization.data]} employees={employees.data} models={models.data} />
      ) : null}
    </SectionPage>
  );
}

function MultiOrgSimulation({ organizations }: { organizations: Organization[] }) {
  const employees = useEmployees();
  const models = usePortfolioModels();

  const loading = employees.status === 'loading' || models.status === 'loading';
  const failed = employees.status === 'error' || models.status === 'error';

  return (
    <SectionPage title="市場模擬（一週）" description="以可重現的種子模擬一週行情，檢視全平台模型與機構的損益影響。" showFreshness>
      {loading ? <LoadingSkeleton rows={8} label="載入模擬資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入模擬資料"
          error={employees.error ?? models.error}
          onRetry={() => {
            employees.reload();
            models.reload();
          }}
        />
      ) : null}
      {employees.data && models.data ? (
        <SimulationBody organizations={organizations} employees={employees.data} models={models.data} />
      ) : null}
    </SectionPage>
  );
}

function SimulationBody({
  organizations,
  employees,
  models,
}: {
  organizations: Organization[];
  employees: Employee[];
  models: PortfolioModel[];
}) {
  const [seed, setSeed] = useState(20260701);
  const [highlightModel, setHighlightModel] = useState<string | null>(null);
  const [highlightOrg, setHighlightOrg] = useState<string | null>(null);

  const riskMixes: OrganizationRiskMix[] = useMemo(
    () =>
      organizations.map((org) => {
        const totals: Partial<Record<string, number>> = {};
        let grand = 0;
        employees
          .filter((e) => e.organizationId === org.id && e.marketValue > 0)
          .forEach((e) => {
            totals[e.riskKey] = (totals[e.riskKey] ?? 0) + e.marketValue;
            grand += e.marketValue;
          });
        const mix: OrganizationRiskMix['mix'] = {};
        (Object.keys(totals) as Array<keyof typeof totals>).forEach((key) => {
          mix[key as 'RR3' | 'RR4' | 'RR5'] = grand > 0 ? (totals[key] ?? 0) / grand : 0;
        });
        return { organizationId: org.id, mix };
      }),
    [employees, organizations],
  );

  const run = useMemo(
    () => buildSimulationRun({ seed, models, organizations, riskMixes, employees }),
    [seed, models, organizations, riskMixes, employees],
  );

  const modelChartData = useMemo(() => {
    const length = run.days.length + 1;
    return Array.from({ length }, (_, t) => {
      const point: Record<string, number | string> = {
        label: t === 0 ? '期初' : run.days[t - 1].label,
      };
      run.modelResults.forEach((m) => {
        point[m.modelId] = m.index[t];
      });
      return point;
    });
  }, [run]);

  const orgChartData = useMemo(
    () =>
      Array.from({ length: run.days.length + 1 }, (_, t) => {
        const point: Record<string, number | string> = { label: t === 0 ? '期初' : run.days[t - 1].label };
        run.organizationSeries.forEach((series) => {
          point[series.organizationId] = series.points[t];
        });
        return point;
      }),
    [run],
  );
  const organizationColor = (organizationId: string) => {
    const index = organizations.findIndex((org) => org.id === organizationId);
    return ALLOCATION_COLORS[index % ALLOCATION_COLORS.length];
  };

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-h3 text-ink">{run.weekLabel}（{run.days.length} 個交易日）</h2>
            <p className="mt-1 text-small text-muted">
              週末非交易日不納入模擬；種子 {run.seed} 可重現此次結果。
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => setSeed(Math.floor(Math.random() * 1_000_000_000))}
          >
            🎲 重跑
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <h3 className="text-label text-muted">目前總資產</h3>
          <p className="tnum mt-2 text-h2 text-ink">{formatCurrency(run.summary.totalAumAfter)}</p>
          <p className="mt-1 text-small text-muted">
            {run.summary.totalAumAfter >= run.summary.totalAumBefore ? (
              <span className="text-green-600">
                {formatPercent(((run.summary.totalAumAfter - run.summary.totalAumBefore) / run.summary.totalAumBefore) * 100)}
              </span>
            ) : (
              <span className="text-red-600">
                {formatPercent(((run.summary.totalAumAfter - run.summary.totalAumBefore) / run.summary.totalAumBefore) * 100)}
              </span>
            )}{' '}
            本週
          </p>
        </Card>
        <Card>
          <h3 className="text-label text-muted">最佳模型</h3>
          <p className="mt-2 text-h3 text-ink">{run.summary.bestModel.name}</p>
          <p className="tnum mt-1 text-body text-green-600">{formatPercent(run.summary.bestModel.returnPct)}</p>
        </Card>
        <Card>
          <h3 className="text-label text-muted">最差模型</h3>
          <p className="mt-2 text-h3 text-ink">{run.summary.worstModel.name}</p>
          <p className="tnum mt-1 text-body text-red-600">{formatPercent(run.summary.worstModel.returnPct)}</p>
        </Card>
        <Card>
          <h3 className="text-label text-muted">單日最大漲幅</h3>
          <p className="mt-2 text-h3 text-ink">{run.summary.maxGain.code}</p>
          <p className="tnum mt-1 text-body text-green-600">
            {run.summary.maxGain.date}．{formatPercent(run.summary.maxGain.returnPct)}
          </p>
        </Card>
      </div>

      <ChartPanel
        title="模型指數化績效"
        description="以期初為 100 的指數化走勢；點選圖例可強調單一模型。"
        unit="指數（期初=100）"
        period={run.weekLabel}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {models.map((model) => (
            <button
              key={model.id}
              type="button"
              onClick={() => setHighlightModel(highlightModel === model.id ? null : model.id)}
              className={[
                'flex items-center gap-1.5 rounded-full border px-3 py-1 text-small transition-colors duration-200',
                highlightModel === model.id ? 'border-blue-600 bg-blue-100 text-blue-600' : 'border-line text-muted hover:text-ink',
              ].join(' ')}
            >
              <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: RISK_COLORS[model.riskKey] }} />
              {model.name}
            </button>
          ))}
        </div>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={modelChartData} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="label" {...AXIS_PROPS} />
              <YAxis {...AXIS_PROPS} width={56} domain={['auto', 'auto']} />
              <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} formatter={(value) => (typeof value === 'number' ? value.toFixed(2) : value)} />
              <Legend formatter={(value: string) => <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>{value}</span>} />
              {models.map((model) => (
                <Line
                  key={model.id}
                  type="monotone"
                  dataKey={model.id}
                  name={model.name}
                  stroke={RISK_COLORS[model.riskKey]}
                  strokeWidth={highlightModel === null || highlightModel === model.id ? 2 : 1}
                  strokeOpacity={highlightModel === null || highlightModel === model.id ? 1 : 0.25}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      <Card padding="none">
        <div className="p-6 pb-0">
          <h2 className="text-h3 text-ink">每日報酬矩陣</h2>
          <p className="mt-1 text-small text-muted">各標的每日報酬率（紅漲綠跌）。</p>
        </div>
        <div className="mt-4 overflow-x-auto p-6 pt-0">
          <table className="w-full min-w-[720px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="py-2 pr-3 font-semibold">標的</th>
                {run.days.map((day) => (
                  <th key={day.label} className="py-2 pr-3 text-right font-semibold">
                    {day.label}（{day.weekday}）
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {run.dailyReturns.map((asset) => (
                <tr key={asset.code} className="border-b border-line">
                  <td className="py-2 pr-3 text-ink">
                    {asset.code}
                    <span className="ml-1.5 text-muted">{asset.name}</span>
                  </td>
                  {asset.returns.map((ret, index) => (
                    <td
                      key={index}
                      className={`tnum py-2 pr-3 text-right ${ret >= 0 ? 'text-red-600' : 'text-green-600'}`}
                    >
                      {formatPercent(ret * 100)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {run.organizationSeries.length > 0 ? (
        <ChartPanel
          title="機構資產趨勢"
          description={
            organizations.length === 1
              ? `${organizations[0].name} 依風險模型加權後的資產走勢。`
              : '各機構依風險模型加權後的資產走勢；點選圖例可強調單一機構。'
          }
          unit="新臺幣"
          period={run.weekLabel}
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={orgChartData} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="label" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} width={72} tickFormatter={(v: number) => formatNT(v)} />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0)),
                    organizations.find((org) => org.id === name)?.name ?? String(name),
                  ]}
                />
                {organizations.length > 1 ? (
                  <Legend
                    formatter={(value: string) => (
                      <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>
                        {organizations.find((org) => org.id === value)?.name ?? value}
                      </span>
                    )}
                  />
                ) : null}
                {organizations.map((org) => (
                  <Line
                    key={org.id}
                    type="monotone"
                    dataKey={org.id}
                    name={org.id}
                    stroke={organizationColor(org.id)}
                    strokeWidth={highlightOrg === null || highlightOrg === org.id ? 2 : 1}
                    strokeOpacity={highlightOrg === null || highlightOrg === org.id ? 1 : 0.25}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {organizations.length > 1 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {organizations.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => setHighlightOrg(highlightOrg === org.id ? null : org.id)}
                  className={[
                    'flex items-center gap-1.5 rounded-full border px-3 py-1 text-small transition-colors duration-200',
                    highlightOrg === org.id ? 'border-blue-600 bg-blue-100 text-blue-600' : 'border-line text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: organizationColor(org.id) }} />
                  {org.name}
                </button>
              ))}
            </div>
          ) : null}
        </ChartPanel>
      ) : null}

      <Card padding="none">
        <div className="p-6 pb-0">
          <h2 className="text-h3 text-ink">員工市值變動</h2>
        </div>
        <div className="mt-4 overflow-x-auto p-6 pt-0">
          <table className="w-full min-w-[560px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="py-2 pr-3 font-semibold">員工</th>
                {organizations.length > 1 ? <th className="py-2 pr-3 font-semibold">機構</th> : null}
                <th className="py-2 pr-3 font-semibold">風險屬性</th>
                <th className="py-2 pr-3 text-right font-semibold">模擬前</th>
                <th className="py-2 pr-3 text-right font-semibold">模擬後</th>
                <th className="py-2 text-right font-semibold">變動</th>
              </tr>
            </thead>
            <tbody>
              {run.employeeImpacts.map((impact) => (
                <tr key={impact.employeeId} className="border-b border-line">
                  <td className="py-2 pr-3 text-ink">{impact.employeeLabel}</td>
                  {organizations.length > 1 ? (
                    <td className="py-2 pr-3 text-ink">
                      {organizations.find((org) => org.id === employees.find((e) => e.id === impact.employeeId)?.organizationId)
                        ?.name ?? '—'}
                    </td>
                  ) : null}
                  <td className="py-2 pr-3 text-ink">{RISK_LABELS[impact.riskKey]}</td>
                  <td className="tnum py-2 pr-3 text-right text-ink">{formatCurrency(impact.valueBefore)}</td>
                  <td className="tnum py-2 pr-3 text-right text-ink">{formatCurrency(impact.valueAfter)}</td>
                  <td className={`tnum py-2 text-right ${impact.changeAmount >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                    <StatusBadge tone={impact.changeAmount >= 0 ? 'critical' : 'success'}>
                      {formatPercent(impact.changePct)}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {run.employeeImpacts.length === 0 ? (
            <p className="py-6 text-center text-small text-muted">目前沒有市值大於 0 的員工帳戶。</p>
          ) : null}
        </div>
      </Card>

      <InlineAlert tone="info">
        漲跌顏色依台股慣例採紅漲綠跌。模擬結果為隨機情境展示，非實際市場預測。
      </InlineAlert>
    </>
  );
}
