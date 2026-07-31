/**
 * L3 Portfolio overview — 06_SCREEN_SPECS.md §L3 Portfolio overview.
 * Current market value, allocation, contributions versus investment growth,
 * the matched model, and a plain-language explanation of what changed.
 */

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { Disclosure } from '@/components/ui/Disclosure';
import { ALLOCATION_COLORS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { MOCK_MODELS } from '@/data/mock/models';
import { formatCurrency, formatNT, formatPercent, formatRatio } from '@/lib/format';
import { useDataFreshness, usePortfolio, useProfile } from '@/features/personal/usePersonal';
import type { PersonalPortfolio } from '@/data/adapter';
import type { EmployeeFinancialProfile } from '@/domain/types';

const RISK_LABELS: Record<string, string> = {
  RR3: '保守型 (RR3)',
  RR4: '穩健型 (RR4)',
  RR5: '積極型 (RR5)',
};

export function PortfolioOverview() {
  const portfolio = usePortfolio();
  const profile = useProfile();
  const freshness = useDataFreshness();

  const loading = portfolio.status === 'loading' || profile.status === 'loading';
  const failed = portfolio.status === 'error' || profile.status === 'error';

  return (
    <SectionPage title="投資組合" description="目前市值、資產配置與投入組成。" showFreshness>
      {loading ? <LoadingSkeleton rows={6} label="載入投資組合" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入投資組合"
          error={portfolio.error ?? profile.error}
          onRetry={() => {
            portfolio.reload();
            profile.reload();
          }}
        />
      ) : null}
      {portfolio.data && profile.data ? (
        <OverviewBody
          portfolio={portfolio.data}
          profile={profile.data}
          asOf={freshness.data}
        />
      ) : null}
    </SectionPage>
  );
}

function OverviewBody({
  portfolio,
  profile,
  asOf,
}: {
  portfolio: PersonalPortfolio;
  profile: EmployeeFinancialProfile;
  asOf: string | null;
}) {
  const model = MOCK_MODELS.find((candidate) => candidate.riskKey === portfolio.riskKey);
  const growth = portfolio.marketValue - portfolio.cost;
  const growthPct = portfolio.cost > 0 ? (growth / portfolio.cost) * 100 : 0;

  const allocation = portfolio.positions.map((position, index) => ({
    name: position.name,
    code: position.code,
    value: position.marketValue,
    actualPct: (position.marketValue / portfolio.marketValue) * 100,
    targetPct: position.targetWeightPct,
    color: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length],
  }));

  const maxDrift = allocation.reduce(
    (worst, item) => Math.max(worst, Math.abs(item.actualPct - item.targetPct)),
    0,
  );

  return (
    <>
      <Card>
        <h2 className="text-label text-muted">目前市值</h2>
        <p className="tnum mt-2 text-display text-ink">{formatCurrency(portfolio.marketValue)}</p>
        <p className="mt-1 text-small text-muted">{formatNT(portfolio.marketValue)}</p>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-body">
          <span className="text-muted">
            投入本金 <span className="tnum text-ink">{formatCurrency(portfolio.cost)}</span>
          </span>
          <span aria-hidden className="text-muted">
            +
          </span>
          <span className="text-muted">
            投資成長{' '}
            <span className={`tnum font-semibold ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {growth >= 0 ? '+' : '−'}
              {formatCurrency(Math.abs(growth))}
            </span>
          </span>
          <span aria-hidden className="text-muted">
            =
          </span>
          <span className="text-muted">
            目前資產{' '}
            <span className="tnum font-semibold text-ink">{formatCurrency(portfolio.marketValue)}</span>
          </span>
        </div>
        <p className="mt-1 text-small text-muted">相對本金成長 {formatPercent(growthPct)}</p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-h3 text-ink">目前投資組合</h2>
            <p className="mt-1 text-small text-muted">
              依您的風險屬性配對，提撥金額會自動依此配置投入。
            </p>
          </div>
          <StatusBadge tone="info">{RISK_LABELS[portfolio.riskKey]}</StatusBadge>
        </div>

        {model ? (
          <dl className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-label text-muted">投組模型</dt>
              <dd className="mt-1 text-body text-ink">{model.name}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">模型長期預期年化報酬</dt>
              <dd className="tnum mt-1 text-body text-ink">
                {formatRatio(model.expectedReturnPct)}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted">模型年化波動度</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatRatio(model.volatilityPct)}</dd>
            </div>
          </dl>
        ) : null}

        <div className="mt-4">
          <Disclosure label="查看報酬假設差異">
            「模型長期預期年化報酬 {model ? formatRatio(model.expectedReturnPct) : '—'}」是這個投資組合的長期假設，
            與退休試算所使用的年化報酬假設 {formatRatio(profile.assumedAnnualReturnRate * 100)} 是兩個不同的數字：
            前者描述投組本身的長期特性，後者是您在試算頁面可自行調整的規劃參數。
          </Disclosure>
        </div>
      </Card>

      <ChartPanel
        title="資產配置"
        description="依標的市值計算的實際佔比，並與投組模型的目標配置對照。"
        unit="新臺幣"
        period={`截至 ${asOf ? asOf.slice(0, 10).replace(/-/g, '/') : '—'}`}
        asOf={asOf}
      >
        <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocation}
                  dataKey="value"
                  nameKey="code"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {allocation.map((entry) => (
                    <Cell key={entry.code} fill={entry.color} stroke="var(--color-surface)" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  formatter={(value, _name, item) => {
                    const amount = Number(value ?? 0);
                    const label =
                      (item?.payload as { name?: string } | undefined)?.name ?? '';
                    return [
                      `${formatCurrency(amount)}（${formatRatio(
                        (amount / portfolio.marketValue) * 100,
                      )}）`,
                      label,
                    ];
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={24}
                  formatter={(value: string) => (
                    <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-small">
              <thead>
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="py-2 pr-3 font-semibold">標的</th>
                  <th className="py-2 pr-3 text-right font-semibold">市值</th>
                  <th className="py-2 pr-3 text-right font-semibold">實際</th>
                  <th className="py-2 text-right font-semibold">目標</th>
                </tr>
              </thead>
              <tbody>
                {allocation.map((item) => (
                  <tr key={item.code} className="border-b border-line">
                    <td className="py-2 pr-3">
                      <span className="flex items-center gap-2 text-ink">
                        <span
                          aria-hidden
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.code}
                      </span>
                      <span className="mt-0.5 block text-muted">{item.name}</span>
                    </td>
                    <td className="tnum py-2 pr-3 text-right text-ink">
                      {formatCurrency(item.value)}
                    </td>
                    <td className="tnum py-2 pr-3 text-right text-ink">
                      {formatRatio(item.actualPct)}
                    </td>
                    <td className="tnum py-2 text-right text-muted">
                      {formatRatio(item.targetPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartPanel>

      <Card>
        <h2 className="text-h3 text-ink">這段期間發生了什麼</h2>
        <p className="mt-3 text-body text-muted">
          資產中 {formatNT(Math.abs(growth))} 來自{growth >= 0 ? '投資成長' : '投資虧損'}；實際配置與目標配置最大相差{' '}
          {formatRatio(maxDrift)}
          {maxDrift < 3 ? '，在 3% 的再平衡門檻內，暫時不需要調整。' : '，已超過 3% 的再平衡門檻，投研端會評估是否執行再平衡。'}
        </p>
      </Card>
    </>
  );
}
