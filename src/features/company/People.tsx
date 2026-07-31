/**
 * L2 People — 06_SCREEN_SPECS.md §L2 People (reuses the employee-management
 * spec, scoped to the company). Search by ID/name, department and risk
 * filters, add employee, employee detail drawer, privacy-aware display.
 *
 * Names arriving through `listEmployees` are already de-identified for this
 * (organization) scope by the adapter (DEV_10 L1-4) — this screen only ever
 * renders what it is given, it does not decide what to mask.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ANCHOR } from '@/features/tour/anchors';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, FormGrid, NumberInput, SelectInput, TextInput } from '@/components/ui/Field';
import { EmptyState, ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import type { StatusTone } from '@/components/feedback/states';
import { useEmployees, useInvestmentAccounts, usePortfolioModels } from '@/features/company/useCompany';
import { formatCurrency, formatPercent, formatRatio } from '@/lib/format';
import type { Employee, InvestmentAccount, RiskKey } from '@/domain/types';
import type { NewEmployeeInput } from '@/data/adapter';

const RISK_LABELS: Record<RiskKey, string> = { RR3: '保守型 (RR3)', RR4: '穩健型 (RR4)', RR5: '積極型 (RR5)' };
const STATUS_LABEL: Record<Employee['status'], string> = { active: '使用中', pending: '待啟用', inactive: '停用' };
const STATUS_TONE: Record<Employee['status'], StatusTone> = { active: 'success', pending: 'attention', inactive: 'inactive' };

export function People() {
  const { can } = useSession();
  const canImport = can('employees.import');
  const { data, status, error, reload } = useEmployees();
  const accounts = useInvestmentAccounts();
  const models = usePortfolioModels();

  return (
    <SectionPage
      title="員工管理"
      description="管理公司員工名單與投資狀況。"
      showFreshness
      action={
        canImport ? <ButtonLink to="/l2/people/imports">下載範本／匯入 Excel</ButtonLink> : undefined
      }
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入員工名單" /> : null}
      {status === 'error' ? <ErrorState title="無法載入員工名單" error={error} onRetry={reload} /> : null}
      {data ? (
        <PeopleBody
          employees={data}
          accounts={accounts.data ?? []}
          modelCount={(models.data ?? []).length}
          onEmployeesChanged={reload}
        />
      ) : null}
    </SectionPage>
  );
}

function PeopleBody({
  employees,
  accounts,
  onEmployeesChanged,
}: {
  employees: Employee[];
  accounts: InvestmentAccount[];
  modelCount: number;
  onEmployeesChanged: () => void;
}) {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [risk, setRisk] = useState<RiskKey | 'all'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState<Employee | null>(null);
  // Capability-gated, not role-gated: this screen is L2's, but the same
  // controls must disappear for any future role that lacks the capability.
  const { can } = useSession();

  const departments = useMemo(() => Array.from(new Set(employees.map((e) => e.department))).sort(), [employees]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return employees.filter((employee) => {
      if (department !== 'all' && employee.department !== department) return false;
      if (risk !== 'all' && employee.riskKey !== risk) return false;
      if (!needle) return true;
      return [employee.id, employee.name, employee.maskedName ?? ''].join(' ').toLowerCase().includes(needle);
    });
  }, [employees, query, department, risk]);

  const hasFilters = query.trim() !== '' || department !== 'all' || risk !== 'all';
  const clearFilters = () => {
    setQuery('');
    setDepartment('all');
    setRisk('all');
  };

  return (
    <>
      <Card data-tour={ANCHOR.l2People}>
        <div className="flex flex-wrap items-end gap-4">
          <label className="min-w-56 flex-1">
            <span className="mb-1.5 block text-small font-medium text-ink">搜尋</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="員工編號或姓名"
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">部門</span>
            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="all">全部</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">風險屬性</span>
            <select
              value={risk}
              onChange={(event) => setRisk(event.target.value as RiskKey | 'all')}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="all">全部</option>
              <option value="RR3">保守型 (RR3)</option>
              <option value="RR4">穩健型 (RR4)</option>
              <option value="RR5">積極型 (RR5)</option>
            </select>
          </label>
          {hasFilters ? (
            <Button variant="tertiary" onClick={clearFilters}>
              清除條件
            </Button>
          ) : null}
          <div className="flex-1" />
          {can('employees.edit') ? (
            <Button onClick={() => setShowAdd((v) => !v)}>
              {showAdd ? '取消新增' : '新增員工'}
            </Button>
          ) : null}
        </div>
        <p className="mt-4 text-small text-muted">
          共 {filtered.length} 位{hasFilters ? `（全部 ${employees.length} 位）` : ''}
        </p>
      </Card>

      {showAdd ? (
        <AddEmployeeCard
          existingIds={employees.map((e) => e.id)}
          onAdded={() => {
            setShowAdd(false);
            onEmployeesChanged();
          }}
        />
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="沒有符合條件的員工"
          description="請調整搜尋關鍵字或篩選條件，或新增／匯入員工。"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              清除條件
            </Button>
          }
        />
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-small">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="px-4 py-3 font-semibold">員工</th>
                  <th className="px-4 py-3 font-semibold">部門</th>
                  <th className="px-4 py-3 font-semibold">風險屬性</th>
                  <th className="px-4 py-3 text-right font-semibold">公提金</th>
                  <th className="px-4 py-3 text-right font-semibold">自提金</th>
                  <th className="px-4 py-3 text-right font-semibold">市值</th>
                  <th className="px-4 py-3 text-right font-semibold">累積報酬</th>
                  <th className="px-4 py-3 font-semibold">狀態</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((employee) => (
                  <tr
                    key={employee.id}
                    onClick={() => setSelected(employee)}
                    className="cursor-pointer border-b border-line transition-colors duration-200 hover:bg-subtle"
                  >
                    <td className="px-4 py-3">
                      <span className="block text-ink">{employee.name}</span>
                      <span className="text-muted">{employee.id}</span>
                    </td>
                    <td className="px-4 py-3 text-ink">{employee.department}</td>
                    <td className="px-4 py-3 text-ink">{RISK_LABELS[employee.riskKey]}</td>
                    <td className="tnum px-4 py-3 text-right text-ink">
                      {formatCurrency(employee.employerContribution)}
                    </td>
                    <td className="tnum px-4 py-3 text-right text-ink">
                      {formatCurrency(employee.employeeContribution)}
                    </td>
                    <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(employee.marketValue)}</td>
                    <td
                      className={`tnum px-4 py-3 text-right ${
                        employee.cumulativeReturnPct >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {employee.marketValue > 0 ? formatPercent(employee.cumulativeReturnPct) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={STATUS_TONE[employee.status]}>{STATUS_LABEL[employee.status]}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selected ? (
        <EmployeeDrawer
          employee={selected}
          account={accounts.find((a) => a.employeeId === selected.id)}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- add form */

