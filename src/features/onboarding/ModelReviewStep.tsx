/**
 * Portfolio model review — 05_ONBOARDING.md §L1 step 3 and §L2 step 4.
 *
 * One implementation for both roles: L1 configures the library from the
 * R3/R4/R5 templates, L2 confirms which of them are available to employees and
 * sees them read-only (DEV_10 makes models read-only for L2). Each model's
 * allocation is validated at exactly 100%.
 *
 * The allocation bar is laid out from the holding weights, not from fixed
 * coordinates, per 09_CHART_AND_DATA_REQUIREMENTS.md.
 */

import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Field';
import { InlineAlert, StatusBadge } from '@/components/feedback/states';
import { totalWeight } from '@/data/mock/models';
import { formatRatio } from '@/lib/format';
import type { PortfolioModel, RiskKey } from '@/domain/types';

/** Consistent series colors reused by every allocation visual. */
const SEGMENT_COLORS = [
  'var(--color-blue-600)',
  'var(--color-green-600)',
  'var(--color-orange-600)',
  'var(--color-navy-900)',
  'var(--color-red-600)',
];

const RISK_TOKEN: Record<RiskKey, string> = {
  RR3: 'var(--color-rr3)',
  RR4: 'var(--color-rr4)',
  RR5: 'var(--color-rr5)',
};

interface ModelReviewStepProps {
  models: PortfolioModel[];
  selectedIds: string[];
  onSelectionChange: (next: string[]) => void;
  acknowledged: boolean;
  onAcknowledgedChange: (next: boolean) => void;
  /** L1 may edit the library; L2 confirms availability only. */
  editable: boolean;
  acknowledgeLabel: string;
  errors: Record<string, string>;
}

export function ModelReviewStep({
  models,
  selectedIds,
  onSelectionChange,
  acknowledged,
  onAcknowledgedChange,
  editable,
  acknowledgeLabel,
  errors,
}: ModelReviewStepProps) {
  const toggle = (modelId: string) => {
    onSelectionChange(
      selectedIds.includes(modelId)
        ? selectedIds.filter((id) => id !== modelId)
        : [...selectedIds, modelId],
    );
  };

  const invalidModels = models.filter((model) => Math.abs(totalWeight(model) - 100) > 0.001);

  return (
    <>
      {invalidModels.length > 0 ? (
        <InlineAlert tone="error" title="配置比例不正確">
          {invalidModels.map((model) => `${model.name} 合計 ${formatRatio(totalWeight(model))}`).join('；')}
          。配置合計須為 100%，請於投組模型管理中修正後再發佈。
        </InlineAlert>
      ) : null}

      {!editable ? (
        <InlineAlert tone="info">
          依權限設定，公司端對投組模型為唯讀檢視。模型內容由投研端維護，您可以在此確認開放給員工的模型範圍。
        </InlineAlert>
      ) : (
        <InlineAlert tone="info">
          三個模型已依範本建立。您可以現在確認，或稍後於「投資組合 → 模型庫」調整風險假設與標的配置。
        </InlineAlert>
      )}

      {models.map((model) => {
        const total = totalWeight(model);
        const valid = Math.abs(total - 100) <= 0.001;
        const selected = selectedIds.includes(model.id);

        return (
          <Card key={model.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: RISK_TOKEN[model.riskKey] }}
                />
                <div>
                  <h3 className="text-h3 text-ink">{model.name}</h3>
                  <p className="mt-1 text-small text-muted">{model.description}</p>
                </div>
              </div>
              <StatusBadge tone={valid ? 'success' : 'critical'}>
                配置合計 {formatRatio(total)}
              </StatusBadge>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-label text-muted">預期年化報酬</dt>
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
            <p className="mt-2 text-small text-muted">
              預期報酬與波動度為模型假設值，非保證報酬。
            </p>

            <div className="mt-5">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
                {model.holdings.map((holding, index) => (
                  <span
                    key={holding.code}
                    title={`${holding.name} ${formatRatio(holding.weightPct)}`}
                    style={{
                      width: `${holding.weightPct}%`,
                      backgroundColor: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
                    }}
                  />
                ))}
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-small">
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
                              style={{
                                backgroundColor: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
                              }}
                            />
                            {holding.code}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-ink">{holding.name}</td>
                        <td className="tnum py-2 text-right text-ink">
                          {formatRatio(holding.weightPct)}
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-ink" colSpan={2}>
                        合計
                      </td>
                      <td
                        className={`tnum py-2 text-right font-semibold ${
                          valid ? 'text-ink' : 'text-red-600'
                        }`}
                      >
                        {formatRatio(total)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <Checkbox
                checked={selected}
                onChange={() => toggle(model.id)}
                label={
                  <span>
                    開放此模型給員工
                    <span className="mt-0.5 block text-small text-muted">
                      未開放的模型不會出現在員工的風險屬性配對結果中。
                    </span>
                  </span>
                }
              />
            </div>
          </Card>
        );
      })}

      {errors.availableModelIds ? (
        <InlineAlert tone="error">{errors.availableModelIds}</InlineAlert>
      ) : null}

      <Card>
        <Checkbox
          checked={acknowledged}
          onChange={onAcknowledgedChange}
          label={acknowledgeLabel}
          error={errors.acknowledged}
        />
      </Card>
    </>
  );
}
