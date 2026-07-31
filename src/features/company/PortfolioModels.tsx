/**
 * L2 Portfolio models — 06_SCREEN_SPECS.md §L2 Portfolio models.
 * Read-only model details, risk assumptions, holdings/allocation, and an
 * RR3/RR4/RR5 comparison. No edit controls: DEV_10 makes models read-only
 * for L2, enforced here simply by never rendering one.
 */

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/states';
import { RISK_COLORS, ALLOCATION_COLORS } from '@/components/charts/theme';
import { usePortfolioModels } from '@/features/company/useCompany';
import { totalWeight } from '@/data/mock/models';
import { formatRatio } from '@/lib/format';
import type { PortfolioModel } from '@/domain/types';

export function PortfolioModels() {
  const { data, status, error, reload } = usePortfolioModels();

  return (
    <SectionPage title="投組模型" description="檢視公司員工可使用的風險模型（唯讀）。">
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入投組模型" /> : null}
      {status === 'error' ? <ErrorState title="無法載入投組模型" error={error} onRetry={reload} /> : null}
      {data ? <ModelsBody models={data} /> : null}
    </SectionPage>
  );
}

function ModelsBody({ models }: { models: PortfolioModel[] }) {
  return (
    <>
      {models.map((model) => (
        <Card key={model.id}>
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: RISK_COLORS[model.riskKey] }}
            />
            <div>
              <h2 className="text-h3 text-ink">{model.name}</h2>
              <p className="mt-1 text-small text-muted">{model.description}</p>
            </div>
          </div>

          <dl className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-label text-muted">長期預期年化報酬</dt>
              <dd className="tnum mt-1 text-h3 text-ink">{formatRatio(model.expectedReturnPct)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">年化波動度</dt>
              <dd className="tnum mt-1 text-h3 text-ink">{formatRatio(model.volatilityPct)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">標的數</dt>
              <dd className="tnum mt-1 text-h3 text-ink">{model.holdings.length}</dd>
            </div>
          </dl>

          <div className="mt-5">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
              {model.holdings.map((holding, index) => (
                <span
                  key={holding.code}
                  title={`${holding.name} ${formatRatio(holding.weightPct)}`}
                  style={{ width: `${holding.weightPct}%`, backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }}
                />
              ))}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-small">
                <thead>
                  <tr className="border-b border-line text-left text-label text-muted">
                    <th className="py-2 pr-3 font-semibold">代碼</th>
                    <th className="py-2 pr-3 font-semibold">標的名稱</th>
                    <th className="py-2 text-right font-semibold">配置比例</th>
                  </tr>
                </thead>
                <tbody>
                  {model.holdings.map((holding, index) => (
                    <tr key={holding.code} className="border-b border-line">
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-2 text-ink">
                          <span
                            aria-hidden
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }}
                          />
                          {holding.code}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-ink">{holding.name}</td>
                      <td className="tnum py-2 text-right text-ink">{formatRatio(holding.weightPct)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2 pr-3 font-semibold text-ink" colSpan={2}>
                      合計
                    </td>
                    <td className="tnum py-2 text-right font-semibold text-ink">{formatRatio(totalWeight(model))}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      ))}

      <Card>
        <h2 className="text-h3 text-ink">模型比較</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="py-2 pr-3 font-semibold">模型</th>
                <th className="py-2 pr-3 text-right font-semibold">長期預期報酬</th>
                <th className="py-2 pr-3 text-right font-semibold">年化波動度</th>
                <th className="py-2 text-right font-semibold">標的數</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model) => (
                <tr key={model.id} className="border-b border-line">
                  <td className="py-2 pr-3">
                    <span className="flex items-center gap-2 text-ink">
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: RISK_COLORS[model.riskKey] }}
                      />
                      {model.name}
                    </span>
                  </td>
                  <td className="tnum py-2 pr-3 text-right text-ink">{formatRatio(model.expectedReturnPct)}</td>
                  <td className="tnum py-2 pr-3 text-right text-ink">{formatRatio(model.volatilityPct)}</td>
                  <td className="tnum py-2 text-right text-ink">{model.holdings.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
