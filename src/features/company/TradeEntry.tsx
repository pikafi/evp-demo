/**
 * L2 trade entry — 06_SCREEN_SPECS.md §L1 Trade entry, reused for L2.
 * Stepper: transaction settings → participants → security amounts → review
 * and submit, ending in a success receipt with a batch id.
 *
 * Can arrive pre-filled from the Advice calculator's 「建立交易批次」 handoff
 * (via router state) with direction and lines already resolved from the last
 * advice run.
 */

import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, NumberInput, RadioCardGroup, SelectInput, TextInput } from '@/components/ui/Field';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { useEmployees, useSecurities } from '@/features/company/useCompany';
import { formatCurrency } from '@/lib/format';
import type { NewTradeBatchInput } from '@/data/adapter';
import type {
  ContributionSource,
  Employee,
  Organization,
  Security,
  TradeBatch,
  TradeDirection,
  TradeInputMode,
  TradeLine,
} from '@/domain/types';

type Step = 1 | 2 | 3 | 4;

interface PrefillLine {
  employeeId: string;
  employeeLabel: string;
  securityCode: string;
  securityName?: string;
  amount: number;
  direction: TradeDirection;
}

interface LocationState {
  fromAdvice?: boolean;
  organizationId?: string;
  direction?: TradeDirection;
  lines?: PrefillLine[];
}

interface TradeEntryProps {
  /** When provided (L1), an organization picker in step 1 targets the batch. Omitted for L2, which is implicitly its own organization. */
  organizations?: Organization[];
  /** Route prefix for post-submit navigation. Defaults to the L2 path. */
  basePath?: string;
}

export function TradeEntry({ organizations, basePath = '/l2' }: TradeEntryProps) {
  const employees = useEmployees();
  const securities = useSecurities();

  return (
    <SectionPage title="新增交易批次" description="登錄買賣成交回報並送出批次。" showFreshness>
      {employees.status === 'loading' || securities.status === 'loading' ? (
        <LoadingSkeleton rows={6} label="載入交易資料" />
      ) : null}
      {employees.status === 'error' || securities.status === 'error' ? (
        <ErrorState
          title="無法載入交易資料"
          error={employees.error ?? securities.error}
          onRetry={() => {
            employees.reload();
            securities.reload();
          }}
        />
      ) : null}
      {employees.data && securities.data ? (
        <TradeEntryBody
          employees={employees.data}
          securities={securities.data}
          organizations={organizations}
          basePath={basePath}
        />
      ) : null}
    </SectionPage>
  );
}

