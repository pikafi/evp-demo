/**
 * L2 Advice calculator — 06_SCREEN_SPECS.md §L1 Advice calculator, reused for
 * L2 with company-scoped permissions and data (§L2 Advice calculator).
 *
 * Three-stage workflow on one page: setup (scenario, trial date, employees) →
 * inputs (per-employee amounts) → results (suggested actions, totals,
 * export, optional trade-batch handoff). Runs the ported DEV_02 B/C/D engines
 * directly on real account holdings.
 */

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ANCHOR } from '@/features/tour/anchors';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, NumberInput, RadioCardGroup, SelectInput, TextInput } from '@/components/ui/Field';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { useAdviceRuns, useEmployees, useInvestmentAccounts, usePortfolioModels } from '@/features/company/useCompany';
import { redemptionRebalance, swapRebalance, topUpRebalance } from '@/domain/engines/advice';
import type { HoldingInput, RebalanceOutput } from '@/domain/engines/advice';
import { formatCurrency, formatDate, formatRatio, formatTimestamp } from '@/lib/format';
import type {
  AdviceAlgorithm,
  AdviceResult,
  AdviceRun,
  Employee,
  InvestmentAccount,
  Organization,
  RedemptionMode,
} from '@/domain/types';

const RISK_LABELS: Record<string, string> = { RR3: '保守型 (RR3)', RR4: '穩健型 (RR4)', RR5: '積極型 (RR5)' };

const ALGO_INFO: Record<AdviceAlgorithm, { label: string; description: string }> = {
  B: { label: 'B｜加碼再平衡（不賣出）', description: '僅用新入金補足低配資產缺口，不出售任何既有部位，適合定期定額投入。' },
  C: { label: 'C｜贖回再平衡', description: '依贖回金額調整持倉，可選擇同時再平衡至目標配置，或依現有比例等比贖回。' },
  D: { label: 'D｜一買一賣再平衡', description: '不涉入新資金：賣出超配部位、買入低配部位，現金中性。' },
};

type Step = 'setup' | 'inputs' | 'results';

interface EmployeeAmounts {
  employerAmount: number | null;
  employeeAmount: number | null;
  redeemAmount: number | null;
}

const EMPTY_AMOUNTS: EmployeeAmounts = { employerAmount: null, employeeAmount: null, redeemAmount: null };

interface AdviceProps {
  /** When provided (L1), an organization picker gates setup and scopes every list. Omitted for L2, which is implicitly its own organization. */
  organizations?: Organization[];
  /** Route prefix for the 「建立交易批次」 handoff. Defaults to the L2 path. */
  basePath?: string;
}

export function Advice({ organizations, basePath = '/l2' }: AdviceProps) {
  const employees = useEmployees();
  const accounts = useInvestmentAccounts();
  const models = usePortfolioModels();

  const loading = employees.status === 'loading' || accounts.status === 'loading' || models.status === 'loading';
  const failed = employees.status === 'error' || accounts.status === 'error' || models.status === 'error';

  return (
    <SectionPage
      title="投組建議試算"
      description="依 DEV_02 B／C／D 演算法產生標的層級的交易建議。"
      showFreshness
    >
      {loading ? <LoadingSkeleton rows={6} label="載入試算資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入試算資料"
          error={employees.error ?? accounts.error ?? models.error}
          onRetry={() => {
            employees.reload();
            accounts.reload();
            models.reload();
          }}
        />
      ) : null}
      {employees.data && accounts.data ? (
        <AdviceBody
          employees={employees.data.filter((e) => e.marketValue > 0 || e.status !== 'pending')}
          accounts={accounts.data}
          organizations={organizations}
          basePath={basePath}
        />
      ) : null}
    </SectionPage>
  );
}

