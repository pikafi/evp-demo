/**
 * L1 Portfolio model editor — 06_SCREEN_SPECS.md §L1 Portfolio model editor.
 *
 * Net-new work: no L2/L3 screen edits a model. `ModelReviewStep`
 * (`features/onboarding/ModelReviewStep.tsx`) only lets L1 onboarding toggle
 * which of the three template models are open to employees — it never edits
 * holdings, so the allocation-sum validation and publish gating here are
 * genuinely new, not ported from onboarding.
 */

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, NumberInput, SelectInput, TextInput } from '@/components/ui/Field';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ALLOCATION_COLORS } from '@/components/charts/theme';
import { useSession } from '@/auth/RoleContext';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { usePortfolioModels } from '@/features/company/useCompany';
import { formatRatio } from '@/lib/format';
import type { Holding, PortfolioModel, RiskKey } from '@/domain/types';

const RISK_OPTIONS: { value: RiskKey; label: string }[] = [
  { value: 'RR3', label: '保守型 (RR3)' },
  { value: 'RR4', label: '穩健型 (RR4)' },
  { value: 'RR5', label: '積極型 (RR5)' },
];

function blankModel(id: string): PortfolioModel {
  return {
    id,
    riskKey: 'RR4',
    name: '',
    description: '',
    expectedReturnPct: 6,
    volatilityPct: 8,
    holdings: [],
    status: 'draft',
  };
}

export function PortfolioModelEditor() {
  const { modelId = '' } = useParams();
  const { data, status, error, reload } = usePortfolioModels();
  const [newId] = useState(() => `MODEL-${Date.now()}`);

  return (
    <SectionPage
      title="模型編輯器"
      description="設定模型的風險假設與標的配置。"
      hideTabs
      breadcrumbs={[{ label: '投資組合', to: '/l1/portfolios' }, { label: '模型編輯器' }]}
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入模型資料" /> : null}
      {status === 'error' ? <ErrorState title="無法載入模型資料" error={error} onRetry={reload} /> : null}
      {data ? (
        <EditorBody
          initial={modelId === 'new' ? blankModel(newId) : (data.find((m) => m.id === modelId) ?? blankModel(newId))}
          isNew={modelId === 'new'}
        />
      ) : null}
    </SectionPage>
  );
}

