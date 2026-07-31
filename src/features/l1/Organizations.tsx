/**
 * L1 Organizations — 06_SCREEN_SPECS.md §L1 Organizations list / detail.
 * Four screens share this file, matching the multi-export convention already
 * used by `features/personal/Profile.tsx`:
 *  - `OrganizationList`     /l1/organizations
 *  - `OrganizationDetail`   /l1/organizations/:organizationId
 *  - `OrganizationEmployees` /l1/organizations/employees (cross-organization)
 *  - `OrganizationAccounts`  /l1/organizations/accounts (admin accounts, cross-organization)
 */

import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { useSession } from '@/auth/RoleContext';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, FormGrid, NumberInput, RadioCardGroup, SelectInput, TextInput } from '@/components/ui/Field';
import { Disclosure } from '@/components/ui/Disclosure';
import { EmptyState, ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import type { StatusTone } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, RISK_COLORS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { EmployeeImportStep } from '@/features/onboarding/EmployeeImportStep';
import {
  useAumHistory,
  useEmployees,
  useInvestmentAccounts,
  useOrganization,
  useOrganizations,
  usePortfolioModels,
} from '@/features/company/useCompany';
import { formatCurrency, formatDate, formatPercent, formatRatio } from '@/lib/format';
import type { NewEmployeeInput, NewOrganizationInput } from '@/data/adapter';
import type { EmployeeImportState } from '@/domain/onboarding';
import type {
  AumHistoryPoint,
  Employee,
  InvestmentAccount,
  Organization,
  OrganizationStatus,
  PortfolioModel,
  RiskKey,
} from '@/domain/types';

const RISK_LABELS: Record<RiskKey, string> = { RR3: '保守型 (RR3)', RR4: '穩健型 (RR4)', RR5: '積極型 (RR5)' };
const STATUS_LABEL: Record<OrganizationStatus, string> = { signed: '已簽署', negotiating: '洽談中', terminated: '已終止' };
const STATUS_TONE: Record<OrganizationStatus, StatusTone> = { signed: 'success', negotiating: 'attention', terminated: 'inactive' };
const EMPLOYEE_STATUS_LABEL: Record<Employee['status'], string> = { active: '使用中', pending: '待啟用', inactive: '停用' };
const EMPLOYEE_STATUS_TONE: Record<Employee['status'], StatusTone> = { active: 'success', pending: 'attention', inactive: 'inactive' };

/* ============================================================
   1. Organization list
   ============================================================ */

type SortKey = 'name' | 'aum' | 'growth' | 'employees';

export function OrganizationList() {
  const { data, status, error, reload } = useOrganizations();

  return (
    <SectionPage title="機構管理" description="檢視所有客戶機構的資產、成長與方案狀態。" showFreshness>
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入機構列表" /> : null}
      {status === 'error' ? <ErrorState title="無法載入機構列表" error={error} onRetry={reload} /> : null}
      {data ? <OrganizationListBody organizations={data} onChanged={reload} /> : null}
    </SectionPage>
  );
}

function OrganizationListBody({
  organizations,
  onChanged,
}: {
  organizations: Organization[];
  onChanged: () => void;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrganizationStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('aum');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = organizations.filter((org) => {
      if (statusFilter !== 'all' && org.status !== statusFilter) return false;
      if (!needle) return true;
      return `${org.name} ${org.code}`.toLowerCase().includes(needle);
    });
    const sorted = [...rows];
    sorted.sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name, 'zh-Hant');
      if (sortKey === 'growth') return (b.monthlyChangePct ?? 0) - (a.monthlyChangePct ?? 0);
      if (sortKey === 'employees') return (b.employeeCount ?? 0) - (a.employeeCount ?? 0);
      return b.aum - a.aum;
    });
    return sorted;
  }, [organizations, query, statusFilter, sortKey]);

  const hasFilters = query.trim() !== '' || statusFilter !== 'all';
  const { can } = useSession();

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <label className="min-w-56 flex-1">
            <span className="mb-1.5 block text-small font-medium text-ink">搜尋</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="機構名稱或代碼"
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">狀態</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="all">全部</option>
              <option value="signed">已簽署</option>
              <option value="negotiating">洽談中</option>
              <option value="terminated">已終止</option>
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">排序</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="aum">AUM</option>
              <option value="name">名稱</option>
              <option value="growth">成長率</option>
              <option value="employees">員工數</option>
            </select>
          </label>
          <div className="flex-1" />
          {can('organizations.manage') ? (
            <Button onClick={() => setShowAdd((v) => !v)}>
              {showAdd ? '取消新增' : '新增機構'}
            </Button>
          ) : null}
        </div>
        <p className="mt-4 text-small text-muted">
          共 {filtered.length} 個機構{hasFilters ? `（全部 ${organizations.length} 個）` : ''}
        </p>
      </Card>

      {showAdd ? (
        <AddOrganizationCard
          onAdded={() => {
            setShowAdd(false);
            onChanged();
          }}
        />
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="沒有符合條件的機構"
          description="請調整搜尋或篩選條件，或新增第一個客戶機構。"
          action={<Button onClick={() => setShowAdd(true)}>新增機構</Button>}
        />
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-small">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="px-4 py-3 font-semibold">機構名稱</th>
                  <th className="px-4 py-3 font-semibold">代碼</th>
                  <th className="px-4 py-3 font-semibold">主要管理人</th>
                  <th className="px-4 py-3 text-right font-semibold">AUM</th>
                  <th className="px-4 py-3 text-right font-semibold">月變動</th>
                  <th className="px-4 py-3 text-right font-semibold">員工數</th>
                  <th className="px-4 py-3 font-semibold">方案狀態</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((org) => (
                  <tr key={org.id} className="border-b border-line transition-colors duration-200 hover:bg-subtle">
                    <td className="px-4 py-3">
                      <Link to={`/l1/organizations/${org.id}`} className="text-blue-600 hover:underline">
                        {org.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink">{org.code}</td>
                    <td className="px-4 py-3 text-ink">{org.primaryAdministrator ?? '—'}</td>
                    <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(org.aum)}</td>
                    <td className="tnum px-4 py-3 text-right">
                      <span className={(org.monthlyChangePct ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {formatPercent(org.monthlyChangePct ?? 0)}
                      </span>
                    </td>
                    <td className="tnum px-4 py-3 text-right text-ink">{org.employeeCount ?? 0}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={STATUS_TONE[org.status]}>{STATUS_LABEL[org.status]}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

const EMPTY_ORG_INPUT = {
  name: '',
  code: '',
  administrator: '',
  status: 'negotiating' as OrganizationStatus,
  initialAum: null as number | null,
};

function AddOrganizationCard({ onAdded }: { onAdded: () => void }) {
  const { adapter } = useSession();
  const [form, setForm] = useState(EMPTY_ORG_INPUT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = async () => {
    const found: Record<string, string> = {};
    if (!form.name.trim()) found.name = '請輸入機構名稱。';
    if (!form.code.trim()) found.code = '請輸入機構代碼。';
    if (!form.administrator.trim()) found.administrator = '請輸入主要管理人。';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const input: NewOrganizationInput = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        status: form.status,
        primaryAdministrator: form.administrator.trim(),
        initialAum: form.initialAum,
      };
      await adapter.addOrganization(input);
      setForm(EMPTY_ORG_INPUT);
      onAdded();
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : '新增失敗。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <h2 className="text-h3 text-ink">新增機構</h2>
      <div className="mt-4 space-y-5">
        <FormGrid>
          <Field label="機構名稱" required error={errors.name}>
            {({ id, invalid, describedBy }) => (
              <TextInput id={id} value={form.name} invalid={invalid} describedBy={describedBy} onChange={(v) => setForm({ ...form, name: v })} />
            )}
          </Field>
          <Field label="機構代碼" required error={errors.code} hint="用於報表與匯入檔案對應，例如 ALPHA。">
            {({ id, invalid, describedBy }) => (
              <TextInput id={id} value={form.code} invalid={invalid} describedBy={describedBy} onChange={(v) => setForm({ ...form, code: v.toUpperCase() })} />
            )}
          </Field>
          <Field label="主要管理人" required error={errors.administrator}>
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                value={form.administrator}
                invalid={invalid}
                describedBy={describedBy}
                onChange={(v) => setForm({ ...form, administrator: v })}
              />
            )}
          </Field>
          <Field label="初始資產" hint="若尚未入金可留空，之後由成交回報累計。">
            {({ id }) => (
              <NumberInput id={id} value={form.initialAum} onChange={(v) => setForm({ ...form, initialAum: v })} unit="NT$" unitPosition="leading" min={0} />
            )}
          </Field>
        </FormGrid>

        <div>
          <p className="mb-2 text-small font-medium text-ink">機構狀態</p>
          <RadioCardGroup
            legend="機構狀態"
            value={form.status}
            onChange={(status) => setForm({ ...form, status })}
            columns={2}
            options={[
              { value: 'signed', label: '已簽署', description: '合約已完成，可開始投資作業。' },
              { value: 'negotiating', label: '洽談中', description: '尚未簽約，資料先行建立。' },
            ]}
          />
        </div>

        {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

        <Button onClick={submit} disabled={submitting}>
          {submitting ? '新增中…' : '確認新增'}
        </Button>
      </div>
    </Card>
  );
}

/* ============================================================
   2. Organization detail
   ============================================================ */

type DetailTab = 'overview' | 'employees' | 'allocation' | 'history' | 'accounts';

export function OrganizationDetail() {
  const { organizationId = '' } = useParams();
  const organization = useOrganization(organizationId);
  const employees = useEmployees();
  const accounts = useInvestmentAccounts();
  const models = usePortfolioModels();
  const history = useAumHistory(organizationId);

  const loading =
    organization.status === 'loading' ||
    employees.status === 'loading' ||
    accounts.status === 'loading' ||
    models.status === 'loading';
  const failed = organization.status === 'error' || employees.status === 'error' || accounts.status === 'error';

  return (
    <SectionPage
      title="機構明細"
      description="單一機構的資產、員工、配置與帳號權限。"
      hideTabs
      showFreshness
      breadcrumbs={[{ label: '機構', to: '/l1/organizations' }, { label: organization.data?.name ?? '機構明細' }]}
    >
      {loading ? <LoadingSkeleton rows={8} label="載入機構明細" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入機構明細"
          error={organization.error ?? employees.error ?? accounts.error}
          onRetry={() => {
            organization.reload();
            employees.reload();
            accounts.reload();
          }}
        />
      ) : null}
      {organization.data && employees.data && accounts.data && models.data ? (
        <DetailBody
          organization={organization.data}
          employees={employees.data.filter((e) => e.organizationId === organizationId)}
          accounts={accounts.data.filter((a) => a.organizationId === organizationId)}
          models={models.data}
          history={history.data ?? []}
        />
      ) : null}
    </SectionPage>
  );
}

function DetailBody({
  organization,
  employees,
  accounts,
  models,
  history,
}: {
  organization: Organization;
  employees: Employee[];
  accounts: InvestmentAccount[];
  models: PortfolioModel[];
  history: AumHistoryPoint[];
}) {
  const [tab, setTab] = useState<DetailTab>('overview');

  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'overview', label: '總覽' },
    { key: 'employees', label: '員工' },
    { key: 'allocation', label: '投組配置' },
    { key: 'history', label: 'AUM 歷史' },
    { key: 'accounts', label: '帳號與權限' },
  ];

  return (
    <div className="space-y-8">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-h2 text-ink">{organization.name}</h2>
              <StatusBadge tone={STATUS_TONE[organization.status]}>{STATUS_LABEL[organization.status]}</StatusBadge>
            </div>
            <p className="mt-1 text-small text-muted">
              代碼 {organization.code}．主要管理人 {organization.primaryAdministrator ?? '—'}
            </p>
          </div>
          <div className="flex gap-3">
            <ButtonLink to="/l1/organizations/accounts" variant="secondary">
              管理帳號
            </ButtonLink>
            <ButtonLink to="/l1/organizations/employees" variant="secondary">
              匯入員工
            </ButtonLink>
          </div>
        </div>

        <dl className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">AUM</dt>
            <dd className="tnum mt-1 text-display text-ink">{formatCurrency(organization.aum)}</dd>
            <p className="mt-1 text-small text-muted">
              月變動{' '}
              <span className={(organization.monthlyChangePct ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatPercent(organization.monthlyChangePct ?? 0)}
              </span>
            </p>
          </div>
          <div>
            <dt className="text-label text-muted">累積損益</dt>
            <dd className={`tnum mt-1 text-h2 ${organization.gain >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(organization.gain)}
            </dd>
            <p className="mt-1 text-small text-muted">{formatPercent(organization.gainPct)}</p>
          </div>
          <div>
            <dt className="text-label text-muted">員工數</dt>
            <dd className="tnum mt-1 text-h2 text-ink">{organization.employeeCount ?? employees.length}</dd>
            <p className="mt-1 text-small text-muted">{employees.filter((e) => e.marketValue > 0).length} 位已有投資部位</p>
          </div>
        </dl>
      </Card>

      <div role="tablist" aria-label="機構明細分頁" className="flex w-fit flex-wrap rounded-lg border border-line bg-surface p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={[
              'rounded-md px-4 py-1.5 text-small transition-colors duration-200',
              tab === t.key ? 'bg-blue-100 font-semibold text-blue-600' : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? <DetailOverview organization={organization} employees={employees} models={models} /> : null}
      {tab === 'employees' ? <DetailEmployees organizationId={organization.id} employees={employees} /> : null}
      {tab === 'allocation' ? <DetailAllocation accounts={accounts} /> : null}
      {tab === 'history' ? <DetailHistory history={history} organizationName={organization.name} /> : null}
      {tab === 'accounts' ? <AccountsBody organizations={[organization]} /> : null}
    </div>
  );
}

function DetailOverview({
  organization,
  employees,
  models,
}: {
  organization: Organization;
  employees: Employee[];
  models: PortfolioModel[];
}) {
  const byModel = models.map((model) => {
    const modelEmployees = employees.filter((e) => e.riskKey === model.riskKey && e.marketValue > 0);
    return { model, headcount: modelEmployees.length, totalValue: modelEmployees.reduce((sum, e) => sum + e.marketValue, 0) };
  });

  return (
    <Card>
      <h2 className="text-h3 text-ink">風險模型分佈</h2>
      <div className="mt-4 divide-y divide-line">
        {byModel.map(({ model, headcount, totalValue }) => (
          <div key={model.id} className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6">
            <div className="flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: RISK_COLORS[model.riskKey] }} />
              <span className="text-body font-semibold text-ink">{model.name}</span>
              <span className="text-small text-muted">{headcount} 位員工</span>
            </div>
            <p className="tnum text-h3 text-ink sm:text-right">{formatCurrency(totalValue)}</p>
            <p className="text-small text-muted sm:text-right">現金 {formatCurrency(organization.cash)}</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <Disclosure label="查看資金結構">
          累積投入本金 {formatCurrency(organization.cost)}，累積損益 {formatCurrency(organization.gain)}
          （{formatRatio(organization.gainPct)}），綜合配置偏離 {formatRatio(organization.driftPct)}。
        </Disclosure>
      </div>
    </Card>
  );
}

function DetailEmployees({ organizationId, employees }: { organizationId: string; employees: Employee[] }) {
  const { can } = useSession();
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const filtered = employees.filter((e) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return `${e.id} ${e.name}`.toLowerCase().includes(needle);
  });

  return (
    <>
      <Card>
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
          <div className="flex-1" />
          {can('employees.edit') ? (
            <Button onClick={() => setShowAdd((v) => !v)}>
              {showAdd ? '取消新增' : '新增員工'}
            </Button>
          ) : null}
        </div>
      </Card>

      {showAdd ? (
        <QuickAddEmployeeCard
          organizationId={organizationId}
          existingIds={employees.map((e) => e.id)}
          onAdded={() => {
            setShowAdd(false);
            setReloadNonce((n) => n + 1);
          }}
        />
      ) : null}

      <Card padding="none" key={reloadNonce}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="px-4 py-3 font-semibold">員工</th>
                <th className="px-4 py-3 font-semibold">部門</th>
                <th className="px-4 py-3 font-semibold">風險屬性</th>
                <th className="px-4 py-3 text-right font-semibold">市值</th>
                <th className="px-4 py-3 font-semibold">狀態</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((employee) => (
                <tr key={employee.id} className="border-b border-line">
                  <td className="px-4 py-3">
                    <span className="block text-ink">{employee.name}</span>
                    <span className="text-muted">{employee.id}</span>
                  </td>
                  <td className="px-4 py-3 text-ink">{employee.department}</td>
                  <td className="px-4 py-3 text-ink">{RISK_LABELS[employee.riskKey]}</td>
                  <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(employee.marketValue)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={EMPLOYEE_STATUS_TONE[employee.status]}>{EMPLOYEE_STATUS_LABEL[employee.status]}</StatusBadge>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-small text-muted">
                    沒有符合條件的員工。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

const EMPTY_QUICK_ADD = { id: '', name: '', department: '', riskKey: 'RR4' as RiskKey, employerContribution: null as number | null, employeeContribution: null as number | null };

function QuickAddEmployeeCard({
  organizationId,
  existingIds,
  onAdded,
}: {
  organizationId: string;
  existingIds: string[];
  onAdded: () => void;
}) {
  const { adapter } = useSession();
  const [form, setForm] = useState(EMPTY_QUICK_ADD);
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
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const input: NewEmployeeInput = {
        organizationId,
        id: form.id.trim(),
        name: form.name.trim(),
        department: form.department.trim(),
        riskKey: form.riskKey,
        employerContribution: form.employerContribution ?? 0,
        employeeContribution: form.employeeContribution ?? 0,
      };
      await adapter.addEmployee(input);
      setForm(EMPTY_QUICK_ADD);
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

function DetailAllocation({ accounts }: { accounts: InvestmentAccount[] }) {
  const totals = new Map<string, { name: string; value: number }>();
  let grand = 0;
  accounts.forEach((account) => {
    account.positions.forEach((position) => {
      const entry = totals.get(position.code) ?? { name: position.name, value: 0 };
      entry.value += position.marketValue;
      totals.set(position.code, entry);
      grand += position.marketValue;
    });
  });
  const rows = [...totals.entries()].map(([code, { name, value }]) => ({ code, name, value })).sort((a, b) => b.value - a.value);

  if (rows.length === 0) {
    return (
      <Card>
        <EmptyState title="尚無投組配置資料" description="此機構目前沒有已投資部位的員工帳戶。" />
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-h3 text-ink">機構整體投組配置</h2>
      <p className="mt-1 text-small text-muted">彙總此機構所有員工帳戶的持有部位市值。</p>

      <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-subtle">
        {rows.map((row, index) => (
          <span
            key={row.code}
            title={`${row.name} ${formatRatio((row.value / grand) * 100)}`}
            style={{ width: `${(row.value / grand) * 100}%`, backgroundColor: RISK_COLORS[(['RR3', 'RR4', 'RR5'] as RiskKey[])[index % 3]] }}
          />
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-small">
          <thead>
            <tr className="border-b border-line text-left text-label text-muted">
              <th className="py-2 pr-3 font-semibold">代碼</th>
              <th className="py-2 pr-3 font-semibold">標的名稱</th>
              <th className="py-2 pr-3 text-right font-semibold">市值</th>
              <th className="py-2 text-right font-semibold">佔比</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code} className="border-b border-line">
                <td className="py-2 pr-3 text-ink">{row.code}</td>
                <td className="py-2 pr-3 text-ink">{row.name}</td>
                <td className="tnum py-2 pr-3 text-right text-ink">{formatCurrency(row.value)}</td>
                <td className="tnum py-2 text-right text-ink">{formatRatio((row.value / grand) * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function DetailHistory({ history, organizationName }: { history: AumHistoryPoint[]; organizationName: string }) {
  if (history.length === 0) {
    return (
      <Card>
        <EmptyState title="尚無 AUM 歷史資料" description="此機構的月結算紀錄尚未累積。" />
      </Card>
    );
  }

  const chartData = history.map((point) => ({ month: point.month.slice(0, 7), total: point.total }));

  return (
    <ChartPanel
      title="AUM 趨勢"
      description={`${organizationName} 每月結算後的投資總資產。`}
      unit="新臺幣"
      period={`${formatDate(history[0].month)} – ${formatDate(history[history.length - 1].month)}`}
    >
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
            <CartesianGrid {...GRID_PROPS} />
            <XAxis dataKey="month" {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} width={72} tickFormatter={(v: number) => formatCurrency(v)} />
            <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} formatter={(value) => [formatCurrency(Number(value ?? 0)), 'AUM']} />
            <Line type="monotone" dataKey="total" name="AUM" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  );
}

/* ============================================================
   3. Cross-organization employee management
   ============================================================ */

export function OrganizationEmployees() {
  const employees = useEmployees();
  const organizations = useOrganizations();

  const loading = employees.status === 'loading' || organizations.status === 'loading';
  const failed = employees.status === 'error' || organizations.status === 'error';

  return (
    <SectionPage title="員工投資管理" description="跨機構檢視員工投資狀況與 AUM 歷史。" showFreshness>
      {loading ? <LoadingSkeleton rows={6} label="載入員工資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入員工資料"
          error={employees.error ?? organizations.error}
          onRetry={() => {
            employees.reload();
            organizations.reload();
          }}
        />
      ) : null}
      {employees.data && organizations.data ? (
        <CrossOrgEmployees employees={employees.data} organizations={organizations.data} />
      ) : null}
    </SectionPage>
  );
}

function CrossOrgEmployees({ employees, organizations }: { employees: Employee[]; organizations: Organization[] }) {
  const [query, setQuery] = useState('');
  const [organizationId, setOrganizationId] = useState<string | 'all'>('all');
  const [department, setDepartment] = useState<string>('all');
  const [risk, setRisk] = useState<RiskKey | 'all'>('all');
  const [selected, setSelected] = useState<Employee | null>(null);

  const orgNameById = useMemo(() => new Map(organizations.map((o) => [o.id, o.name])), [organizations]);
  const departments = useMemo(() => Array.from(new Set(employees.map((e) => e.department))).sort(), [employees]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return employees.filter((employee) => {
      if (organizationId !== 'all' && employee.organizationId !== organizationId) return false;
      if (department !== 'all' && employee.department !== department) return false;
      if (risk !== 'all' && employee.riskKey !== risk) return false;
      if (!needle) return true;
      return `${employee.id} ${employee.name}`.toLowerCase().includes(needle);
    });
  }, [employees, query, organizationId, department, risk]);

  const hasFilters = query.trim() !== '' || organizationId !== 'all' || department !== 'all' || risk !== 'all';
  const clearFilters = () => {
    setQuery('');
    setOrganizationId('all');
    setDepartment('all');
    setRisk('all');
  };

  return (
    <>
      <Card>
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
            <span className="mb-1.5 block text-small font-medium text-ink">機構</span>
            <select value={organizationId} onChange={(e) => setOrganizationId(e.target.value)} className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink">
              <option value="all">全部機構</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">部門</span>
            <select value={department} onChange={(e) => setDepartment(e.target.value)} className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink">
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
            <select value={risk} onChange={(e) => setRisk(e.target.value as RiskKey | 'all')} className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink">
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
        </div>
        <p className="mt-4 text-small text-muted">
          共 {filtered.length} 位{hasFilters ? `（全部 ${employees.length} 位）` : ''}
        </p>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="沒有符合條件的員工" description="請調整搜尋或篩選條件。" action={<Button variant="secondary" onClick={clearFilters}>清除條件</Button>} />
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-small">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="px-4 py-3 font-semibold">員工</th>
                  <th className="px-4 py-3 font-semibold">機構</th>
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
                  <tr key={employee.id} onClick={() => setSelected(employee)} className="cursor-pointer border-b border-line transition-colors duration-200 hover:bg-subtle">
                    <td className="px-4 py-3">
                      <span className="block text-ink">{employee.name}</span>
                      <span className="text-muted">{employee.id}</span>
                    </td>
                    <td className="px-4 py-3 text-ink">{orgNameById.get(employee.organizationId) ?? '—'}</td>
                    <td className="px-4 py-3 text-ink">{employee.department}</td>
                    <td className="px-4 py-3 text-ink">{RISK_LABELS[employee.riskKey]}</td>
                    <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(employee.employerContribution)}</td>
                    <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(employee.employeeContribution)}</td>
                    <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(employee.marketValue)}</td>
                    <td className={`tnum px-4 py-3 text-right ${employee.cumulativeReturnPct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {employee.marketValue > 0 ? formatPercent(employee.cumulativeReturnPct) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={EMPLOYEE_STATUS_TONE[employee.status]}>{EMPLOYEE_STATUS_LABEL[employee.status]}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selected ? (
        <Card>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-h3 text-ink">{selected.name}</h2>
              <p className="mt-1 text-small text-muted">
                {selected.id}．{orgNameById.get(selected.organizationId)}．{selected.department}．{RISK_LABELS[selected.riskKey]}
              </p>
            </div>
            <button type="button" onClick={() => setSelected(null)} className="text-small text-muted hover:text-ink">
              關閉
            </button>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-label text-muted">公提金／月</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(selected.employerContribution)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">自提金／月</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(selected.employeeContribution)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">市值</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatCurrency(selected.marketValue)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">配置偏離</dt>
              <dd className="tnum mt-1 text-body text-ink">{formatPercent(selected.driftPct)}</dd>
            </div>
          </dl>
          <div className="mt-4 border-t border-line pt-4">
            <Link to={`/l1/organizations/${selected.organizationId}`} className="text-small text-blue-600 hover:underline">
              查看所屬機構明細
            </Link>
          </div>
        </Card>
      ) : null}

      <ImportEmployeesCard organizations={organizations} />
    </>
  );
}

function ImportEmployeesCard({ organizations }: { organizations: Organization[] }) {
  const { adapter } = useSession();
  const [open, setOpen] = useState(false);
  const [organizationId, setOrganizationId] = useState(() => organizations[0]?.id ?? '');
  const [staged, setStaged] = useState<EmployeeImportState>({ rows: [], fileName: null, skipped: false });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ added: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          下載範本／匯入 Excel
        </Button>
      </div>
    );
  }

  const confirm = async () => {
    if (!organizationId || staged.rows.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const added = await adapter.importEmployees(organizationId, staged.rows);
      setResult({ added: added.length });
      setStaged({ rows: [], fileName: null, skipped: false });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '匯入失敗。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-h3 text-ink">匯入員工名單</h2>
          <div className="w-56">
            <SelectInput
              id="import-organization"
              value={organizationId}
              onChange={setOrganizationId}
              options={organizations.map((org) => ({ value: org.id, label: org.name }))}
            />
          </div>
        </div>
      </Card>

      {result ? <InlineAlert tone="success">成功加入 {result.added} 位員工。</InlineAlert> : null}
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}

      <EmployeeImportStep value={staged} onChange={setStaged} />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-body text-muted">{staged.rows.length > 0 ? `已準備 ${staged.rows.length} 筆待匯入。` : '尚未加入任何待匯入資料。'}</p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              收合
            </Button>
            <Button onClick={confirm} disabled={staged.rows.length === 0 || submitting}>
              {submitting ? '匯入中…' : `確認匯入（${staged.rows.length} 筆）`}
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

/* ============================================================
   4. Accounts and permissions (cross-organization)
   ============================================================ */

interface AdminAccount {
  id: string;
  name: string;
  organizationId: string;
  permissionLevel: '管理' | '編輯' | '檢視';
  status: 'active' | 'disabled';
  changeRequestStatus?: '審核中' | '已核准' | '已拒絕';
}

function seedAdminAccounts(organizations: Organization[]): AdminAccount[] {
  return organizations.flatMap((org, index) => [
    {
      id: `ADM-${org.id}-1`,
      name: org.primaryAdministrator ?? `${org.name} 管理人`,
      organizationId: org.id,
      permissionLevel: '管理' as const,
      status: 'active' as const,
      changeRequestStatus: index === 0 ? ('已拒絕' as const) : undefined,
    },
  ]);
}

export function OrganizationAccounts() {
  const organizations = useOrganizations();

  return (
    <SectionPage title="帳號與權限" description="管理機構管理人帳號與權限指派。">
      {organizations.status === 'loading' ? <LoadingSkeleton rows={4} label="載入帳號資料" /> : null}
      {organizations.status === 'error' ? (
        <ErrorState title="無法載入帳號資料" error={organizations.error} onRetry={organizations.reload} />
      ) : null}
      {organizations.data ? <AccountsBody organizations={organizations.data} /> : null}
    </SectionPage>
  );
}

function AccountsBody({ organizations }: { organizations: Organization[] }) {
  const [accounts, setAccounts] = useState<AdminAccount[]>(() => seedAdminAccounts(organizations));
  const [confirmDisable, setConfirmDisable] = useState<AdminAccount | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', organizationId: organizations[0]?.id ?? '', permissionLevel: '編輯' as AdminAccount['permissionLevel'] });

  const orgNameById = new Map(organizations.map((o) => [o.id, o.name]));

  const addAccount = () => {
    if (!form.name.trim() || !form.organizationId) return;
    setAccounts((prev) => [
      ...prev,
      {
        id: `ADM-${Date.now()}`,
        name: form.name.trim(),
        organizationId: form.organizationId,
        permissionLevel: form.permissionLevel,
        status: 'active',
      },
    ]);
    setForm({ name: '', organizationId: organizations[0]?.id ?? '', permissionLevel: '編輯' });
    setShowAdd(false);
  };

  const disableAccount = (account: AdminAccount) => {
    setAccounts((prev) => prev.map((a) => (a.id === account.id ? { ...a, status: 'disabled' } : a)));
    setConfirmDisable(null);
  };

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setShowAdd((v) => !v)}>{showAdd ? '取消新增' : '新增帳號'}</Button>
      </div>

      {showAdd ? (
        <Card>
          <h2 className="text-h3 text-ink">新增管理人帳號</h2>
          <div className="mt-4 space-y-5">
            <FormGrid>
              <Field label="姓名" required>
                {({ id }) => <TextInput id={id} value={form.name} onChange={(v) => setForm({ ...form, name: v })} />}
              </Field>
              <Field label="所屬機構" required>
                {({ id }) => (
                  <SelectInput
                    id={id}
                    value={form.organizationId}
                    onChange={(v) => setForm({ ...form, organizationId: v })}
                    options={organizations.map((org) => ({ value: org.id, label: org.name }))}
                  />
                )}
              </Field>
              <Field label="權限層級" required>
                {({ id }) => (
                  <SelectInput
                    id={id}
                    value={form.permissionLevel}
                    onChange={(v) => setForm({ ...form, permissionLevel: v })}
                    options={[
                      { value: '管理', label: '管理（完整權限）' },
                      { value: '編輯', label: '編輯（可操作交易與試算）' },
                      { value: '檢視', label: '檢視（唯讀）' },
                    ]}
                  />
                )}
              </Field>
            </FormGrid>
            <Button onClick={addAccount}>確認新增</Button>
          </div>
        </Card>
      ) : null}

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="px-4 py-3 font-semibold">管理人</th>
                <th className="px-4 py-3 font-semibold">機構</th>
                <th className="px-4 py-3 font-semibold">權限層級</th>
                <th className="px-4 py-3 font-semibold">狀態</th>
                <th className="px-4 py-3 font-semibold">權限變更申請</th>
                <th className="px-4 py-3 font-semibold">操作</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id} className="border-b border-line">
                  <td className="px-4 py-3 text-ink">{account.name}</td>
                  <td className="px-4 py-3 text-ink">{orgNameById.get(account.organizationId) ?? '—'}</td>
                  <td className="px-4 py-3 text-ink">{account.permissionLevel}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={account.status === 'active' ? 'success' : 'inactive'}>
                      {account.status === 'active' ? '啟用中' : '已停用'}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    {account.changeRequestStatus ? (
                      <StatusBadge tone={account.changeRequestStatus === '已核准' ? 'success' : account.changeRequestStatus === '審核中' ? 'attention' : 'critical'}>
                        {account.changeRequestStatus}
                      </StatusBadge>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {account.status === 'active' ? (
                      <button type="button" onClick={() => setConfirmDisable(account)} className="text-small text-red-600 hover:underline">
                        停用
                      </button>
                    ) : (
                      <span className="text-small text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmDisable !== null}
        title="確認停用帳號？"
        description={`停用後「${confirmDisable?.name ?? ''}」將無法登入管理平台，此操作可隨時由系統管理員復原。`}
        confirmLabel="確認停用"
        tone="danger"
        onCancel={() => setConfirmDisable(null)}
        onConfirm={() => confirmDisable && disableAccount(confirmDisable)}
      />
    </>
  );
}