function AdviceBody({
  employees: allEmployees,
  accounts: allAccounts,
  organizations,
  basePath,
}: {
  employees: Employee[];
  accounts: InvestmentAccount[];
  organizations?: Organization[];
  basePath: string;
}) {
  const { adapter, user } = useSession();
  const navigate = useNavigate();
  const runs = useAdviceRuns();

  const [step, setStep] = useState<Step>('setup');
  const [algorithm, setAlgorithm] = useState<AdviceAlgorithm>('B');
  const [mode, setMode] = useState<RedemptionMode>('rebalance');
  const [trialDate, setTrialDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [amounts, setAmounts] = useState<Record<string, EmployeeAmounts>>({});
  const [results, setResults] = useState<AdviceResult[] | null>(null);
  const [saved, setSaved] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string>(() => organizations?.[0]?.id ?? '');

  const effectiveOrganizationId = organizations ? organizationId : user?.organizationId;
  const employees = organizations ? allEmployees.filter((e) => e.organizationId === effectiveOrganizationId) : allEmployees;
  const accounts = organizations ? allAccounts.filter((a) => a.organizationId === effectiveOrganizationId) : allAccounts;
  const scopedRuns = organizations ? (runs.data ?? []).filter((r) => r.organizationId === effectiveOrganizationId) : runs.data ?? [];

  const accountsById = useMemo(() => new Map(accounts.map((a) => [a.employeeId, a])), [accounts]);
  const eligible = employees.filter((e) => accountsById.has(e.id) || algorithm === 'B');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return eligible;
    return eligible.filter((e) => `${e.id} ${e.name}`.toLowerCase().includes(needle));
  }, [eligible, query]);

  const toggle = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const amountFor = (id: string) => amounts[id] ?? EMPTY_AMOUNTS;
  const setAmount = (id: string, patch: Partial<EmployeeAmounts>) =>
    setAmounts((prev) => ({ ...prev, [id]: { ...amountFor(id), ...patch } }));

  const applyToAll = (field: keyof EmployeeAmounts, value: number | null) => {
    setAmounts((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        next[id] = { ...(next[id] ?? EMPTY_AMOUNTS), [field]: value };
      });
      return next;
    });
  };

  const goToInputs = () => {
    if (selectedIds.length === 0) return;
    setStep('inputs');
  };

  const run = () => {
    const computed: AdviceResult[] = selectedIds.map((employeeId) => {
      const account = accountsById.get(employeeId);
      const holdings: HoldingInput[] = (account?.positions ?? []).map((p) => ({
        code: p.code,
        name: p.name,
        value: p.marketValue,
        weight: p.targetWeightPct / 100,
      }));
      const amt = amountFor(employeeId);
      const warnings: string[] = [];

      let output: RebalanceOutput;
      if (algorithm === 'B') {
        const invest = (amt.employerAmount ?? 0) + (amt.employeeAmount ?? 0);
        if (invest <= 0) warnings.push('投入金額為 0，未產生任何建議動作。');
        output = topUpRebalance(holdings, invest);
      } else if (algorithm === 'C') {
        const redeem = amt.redeemAmount ?? 0;
        if (redeem <= 0) warnings.push('贖回金額為 0，未產生任何建議動作。');
        output = redemptionRebalance(holdings, redeem, mode);
        if (output.netCash < 0) warnings.push('淨贖回金額為負，贖回金額不足以支應交易費用，請調整輸入。');
      } else {
        if (holdings.length === 0) warnings.push('此員工尚無投資組合，無法執行一買一賣再平衡。');
        output = swapRebalance(holdings);
      }

      return {
        employeeId,
        algorithm,
        rows: output.rows,
        investedAmount: output.investedAmount,
        fees: output.fees,
        cashNeeded: output.cashNeeded,
        netCash: output.netCash,
        residualCash: output.residualCash,
        warnings,
      };
    });

    setResults(computed);
    setSaved(false);
    setStep('results');
  };

  const saveRun = async () => {
    if (!results || !effectiveOrganizationId || !user) return;
    const adviceRun: AdviceRun = {
      id: `AR-${Date.now()}`,
      runAt: new Date().toISOString().slice(0, 19),
      runBy: user.name,
      organizationId: effectiveOrganizationId,
      inputs: {
        algorithm,
        mode: algorithm === 'C' ? mode : undefined,
        trialDate,
        employeeIds: selectedIds,
        amounts: Object.fromEntries(
          selectedIds.map((id) => {
            const a = amountFor(id);
            return [id, { employerAmount: a.employerAmount ?? 0, employeeAmount: a.employeeAmount ?? 0, redeemAmount: a.redeemAmount ?? 0 }];
          }),
        ),
      },
      results,
    };
    await adapter.saveAdviceRun(adviceRun);
    runs.reload();
    setSaved(true);
  };

  const exportResults = async () => {
    if (!results) return;
    setExportError(null);
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const header = [
        { value: '員工編號', type: String, fontWeight: 'bold' as const },
        { value: '標的代碼', type: String, fontWeight: 'bold' as const },
        { value: '標的名稱', type: String, fontWeight: 'bold' as const },
        { value: '交易前', type: String, fontWeight: 'bold' as const },
        { value: '買入', type: String, fontWeight: 'bold' as const },
        { value: '賣出', type: String, fontWeight: 'bold' as const },
        { value: '交易後', type: String, fontWeight: 'bold' as const },
      ];
      const rows = results.flatMap((result) =>
        result.rows.map((row) => [
          { value: result.employeeId, type: String },
          { value: row.code, type: String },
          { value: row.name, type: String },
          { value: Math.round(row.before), type: Number },
          { value: Math.round(row.buy), type: Number },
          { value: Math.round(row.sell), type: Number },
          { value: Math.round(row.after), type: Number },
        ]),
      );
      await writeXlsxFile([header, ...rows]).toFile(`投組建議試算_${trialDate}.xlsx`);
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : '匯出失敗。');
    }
  };

  const createTradeBatch = () => {
    if (!results) return;
    navigate(`${basePath}/operations/trades/new`, {
      state: {
        fromAdvice: true,
        organizationId: effectiveOrganizationId,
        direction: algorithm === 'C' ? 'sell' : 'buy',
        lines: results.flatMap((result) => {
          const employee = employees.find((e) => e.id === result.employeeId);
          return result.rows
            .filter((row) => row.buy > 0 || row.sell > 0)
            .map((row) => ({
              employeeId: result.employeeId,
              employeeLabel: employee ? `${employee.name} ${employee.id}` : result.employeeId,
              securityCode: row.code,
              securityName: row.name,
              amount: row.buy > 0 ? row.buy : row.sell,
              direction: row.buy > 0 ? 'buy' : ('sell' as const),
            }));
        }),
      },
    });
  };

  return (
    <>
      <StepIndicator step={step} />

      {step === 'setup' ? (
        <SetupStep
          algorithm={algorithm}
          onAlgorithm={setAlgorithm}
          mode={mode}
          onMode={setMode}
          trialDate={trialDate}
          onTrialDate={setTrialDate}
          query={query}
          onQuery={setQuery}
          employees={filtered}
          selectedIds={selectedIds}
          onToggle={toggle}
          onNext={goToInputs}
          organizations={organizations}
          organizationId={organizationId}
          onOrganizationChange={(id) => {
            setOrganizationId(id);
            setSelectedIds([]);
          }}
        />
      ) : null}

      {step === 'inputs' ? (
        <InputsStep
          algorithm={algorithm}
          employees={employees.filter((e) => selectedIds.includes(e.id))}
          amountFor={amountFor}
          setAmount={setAmount}
          onApplyToAll={applyToAll}
          onBack={() => setStep('setup')}
          onRun={run}
        />
      ) : null}

      {step === 'results' && results ? (
        <ResultsStep
          algorithm={algorithm}
          results={results}
          employees={employees}
          saved={saved}
          exportError={exportError}
          onBack={() => setStep('inputs')}
          onSave={saveRun}
          onExport={exportResults}
          onCreateTradeBatch={createTradeBatch}
        />
      ) : null}

      {scopedRuns.length > 0 ? <HistoryCard runs={scopedRuns} /> : null}
    </>
  );
}