function EditorBody({ initial, isNew }: { initial: PortfolioModel; isNew: boolean }) {
  const { adapter, can } = useSession();
  const canEdit = can('models.edit');
  // 02_FEATURES.md §L1 Portfolio model management requires holdings to be
  // removed *with confirmation* — removing one silently changes an allocation
  // the user then has to notice is no longer 100%.
  const [confirmRemove, setConfirmRemove] = useState<Holding | null>(null);
  const navigate = useNavigate();

  const [draft, setDraft] = useState<PortfolioModel>(initial);
  const [savedSnapshot, setSavedSnapshot] = useState<PortfolioModel>(initial);
  const [newHolding, setNewHolding] = useState<{ code: string; name: string; weightPct: number | null }>({
    code: '',
    name: '',
    weightPct: null,
  });
  const [holdingError, setHoldingError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const total = draft.holdings.reduce((sum, h) => sum + h.weightPct, 0);
  const validTotal = Math.abs(total - 100) <= 0.001;
  const dirty = JSON.stringify(draft) !== JSON.stringify(savedSnapshot);

  const removeHolding = (code: string) => {
    setDraft((prev) => ({ ...prev, holdings: prev.holdings.filter((h) => h.code !== code) }));
  };

  const addHolding = () => {
    if (!newHolding.code.trim() || !newHolding.name.trim() || !newHolding.weightPct) {
      setHoldingError('代碼、名稱與配置比例皆為必填。');
      return;
    }
    if (draft.holdings.some((h) => h.code === newHolding.code.trim())) {
      setHoldingError(`代碼 ${newHolding.code.trim()} 已存在於此模型。`);
      return;
    }
    setHoldingError(null);
    const holding: Holding = {
      code: newHolding.code.trim(),
      name: newHolding.name.trim(),
      weightPct: newHolding.weightPct,
    };
    setDraft((prev) => ({ ...prev, holdings: [...prev.holdings, holding] }));
    setNewHolding({ code: '', name: '', weightPct: null });
  };

  const save = async (nextStatus: PortfolioModel['status']) => {
    if (!draft.name.trim()) {
      setNameError('請輸入模型名稱。');
      return;
    }
    if (nextStatus === 'published' && !validTotal) return;

    setNameError(null);
    setSaving(true);
    setSaveError(null);
    setSavedMessage(null);
    try {
      const toSave: PortfolioModel = {
        ...draft,
        status: nextStatus,
        updatedAt: new Date().toISOString().slice(0, 19),
      };
      const saved = await adapter.savePortfolioModel(toSave);
      setDraft(saved);
      setSavedSnapshot(saved);
      if (nextStatus === 'published') {
        navigate('/l1/portfolios');
      } else {
        setSavedMessage('草稿已儲存。');
      }
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : '儲存失敗。');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {dirty ? <InlineAlert tone="warning">您有未儲存的變更，請記得儲存草稿或發佈。</InlineAlert> : null}
      {savedMessage ? <InlineAlert tone="success">{savedMessage}</InlineAlert> : null}
      {saveError ? <InlineAlert tone="error">{saveError}</InlineAlert> : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3 text-ink">模型基本資料</h2>
          <StatusBadge tone={draft.status === 'published' ? 'success' : draft.status === 'draft' ? 'attention' : 'inactive'}>
            {draft.status === 'published' ? '已發佈' : draft.status === 'draft' ? '草稿' : '已下架'}
          </StatusBadge>
        </div>
        <div className="mt-4 space-y-5">
          <FormGrid>
            <Field label="模型名稱" required error={nameError ?? undefined}>
              {({ id, invalid, describedBy }) => (
                <TextInput id={id} value={draft.name} invalid={invalid} describedBy={describedBy} onChange={(name) => setDraft({ ...draft, name })} />
              )}
            </Field>
            <Field label="風險屬性" required>
              {({ id }) => (
                <SelectInput id={id} value={draft.riskKey} onChange={(riskKey) => setDraft({ ...draft, riskKey })} options={RISK_OPTIONS} />
              )}
            </Field>
            <Field label="說明" hint="一句話描述此模型的投資目的。">
              {({ id }) => (
                <TextInput id={id} value={draft.description} onChange={(description) => setDraft({ ...draft, description })} />
              )}
            </Field>
          </FormGrid>

          <FormGrid>
            <Field label="目標報酬（長期預期年化）" required hint="模型假設值，非保證報酬。">
              {({ id }) => (
                <NumberInput
                  id={id}
                  value={draft.expectedReturnPct}
                  onChange={(v) => setDraft({ ...draft, expectedReturnPct: v ?? 0 })}
                  unit="%"
                  min={0}
                  max={100}
                  step={0.5}
                />
              )}
            </Field>
            <Field label="波動容忍度（年化波動度）" required>
              {({ id }) => (
                <NumberInput
                  id={id}
                  value={draft.volatilityPct}
                  onChange={(v) => setDraft({ ...draft, volatilityPct: v ?? 0 })}
                  unit="%"
                  min={0}
                  max={100}
                  step={0.5}
                />
              )}
            </Field>
          </FormGrid>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3 text-ink">持有標的</h2>
          <p className={`tnum text-body font-semibold ${validTotal ? 'text-ink' : 'text-red-600'}`}>
            配置合計 {formatRatio(total)}
          </p>
        </div>

        {!validTotal ? (
          <div className="mt-3">
            <InlineAlert tone="error">配置合計須為 100% 才能發佈；目前為 {formatRatio(total)}。</InlineAlert>
          </div>
        ) : null}

        {draft.holdings.length > 0 ? (
          <div className="mt-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
              {draft.holdings.map((holding, index) => (
                <span
                  key={holding.code}
                  title={`${holding.name} ${formatRatio(holding.weightPct)}`}
                  style={{ width: `${Math.max(holding.weightPct, 0)}%`, backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="py-2 pr-3 font-semibold">代碼</th>
                <th className="py-2 pr-3 font-semibold">標的名稱</th>
                <th className="py-2 pr-3 text-right font-semibold">配置比例</th>
                <th className="py-2 font-semibold">操作</th>
              </tr>
            </thead>
            <tbody>
              {draft.holdings.map((holding, index) => (
                <tr key={holding.code} className="border-b border-line">
                  <td className="py-2 pr-3">
                    <span className="flex items-center gap-2 text-ink">
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: ALLOCATION_COLORS[index % ALLOCATION_COLORS.length] }} />
                      {holding.code}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-ink">{holding.name}</td>
                  <td className="py-2 pr-3 text-right">
                    <div className="ml-auto w-28">
                      <NumberInput
                        id={`weight-${holding.code}`}
                        value={holding.weightPct}
                        onChange={(v) =>
                          setDraft((prev) => ({
                            ...prev,
                            holdings: prev.holdings.map((h) => (h.code === holding.code ? { ...h, weightPct: v ?? 0 } : h)),
                          }))
                        }
                        unit="%"
                        min={0}
                        max={100}
                        step={0.5}
                      />
                    </div>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(holding)}
                      className="text-small text-red-600 hover:underline"
                    >
                      移除
                    </button>
                  </td>
                </tr>
              ))}
              {draft.holdings.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-small text-muted">
                    尚未加入任何標的。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-3 text-small font-medium text-ink">新增標的</p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32">
              <Field label="代碼" required>
                {({ id }) => <TextInput id={id} value={newHolding.code} onChange={(code) => setNewHolding({ ...newHolding, code })} />}
              </Field>
            </div>
            <div className="min-w-48 flex-1">
              <Field label="標的名稱" required>
                {({ id }) => <TextInput id={id} value={newHolding.name} onChange={(name) => setNewHolding({ ...newHolding, name })} />}
              </Field>
            </div>
            <div className="w-32">
              <Field label="配置比例" required>
                {({ id }) => (
                  <NumberInput id={id} value={newHolding.weightPct} onChange={(weightPct) => setNewHolding({ ...newHolding, weightPct })} unit="%" min={0} max={100} step={0.5} />
                )}
              </Field>
            </div>
            <Button variant="secondary" onClick={addHolding}>
              新增標的
            </Button>
          </div>
          {holdingError ? (
            <div className="mt-3">
              <InlineAlert tone="error">{holdingError}</InlineAlert>
            </div>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-muted">{isNew ? '新建模型尚未儲存。' : `模型代碼 ${draft.id}`}</p>
        {canEdit ? (
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => save('draft')} disabled={saving}>
              {saving ? '儲存中…' : '儲存草稿'}
            </Button>
            <Button onClick={() => save('published')} disabled={saving || !validTotal}>
              {saving ? '發佈中…' : '發佈'}
            </Button>
          </div>
        ) : (
          <p className="text-small text-muted">目前身分僅可檢視模型內容。</p>
        )}
      </div>

      <ConfirmDialog
        open={confirmRemove !== null}
        title="移除此標的？"
        description={
          confirmRemove
            ? `將自模型移除「${confirmRemove.name}（${confirmRemove.code}）」，其 ${formatRatio(confirmRemove.weightPct)} 配置需重新分配至其他標的才能發佈。`
            : ''
        }
        confirmLabel="移除標的"
        tone="danger"
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove) removeHolding(confirmRemove.code);
          setConfirmRemove(null);
        }}
      />
    </div>
  );
}