function TradeEntryBody({
  employees: allEmployees,
  securities,
  organizations,
  basePath,
}: {
  employees: Employee[];
  securities: Security[];
  organizations?: Organization[];
  basePath: string;
}) {
  const { adapter, user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as LocationState | null) ?? null;

  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState<TradeDirection>(prefill?.direction ?? 'buy');
  const [inputMode, setInputMode] = useState<TradeInputMode>(prefill?.lines?.length ? 'group' : 'individual');
  const [tradeDate, setTradeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [contributionSource, setContributionSource] = useState<ContributionSource>('employer');
  const [organizationId, setOrganizationId] = useState<string>(
    () => prefill?.organizationId ?? organizations?.[0]?.id ?? '',
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(
    prefill?.lines ? Array.from(new Set(prefill.lines.map((l) => l.employeeId))) : [],
  );
  const [lineAmounts, setLineAmounts] = useState<Record<string, { securityCode: string; amount: number | null }>>(() => {
    if (!prefill?.lines) return {};
    const initial: Record<string, { securityCode: string; amount: number | null }> = {};
    prefill.lines.forEach((line) => {
      initial[line.employeeId] = { securityCode: line.securityCode, amount: line.amount };
    });
    return initial;
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TradeBatch | null>(null);

  const effectiveOrganizationId = organizations ? organizationId : user?.organizationId;
  const employees = organizations ? allEmployees.filter((e) => e.organizationId === effectiveOrganizationId) : allEmployees;

  const toggleEmployee = (id: string) => {
    if (inputMode === 'individual') {
      setSelectedIds([id]);
      return;
    }
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyInputMode = (mode: TradeInputMode) => {
    setInputMode(mode);
    if (mode === 'all') setSelectedIds(employees.map((e) => e.id));
    else if (mode === 'individual') setSelectedIds((prev) => prev.slice(0, 1));
  };

  const setLine = (employeeId: string, patch: Partial<{ securityCode: string; amount: number | null }>) => {
    setLineAmounts((prev) => {
      const base = prev[employeeId] ?? { securityCode: securities[0]?.code ?? '', amount: null };
      return { ...prev, [employeeId]: { ...base, ...patch } };
    });
  };

  const total = useMemo(
    () => selectedIds.reduce((sum, id) => sum + (lineAmounts[id]?.amount ?? 0), 0),
    [selectedIds, lineAmounts],
  );

  const canProceedFromParticipants = selectedIds.length > 0;
  const canProceedFromAmounts = selectedIds.every((id) => (lineAmounts[id]?.amount ?? 0) > 0 && lineAmounts[id]?.securityCode);

  const submit = async () => {
    if (!effectiveOrganizationId) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const lines: TradeLine[] = selectedIds.map((id, index) => {
        const employee = employees.find((e) => e.id === id);
        const line = lineAmounts[id];
        const security = securities.find((s) => s.code === line?.securityCode);
        return {
          id: `TL-${Date.now()}-${index}`,
          employeeId: id,
          employeeLabel: employee ? `${employee.name} ${employee.id}` : id,
          securityCode: line?.securityCode ?? '',
          securityName: security?.name,
          direction,
          amount: line?.amount ?? 0,
        };
      });

      const input: NewTradeBatchInput = {
        organizationId: effectiveOrganizationId,
        tradeDate,
        direction,
        inputMode,
        contributionSource,
        participantCount: selectedIds.length,
        totalAmount: total,
        lines,
        submittedBy: `${user?.role ?? 'L2'} ${user?.name ?? ''}`,
      };

      const batch = await adapter.submitTradeBatch(input);
      setReceipt(batch);
      setStep(4);
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : '送出失敗。');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <SuccessReceipt
        batch={receipt}
        basePath={basePath}
        onNew={() => navigate(`${basePath}/operations/trades/new`, { replace: true })}
      />
    );
  }

  return (
    <>
      {prefill?.fromAdvice ? (
        <InlineAlert tone="info">已依投組建議試算結果帶入交易對象與金額，可於下方調整後送出。</InlineAlert>
      ) : null}

      <StepDots step={step} />

      {step === 1 ? (
        <Step1Settings
          direction={direction}
          onDirection={setDirection}
          inputMode={inputMode}
          onInputMode={applyInputMode}
          tradeDate={tradeDate}
          onTradeDate={setTradeDate}
          contributionSource={contributionSource}
          onContributionSource={setContributionSource}
          onNext={() => setStep(2)}
          organizations={organizations}
          organizationId={organizationId}
          onOrganizationChange={(id) => {
            setOrganizationId(id);
            setSelectedIds([]);
          }}
        />
      ) : null}

      {step === 2 ? (
        <Step2Participants
          employees={employees}
          inputMode={inputMode}
          selectedIds={selectedIds}
          onToggle={toggleEmployee}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
          canProceed={canProceedFromParticipants}
        />
      ) : null}

      {step === 3 ? (
        <Step3Amounts
          employees={employees.filter((e) => selectedIds.includes(e.id))}
          securities={securities}
          direction={direction}
          lineAmounts={lineAmounts}
          setLine={setLine}
          total={total}
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
          canProceed={canProceedFromAmounts}
        />
      ) : null}

      {step === 4 ? (
        <Step4Review
          direction={direction}
          tradeDate={tradeDate}
          contributionSource={contributionSource}
          employees={employees.filter((e) => selectedIds.includes(e.id))}
          securities={securities}
          lineAmounts={lineAmounts}
          total={total}
          submitting={submitting}
          submitError={submitError}
          onBack={() => setStep(3)}
          onSubmit={submit}
        />
      ) : null}
    </>
  );
}

function StepDots({ step }: { step: Step }) {
  const labels = ['交易設定', '參與對象', '標的金額', '驗證與確認'];
  return (
    <nav aria-label="交易步驟" className="mb-2 flex flex-wrap items-center gap-2">
      {labels.map((label, index) => {
        const n = (index + 1) as Step;
        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={[
                'flex h-6 w-6 items-center justify-center rounded-full text-label',
                n <= step ? 'bg-blue-600 text-white' : 'bg-subtle text-muted',
              ].join(' ')}
            >
              {n}
            </span>
            <span className={n === step ? 'text-small font-semibold text-ink' : 'text-small text-muted'}>{label}</span>
            {index < labels.length - 1 ? <span aria-hidden className="mx-1 h-px w-6 bg-line" /> : null}
          </div>
        );
      })}
    </nav>
  );
}

/* ============================================================ Step 1 */

function Step1Settings({
  direction,
  onDirection,
  inputMode,
  onInputMode,
  tradeDate,
  onTradeDate,
  contributionSource,
  onContributionSource,
  onNext,
  organizations,
  organizationId,
  onOrganizationChange,
}: {
  direction: TradeDirection;
  onDirection: (d: TradeDirection) => void;
  inputMode: TradeInputMode;
  onInputMode: (m: TradeInputMode) => void;
  tradeDate: string;
  onTradeDate: (d: string) => void;
  contributionSource: ContributionSource;
  onContributionSource: (s: ContributionSource) => void;
  onNext: () => void;
  organizations?: Organization[];
  organizationId: string;
  onOrganizationChange: (id: string) => void;
}) {
  return (
    <>
      {organizations ? (
        <Card>
          <h2 className="text-h3 text-ink">機構</h2>
          <div className="mt-3 max-w-xs">
            <SelectInput
              id="trade-organization"
              value={organizationId}
              onChange={onOrganizationChange}
              options={organizations.map((org) => ({ value: org.id, label: org.name }))}
            />
          </div>
        </Card>
      ) : null}

      <Card>
        <h2 className="text-h3 text-ink">交易設定</h2>
        <div className="mt-4 space-y-5">
          <div>
            <p className="mb-2 text-small font-medium text-ink">買賣別</p>
            <RadioCardGroup
              legend="買賣別"
              value={direction}
              onChange={onDirection}
              columns={2}
              options={[
                { value: 'buy', label: '買入', description: '將資金投入指定標的。' },
                { value: 'sell', label: '賣出', description: '贖回指定標的部位。' },
              ]}
            />
          </div>

          <div>
            <p className="mb-2 text-small font-medium text-ink">輸入方式</p>
            <RadioCardGroup
              legend="輸入方式"
              value={inputMode}
              onChange={onInputMode}
              columns={3}
              options={[
                { value: 'all', label: '全體員工', description: '套用至公司所有員工。' },
                { value: 'individual', label: '個別員工', description: '僅指定單一員工。' },
                { value: 'group', label: '群組', description: '手動選擇多位員工。' },
              ]}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="交易日期" required>
              {({ id }) => <TextInput id={id} type="date" value={tradeDate} onChange={onTradeDate} />}
            </Field>
            <div>
              <p className="mb-2 text-small font-medium text-ink">資金來源</p>
              <RadioCardGroup
                legend="資金來源"
                value={contributionSource}
                onChange={onContributionSource}
                columns={2}
                options={[
                  { value: 'employer', label: '機構(公司)' },
                  { value: 'employee', label: '個人自提' },
                ]}
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onNext}>下一步：選擇參與對象</Button>
      </div>
    </>
  );
}

/* ============================================================ Step 2 */

function Step2Participants({
  employees,
  inputMode,
  selectedIds,
  onToggle,
  onBack,
  onNext,
  canProceed,
}: {
  employees: Employee[];
  inputMode: TradeInputMode;
  selectedIds: string[];
  onToggle: (id: string) => void;
  onBack: () => void;
  onNext: () => void;
  canProceed: boolean;
}) {
  return (
    <>
      <Card>
        <h2 className="text-h3 text-ink">參與對象</h2>
        <p className="mt-1 text-small text-muted">
          {inputMode === 'all' ? '已自動選擇全體員工。' : inputMode === 'individual' ? '請選擇一位員工。' : '請選擇多位員工。'}
        </p>

        <div className="mt-4 max-h-96 overflow-y-auto rounded-lg border border-line">
          {employees.map((employee) => (
            <label
              key={employee.id}
              className="flex cursor-pointer items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-subtle"
            >
              <span className="flex items-center gap-3">
                <input
                  type={inputMode === 'individual' ? 'radio' : 'checkbox'}
                  name="participant"
                  checked={selectedIds.includes(employee.id)}
                  onChange={() => onToggle(employee.id)}
                  disabled={inputMode === 'all'}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>
                  <span className="block text-body text-ink">{employee.name}</span>
                  <span className="text-small text-muted">{employee.id}．{employee.department}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-small text-muted">已選擇 {selectedIds.length} 位員工。</p>
      </Card>

      <div className="flex justify-between">
        <Button variant="secondary" onClick={onBack}>
          上一步
        </Button>
        <Button onClick={onNext} disabled={!canProceed}>
          下一步：輸入標的金額
        </Button>
      </div>
    </>
  );
}

/* ============================================================ Step 3 */

function Step3Amounts({
  employees,
  securities,
  direction,
  lineAmounts,
  setLine,
  total,
  onBack,
  onNext,
  canProceed,
}: {
  employees: Employee[];
  securities: Security[];
  direction: TradeDirection;
  lineAmounts: Record<string, { securityCode: string; amount: number | null }>;
  setLine: (id: string, patch: Partial<{ securityCode: string; amount: number | null }>) => void;
  total: number;
  onBack: () => void;
  onNext: () => void;
  canProceed: boolean;
}) {
  return (
    <>
      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="px-4 py-3 font-semibold">員工</th>
                <th className="px-4 py-3 font-semibold">標的</th>
                <th className="px-4 py-3 text-right font-semibold">{direction === 'buy' ? '買入金額' : '賣出金額'}</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const line = lineAmounts[employee.id];
                return (
                  <tr key={employee.id} className="border-b border-line">
                    <td className="px-4 py-3 text-ink">
                      {employee.name}
                      <span className="ml-1.5 text-muted">{employee.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <SelectInput
                        id={`sec-${employee.id}`}
                        value={line?.securityCode ?? securities[0]?.code ?? ''}
                        onChange={(v) => setLine(employee.id, { securityCode: v })}
                        options={securities.map((s) => ({ value: s.code, label: `${s.code} ${s.name}` }))}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <NumberInput
                        id={`amt-${employee.id}`}
                        value={line?.amount ?? null}
                        onChange={(v) => setLine(employee.id, { amount: v })}
                        unit="NT$"
                        unitPosition="leading"
                        min={0}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <span className="text-body text-ink">即時合計</span>
          <span className="tnum text-h2 text-ink">{formatCurrency(total)}</span>
        </div>
      </Card>

      <div className="flex justify-between">
        <Button variant="secondary" onClick={onBack}>
          上一步
        </Button>
        <Button onClick={onNext} disabled={!canProceed}>
          下一步：驗證與確認
        </Button>
      </div>
    </>
  );
}

/* ============================================================ Step 4 */

function Step4Review({
  direction,
  tradeDate,
  contributionSource,
  employees,
  securities,
  lineAmounts,
  total,
  submitting,
  submitError,
  onBack,
  onSubmit,
}: {
  direction: TradeDirection;
  tradeDate: string;
  contributionSource: ContributionSource;
  employees: Employee[];
  securities: Security[];
  lineAmounts: Record<string, { securityCode: string; amount: number | null }>;
  total: number;
  submitting: boolean;
  submitError: string | null;
  onBack: () => void;
  onSubmit: () => void;
}) {
  return (
    <>
      <Card>
        <h2 className="text-h3 text-ink">送出前確認</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">買賣別</dt>
            <dd className="mt-1 text-body text-ink">{direction === 'buy' ? '買入' : '賣出'}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">交易日期</dt>
            <dd className="mt-1 text-body text-ink">{tradeDate}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">資金來源</dt>
            <dd className="mt-1 text-body text-ink">{contributionSource === 'employer' ? '機構(公司)' : '個人自提'}</dd>
          </div>
        </dl>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="py-2 pr-3 font-semibold">員工</th>
                <th className="py-2 pr-3 font-semibold">標的</th>
                <th className="py-2 text-right font-semibold">金額</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const line = lineAmounts[employee.id];
                const security = securities.find((s) => s.code === line?.securityCode);
                return (
                  <tr key={employee.id} className="border-b border-line">
                    <td className="py-2 pr-3 text-ink">{employee.name}</td>
                    <td className="py-2 pr-3 text-ink">{security ? `${security.code} ${security.name}` : line?.securityCode}</td>
                    <td className="tnum py-2 text-right text-ink">{formatCurrency(line?.amount ?? 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="text-body font-semibold text-ink">合計</span>
          <span className="tnum text-h3 text-ink">{formatCurrency(total)}</span>
        </div>
      </Card>

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <div className="flex justify-between">
        <Button variant="secondary" onClick={onBack} disabled={submitting}>
          上一步
        </Button>
        <Button onClick={onSubmit} disabled={submitting}>
          {submitting ? '送出中…' : '確認送出'}
        </Button>
      </div>
    </>
  );
}

/* ============================================================ Receipt */

function SuccessReceipt({
  batch,
  basePath,
  onNew,
}: {
  batch: TradeBatch;
  basePath: string;
  onNew: () => void;
}) {
  return (
    <Card>
      <div className="flex flex-col items-center py-8 text-center">
        <span
          aria-hidden
          className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600"
        >
          ✓
        </span>
        <h2 className="mt-4 text-h2 text-ink">交易批次已送出</h2>
        <p className="mt-2 text-body text-muted">批次編號 {batch.id}</p>
        <p className="tnum mt-1 text-h3 text-ink">{formatCurrency(batch.totalAmount)}</p>
        <div className="mt-3">
          <StatusBadge tone="attention">已送出，尚未結算</StatusBadge>
        </div>

        <div className="mt-6 flex gap-3">
          <ButtonLink to={`${basePath}/operations/trades`}>查看交易紀錄</ButtonLink>
          <Button variant="secondary" onClick={onNew}>
            登錄下一筆
          </Button>
        </div>
      </div>
    </Card>
  );
}