/* ============================================================ Step 1 */

function StepIndicator({ step }: { step: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: 'setup', label: '設定' },
    { key: 'inputs', label: '輸入' },
    { key: 'results', label: '結果' },
  ];
  const currentIndex = steps.findIndex((s) => s.key === step);

  return (
    <nav aria-label="試算步驟" className="mb-2 flex items-center gap-2">
      {steps.map((s, index) => (
        <div key={s.key} className="flex items-center gap-2">
          <span
            className={[
              'flex h-6 w-6 items-center justify-center rounded-full text-label',
              index <= currentIndex ? 'bg-blue-600 text-white' : 'bg-subtle text-muted',
            ].join(' ')}
          >
            {index + 1}
          </span>
          <span className={index === currentIndex ? 'text-small font-semibold text-ink' : 'text-small text-muted'}>
            {s.label}
          </span>
          {index < steps.length - 1 ? <span aria-hidden className="mx-1 h-px w-8 bg-line" /> : null}
        </div>
      ))}
    </nav>
  );
}

function SetupStep({
  algorithm,
  onAlgorithm,
  mode,
  onMode,
  trialDate,
  onTrialDate,
  query,
  onQuery,
  employees,
  selectedIds,
  onToggle,
  onNext,
  organizations,
  organizationId,
  onOrganizationChange,
}: {
  algorithm: AdviceAlgorithm;
  onAlgorithm: (a: AdviceAlgorithm) => void;
  mode: RedemptionMode;
  onMode: (m: RedemptionMode) => void;
  trialDate: string;
  onTrialDate: (d: string) => void;
  query: string;
  onQuery: (q: string) => void;
  employees: Employee[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onNext: () => void;
  organizations?: Organization[];
  organizationId: string;
  onOrganizationChange: (id: string) => void;
}) {
  return (
    <>
      {organizations ? (
        <Card data-tour={ANCHOR.l1Advice}>
          <h2 className="text-h3 text-ink">機構</h2>
          <div className="mt-3 max-w-xs">
            <SelectInput
              id="advice-organization"
              value={organizationId}
              onChange={onOrganizationChange}
              options={organizations.map((org) => ({ value: org.id, label: org.name }))}
            />
          </div>
        </Card>
      ) : null}

      <Card>
        <h2 className="text-h3 text-ink">演算法與模式</h2>
        <div className="mt-4">
          <RadioCardGroup
            legend="演算法"
            value={algorithm}
            onChange={onAlgorithm}
            options={(['B', 'C', 'D'] as AdviceAlgorithm[]).map((key) => ({
              value: key,
              label: ALGO_INFO[key].label,
              description: ALGO_INFO[key].description,
            }))}
          />
        </div>

        {algorithm === 'C' ? (
          <div className="mt-4">
            <RadioCardGroup
              legend="贖回模式"
              value={mode}
              onChange={onMode}
              columns={2}
              options={[
                { value: 'rebalance', label: '同時再平衡', description: '贖回後依目標配置調整剩餘部位。' },
                { value: 'proportional', label: '等比贖回', description: '依現有比例縮減所有部位，不額外買入。' },
              ]}
            />
          </div>
        ) : null}

        <div className="mt-5 max-w-xs">
          <Field label="試算日期" required>
            {({ id }) => <TextInput id={id} type="date" value={trialDate} onChange={onTrialDate} />}
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="text-h3 text-ink">選擇員工</h2>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="搜尋員工編號或姓名"
          className="mt-3 h-10 w-full max-w-sm rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
        />

        <div className="mt-4 max-h-80 overflow-y-auto rounded-lg border border-line">
          {employees.map((employee) => (
            <label
              key={employee.id}
              className="flex cursor-pointer items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-subtle"
            >
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(employee.id)}
                  onChange={() => onToggle(employee.id)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>
                  <span className="block text-body text-ink">{employee.name}</span>
                  <span className="text-small text-muted">{employee.id}．{employee.department}</span>
                </span>
              </span>
              <StatusBadge tone="info">{RISK_LABELS[employee.riskKey]}</StatusBadge>
            </label>
          ))}
          {employees.length === 0 ? <p className="px-4 py-6 text-center text-small text-muted">沒有符合條件的員工。</p> : null}
        </div>

        <p className="mt-3 text-small text-muted">已選擇 {selectedIds.length} 位員工。</p>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onNext} disabled={selectedIds.length === 0}>
          下一步：輸入金額
        </Button>
      </div>
    </>
  );
}

