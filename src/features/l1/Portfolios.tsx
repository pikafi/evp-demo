/**
 * L1 Portfolios — 06_SCREEN_SPECS.md §L1 Portfolio model library / Advice
 * calculator / comparison. The model editor (net-new work) lives in its own
 * file; the advice calculator reuses `features/company/Advice.tsx` with an
 * organization picker instead of duplicating the three-stage workflow.
 */

import { Link } from 'react-router-dom';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ALLOCATION_COLORS, RISK_COLORS } from '@/components/charts/theme';
import { Advice } from '@/features/company/Advice';
import { useOrganizations, usePortfolioModels } from '@/features/company/useCompany';
import { totalWeight } from '@/data/mock/models';
import { formatRatio, formatTimestamp } from '@/lib/format';
import type { PortfolioModel } from '@/domain/types';

/* ============================================================
   Model library
   ============================================================ */

export function PortfolioLibrary() {
  const { data, status, error, reload } = usePortfolioModels();

  return (
    <SectionPage
      title="投組模型庫"
      description="管理保守型 RR3、穩健型 RR4 與積極型 RR5 模型。"
      action={<ButtonLink to="/l1/portfolios/models/new">建立模型</ButtonLink>}
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入投組模型" /> : null}
      {status === 'error' ? <ErrorState title="無法載入投組模型" error={error} onRetry={reload} /> : null}
      {data ? <LibraryBody models={data} /> : null}
    </SectionPage>
  );
}

function LibraryBody({ models }: { models: PortfolioModel[] }) {
  return (
    <div className="space-y-6">
      <Card padding="none">
        <div className="divide-y divide-line">
          {models.map((model) => {
            const total = totalWeight(model);
            const valid = Math.abs(total - 100) <= 0.001;
            return (
              <div key={model.id} className="grid gap-4 p-6 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center sm:gap-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: RISK_COLORS[model.riskKey] }} />
                    <h3 className="text-body font-semibold text-ink">{model.name}</h3>
                    <StatusBadge tone={model.status === 'published' ? 'success' : model.status === 'draft' ? 'attention' : 'inactive'}>
                      {model.status === 'published' ? '已發佈' : model.status === 'draft' ? '草稿' : '已下架'}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-small text-muted">{model.description}</p>
                  <div className="mt-3 flex h-2 w-full max-w-xs overflow-hidden rounded-full bg-subtle">
                    {model.holdings.map((holding, index) => (
                      <span
                        key={holding.code}
                        title={`${holding.name} ${formatRatio(holding.weightPct)}`}
                        style={{ width: `${holding.weightPct}%`, backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }}
                      />
                    ))}
                  </div>
                </div>
                <div className="sm:text-right">
                  <p className="text-label text-muted">波動容忍度</p>
                  <p className="tnum text-body text-ink">{formatRatio(model.volatilityPct)}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-label text-muted">目標報酬</p>
                  <p className="tnum text-body text-ink">{formatRatio(model.expectedReturnPct)}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-label text-muted">配置合計</p>
                  <p className={`tnum text-body ${valid ? 'text-ink' : 'text-red-600'}`}>{formatRatio(total)}</p>
                </div>
                <div className="sm:text-right">
                  <Link to={`/l1/portfolios/models/${model.id}`} className="text-small text-blue-600 hover:underline">
                    開啟編輯器
                  </Link>
                  {model.updatedAt ? (
                    <p className="mt-1 text-small text-muted">{formatTimestamp(model.updatedAt)}</p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div>
        <ButtonLink to="/l1/portfolios/comparison" variant="secondary">
          比較模型
        </ButtonLink>
      </div>
    </div>
  );
}

/* ============================================================
   Comparison
   ============================================================ */

export function PortfolioComparison() {
  const { data, status, error, reload } = usePortfolioModels();

  return (
    <SectionPage title="配置比較" description="並列比較各風險模型的標的配置與風險假設。">
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入投組模型" /> : null}
      {status === 'error' ? <ErrorState title="無法載入投組模型" error={error} onRetry={reload} /> : null}
      {data ? <ComparisonBody models={data} /> : null}
    </SectionPage>
  );
}

function ComparisonBody({ models }: { models: PortfolioModel[] }) {
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-h3 text-ink">風險假設與預期報酬</h2>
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
                      <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: RISK_COLORS[model.riskKey] }} />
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

      <Card>
        <h2 className="text-h3 text-ink">標的配置對照</h2>
        <div className="mt-4 space-y-5">
          {models.map((model) => (
            <div key={model.id}>
              <p className="text-small font-medium text-ink">{model.name}</p>
              <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-subtle">
                {model.holdings.map((holding, index) => (
                  <span
                    key={holding.code}
                    title={`${holding.name} ${formatRatio(holding.weightPct)}`}
                    style={{ width: `${holding.weightPct}%`, backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-small text-muted">
                {model.holdings.map((h) => `${h.code} ${formatRatio(h.weightPct)}`).join('．')}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   Advice calculator — reuses features/company/Advice.tsx
   ============================================================ */

export function L1Advice() {
  const { data, status, error, reload } = useOrganizations();

  if (status === 'loading') return <LoadingSkeleton rows={6} label="載入機構列表" />;
  if (status === 'error' || !data) return <ErrorState title="無法載入機構列表" error={error} onRetry={reload} />;
  if (data.length === 0) {
    return (
      <ErrorState
        title="尚未建立任何機構"
        description="請先於「機構」新增至少一個客戶機構，才能執行投組建議試算。"
      />
    );
  }
  return <Advice organizations={data} basePath="/l1" />;
}