const EMPTY_INPUT = { id: '', name: '', department: '', riskKey: 'RR4' as RiskKey, employerContribution: null as number | null, employeeContribution: null as number | null };

function AddEmployeeCard({ existingIds, onAdded }: { existingIds: string[]; onAdded: () => void }) {
  const { adapter, user } = useSession();
  const [form, setForm] = useState(EMPTY_INPUT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = async () => {
    const found: Record<string, string> = {};
    if (!form.id.trim()) found.id = '請輸入員工編號。';
    else if (existingIds.includes(form.id.trim())) found.id = `員工編號 ${form.id.trim()} 已存在。`;
    if (!form.name.trim()) found.name = '請輸入姓名。';
    if (!form.department.trim()) found.department = '請輸入部門。';
    setErrors(found);
    if (Object.keys(found).length > 0 || !user?.organizationId) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const input: NewEmployeeInput = {
        organizationId: user.organizationId,
        id: form.id.trim(),
        name: form.name.trim(),
        department: form.department.trim(),
        riskKey: form.riskKey,
        employerContribution: form.employerContribution ?? 0,
        employeeContribution: form.employeeContribution ?? 0,
      };
      await adapter.addEmployee(input);
      setForm(EMPTY_INPUT);
      onAdded();
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : '新增失敗。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <h2 className="text-h3 text-ink">新增員工</h2>
      <div className="mt-4 space-y-5">
        <FormGrid>
          <Field label="員工編號" required error={errors.id}>
            {({ id, invalid, describedBy }) => (
              <TextInput id={id} value={form.id} invalid={invalid} describedBy={describedBy} onChange={(v) => setForm({ ...form, id: v })} />
            )}
          </Field>
          <Field label="姓名" required error={errors.name}>
            {({ id, invalid, describedBy }) => (
              <TextInput id={id} value={form.name} invalid={invalid} describedBy={describedBy} onChange={(v) => setForm({ ...form, name: v })} />
            )}
          </Field>
          <Field label="部門" required error={errors.department}>
            {({ id, invalid, describedBy }) => (
              <TextInput id={id} value={form.department} invalid={invalid} describedBy={describedBy} onChange={(v) => setForm({ ...form, department: v })} />
            )}
          </Field>
          <Field label="風險屬性">
            {({ id }) => (
              <SelectInput
                id={id}
                value={form.riskKey}
                onChange={(v) => setForm({ ...form, riskKey: v })}
                options={[
                  { value: 'RR3', label: '保守型 (RR3)' },
                  { value: 'RR4', label: '穩健型 (RR4)' },
                  { value: 'RR5', label: '積極型 (RR5)' },
                ]}
              />
            )}
          </Field>
          <Field label="公提金">
            {({ id }) => (
              <NumberInput id={id} value={form.employerContribution} onChange={(v) => setForm({ ...form, employerContribution: v })} unit="NT$" unitPosition="leading" min={0} />
            )}
          </Field>
          <Field label="自提金">
            {({ id }) => (
              <NumberInput id={id} value={form.employeeContribution} onChange={(v) => setForm({ ...form, employeeContribution: v })} unit="NT$" unitPosition="leading" min={0} />
            )}
          </Field>
        </FormGrid>

        {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

        <Button onClick={submit} disabled={submitting}>
          {submitting ? '新增中…' : '確認新增'}
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ drawer */

function EmployeeDrawer({
  employee,
  account,
  onClose,
}: {
  employee: Employee;
  account?: InvestmentAccount;
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-navy-900/20" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${employee.name} 員工明細`}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-line bg-surface"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-h3 text-ink">{employee.name}</h2>
            <p className="mt-0.5 text-small text-muted">
              {employee.id}．{employee.department}．{RISK_LABELS[employee.riskKey]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="text-small text-muted transition-colors duration-200 hover:text-ink"
          >
            關閉
          </button>
        </header>

        <div className="flex-1 space-y-6 px-6 py-5">
          <div>
            <StatusBadge tone={STATUS_TONE[employee.status]}>{STATUS_LABEL[employee.status]}</StatusBadge>
          </div>

          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-label text-muted">公提金／月</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(employee.employerContribution)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">自提金／月</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(employee.employeeContribution)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">目前市值</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(employee.marketValue)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">累積報酬</dt>
              <dd
                className={`tnum mt-1 text-body ${employee.cumulativeReturnPct >= 0 ? 'text-green-600' : 'text-red-600'}`}
              >
                {employee.marketValue > 0 ? formatPercent(employee.cumulativeReturnPct) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted">配置偏離</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatPercent(employee.driftPct)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">提撥比例</dt>
              <dd className="tnum mt-1 text-body text-ink">
                {employee.contributionRatioPct === undefined ? '—' : formatRatio(employee.contributionRatioPct)}
              </dd>
            </div>
          </dl>

          {account ? (
            <div className="border-t border-line pt-4">
              <h3 className="text-h3 text-ink">投組配置</h3>
              <ul className="mt-3 space-y-2">
                {account.positions.map((position) => (
                  <li key={position.code} className="flex items-center justify-between text-small">
                    <span className="text-ink">
                      {position.code}
                      <span className="ml-1.5 text-muted">{position.name}</span>
                    </span>
                    <span className="tnum text-ink">{formatCurrency(position.marketValue)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <InlineAlert tone="info">此員工尚未加入投資組合，累計提撥開始後將自動配置。</InlineAlert>
          )}

          <div className="flex flex-wrap gap-3 border-t border-line pt-4">
            <Link to="/l2/plan/advice" className="text-small text-blue-600 hover:underline">
              執行建議試算
            </Link>
            <Link to="/l2/operations/trades/new" className="text-small text-blue-600 hover:underline">
              登錄交易
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