/* ============================================================ Step 2 */

function InputsStep({
  algorithm,
  employees,
  amountFor,
  setAmount,
  onApplyToAll,
  onBack,
  onRun,
}: {
  algorithm: AdviceAlgorithm;
  employees: Employee[];
  amountFor: (id: string) => EmployeeAmounts;
  setAmount: (id: string, patch: Partial<EmployeeAmounts>) => void;
  onApplyToAll: (field: keyof EmployeeAmounts, value: number | null) => void;
  onBack: () => void;
  onRun: () => void;
}) {
  const [bulk, setBulk] = useState<number | null>(null);

  if (algorithm === 'D') {
    return (
      <>
        <InlineAlert tone="info">
          一買一賣再平衡不需輸入金額：系統會賣出超配部位、買入低配部位，現金中性完成再平衡。
        </InlineAlert>
        <Card>
          <h2 className="text-h3 text-ink">已選擇員工</h2>
          <ul className="mt-3 space-y-2">
            {employees.map((e) => (
              <li key={e.id} className="text-body text-ink">
                {e.name}（{e.id}）
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex justify-between">
          <Button variant="secondary" onClick={onBack}>
            上一步
          </Button>
          <Button onClick={onRun}>執行試算</Button>
        </div>
      </>
    );
  }

  const field: keyof EmployeeAmounts = algorithm === 'B' ? 'employerAmount' : 'redeemAmount';
  const label = algorithm === 'B' ? '公提金額' : '贖回金額';

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label={`批次套用${label}`} hint="套用至全部已選員工，仍可個別調整。">
            {({ id }) => <NumberInput id={id} value={bulk} onChange={setBulk} unit="NT$" unitPosition="leading" min={0} />}
          </Field>
          <Button variant="secondary" onClick={() => onApplyToAll(field, bulk)}>
            套用至全部
          </Button>
          {algorithm === 'B' ? (
            <Button
              variant="tertiary"
              onClick={() =>
                employees.forEach((e) => setAmount(e.id, { employerAmount: e.employerContribution, employeeAmount: e.employeeContribution }))
              }
            >
              帶入目前每月提撥
            </Button>
          ) : null}
        </div>
      </Card>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="px-4 py-3 font-semibold">員工</th>
                <th className="px-4 py-3 font-semibold">風險屬性</th>
                {algorithm === 'B' ? (
                  <>
                    <th className="px-4 py-3 text-right font-semibold">公提金額</th>
                    <th className="px-4 py-3 text-right font-semibold">自提金額</th>
                  </>
                ) : (
                  <th className="px-4 py-3 text-right font-semibold">贖回金額</th>
                )}
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const amt = amountFor(employee.id);
                return (
                  <tr key={employee.id} className="border-b border-line">
                    <td className="px-4 py-3 text-ink">
                      {employee.name}
                      <span className="ml-1.5 text-muted">{employee.id}</span>
                    </td>
                    <td className="px-4 py-3 text-ink">{RISK_LABELS[employee.riskKey]}</td>
                    {algorithm === 'B' ? (
                      <>
                        <td className="px-4 py-3">
                          <NumberInput
                            id={`emp-${employee.id}`}
                            value={amt.employerAmount}
                            onChange={(v) => setAmount(employee.id, { employerAmount: v })}
                            unit="NT$"
                            unitPosition="leading"
                            min={0}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <NumberInput
                            id={`self-${employee.id}`}
                            value={amt.employeeAmount}
                            onChange={(v) => setAmount(employee.id, { employeeAmount: v })}
                            unit="NT$"
                            unitPosition="leading"
                            min={0}
                          />
                        </td>
                      </>
                    ) : (
                      <td className="px-4 py-3">
                        <NumberInput
                          id={`redeem-${employee.id}`}
                          value={amt.redeemAmount}
                          onChange={(v) => setAmount(employee.id, { redeemAmount: v })}
                          unit="NT$"
                          unitPosition="leading"
                          min={0}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex justify-between">
        <Button variant="secondary" onClick={onBack}>
          上一步
        </Button>
        <Button onClick={onRun}>執行試算</Button>
      </div>
    </>
  );
}

/* ============================================================ Step 3 */

function ResultsStep({
  algorithm,
  results,
  employees,
  saved,
  exportError,
  onBack,
  onSave,
  onExport,
  onCreateTradeBatch,
}: {
  algorithm: AdviceAlgorithm;
  results: AdviceResult[];
  employees: Employee[];
  saved: boolean;
  exportError: string | null;
  onBack: () => void;
  onSave: () => void;
  onExport: () => void;
  onCreateTradeBatch: () => void;
}) {
  const totalInvested = results.reduce((sum, r) => sum + r.investedAmount, 0);
  const totalFees = results.reduce((sum, r) => sum + r.fees, 0);
  const totalCashNeeded = results.reduce((sum, r) => sum + r.cashNeeded, 0);
  const totalNetCash = results.reduce((sum, r) => sum + r.netCash, 0);
  const anyWarnings = results.some((r) => r.warnings.length > 0);
  const hasTradeableRows = results.some((r) => r.rows.some((row) => row.buy > 0 || row.sell > 0));

  return (
    <>
      <Card>
        <h2 className="text-h3 text-ink">試算摘要</h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-4">
          <div>
            <dt className="text-label text-muted">合計投入</dt>
            <dd className="tnum mt-1 text-h3 text-ink">{formatCurrency(totalInvested)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">合計費用</dt>
            <dd className="tnum mt-1 text-h3 text-ink">{formatCurrency(totalFees)}</dd>
          </div>
          {algorithm === 'B' ? (
            <div>
              <dt className="text-label text-muted">所需資金</dt>
              <dd className="tnum mt-1 text-h3 text-ink">{formatCurrency(totalCashNeeded)}</dd>
            </div>
          ) : null}
          {algorithm === 'C' ? (
            <div>
              <dt className="text-label text-muted">合計淨贖回</dt>
              <dd className={`tnum mt-1 text-h3 ${totalNetCash < 0 ? 'text-red-600' : 'text-ink'}`}>
                {formatCurrency(totalNetCash)}
              </dd>
            </div>
          ) : null}
        </dl>
      </Card>

      {anyWarnings ? (
        <InlineAlert tone="warning" title="部分員工需要留意">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {results
              .filter((r) => r.warnings.length > 0)
              .map((r) => {
                const employee = employees.find((e) => e.id === r.employeeId);
                return (
                  <li key={r.employeeId}>
                    {employee?.name ?? r.employeeId}：{r.warnings.join('；')}
                  </li>
                );
              })}
          </ul>
        </InlineAlert>
      ) : null}

      {results.map((result) => {
        const employee = employees.find((e) => e.id === result.employeeId);
        return (
          <Card key={result.employeeId}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-h3 text-ink">
                {employee?.name ?? result.employeeId}
                <span className="ml-2 text-small text-muted">{result.employeeId}</span>
              </h3>
              <span className="tnum text-small text-muted">
                投入 {formatCurrency(result.investedAmount)}．費用 {formatCurrency(result.fees)}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-small">
                <thead>
                  <tr className="border-b border-line text-left text-label text-muted">
                    <th className="py-2 pr-3 font-semibold">標的</th>
                    <th className="py-2 pr-3 text-right font-semibold">交易前</th>
                    <th className="py-2 pr-3 text-right font-semibold">買入</th>
                    <th className="py-2 pr-3 text-right font-semibold">賣出</th>
                    <th className="py-2 pr-3 text-right font-semibold">交易後</th>
                    <th className="py-2 text-right font-semibold">交易後權重</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.code} className="border-b border-line">
                      <td className="py-2 pr-3 text-ink">
                        {row.code}
                        <span className="ml-1.5 text-muted">{row.name}</span>
                      </td>
                      <td className="tnum py-2 pr-3 text-right text-ink">{formatCurrency(row.before)}</td>
                      <td className="tnum py-2 pr-3 text-right text-green-600">{row.buy > 0 ? formatCurrency(row.buy) : '—'}</td>
                      <td className="tnum py-2 pr-3 text-right text-red-600">{row.sell > 0 ? formatCurrency(row.sell) : '—'}</td>
                      <td className="tnum py-2 pr-3 text-right text-ink">{formatCurrency(row.after)}</td>
                      <td className="tnum py-2 text-right text-ink">{formatRatio(row.weightAfter * 100)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}

      {exportError ? <InlineAlert tone="error">{exportError}</InlineAlert> : null}
      {saved ? <InlineAlert tone="success">已儲存至試算歷史。</InlineAlert> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" onClick={onBack}>
          上一步
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onExport}>
            匯出 Excel
          </Button>
          <Button variant="secondary" onClick={onSave}>
            儲存並加入歷史
          </Button>
          <Button onClick={onCreateTradeBatch} disabled={!hasTradeableRows}>
            建立交易批次
          </Button>
        </div>
      </div>
    </>
  );
}

/* ============================================================ History */

function HistoryCard({ runs }: { runs: AdviceRun[] }) {
  return (
    <Card>
      <h2 className="text-h3 text-ink">試算歷史</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-small">
          <thead>
            <tr className="border-b border-line text-left text-label text-muted">
              <th className="py-2 pr-3 font-semibold">試算日期</th>
              <th className="py-2 pr-3 font-semibold">演算法</th>
              <th className="py-2 pr-3 font-semibold">人數</th>
              <th className="py-2 pr-3 font-semibold">執行人</th>
              <th className="py-2 font-semibold">執行時間</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id} className="border-b border-line">
                <td className="py-2 pr-3 text-ink">{formatDate(run.inputs.trialDate)}</td>
                <td className="py-2 pr-3 text-ink">{ALGO_INFO[run.inputs.algorithm].label}</td>
                <td className="tnum py-2 pr-3 text-ink">{run.inputs.employeeIds.length}</td>
                <td className="py-2 pr-3 text-ink">{run.runBy}</td>
                <td className="tnum py-2 text-muted">{formatTimestamp(run.runAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
