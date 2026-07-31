/**
 * L2 EVP value dashboard — 06_SCREEN_SPECS.md §L2 EVP value dashboard.
 * "Tabs or sections for dashboard and EVP calculation tools" — implemented as
 * an in-page toggle between a real-data summary and the interactive DEV_03
 * calculator, both on one route per the spec.
 */

import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { usePersistentState } from '@/hooks/usePersistentState';
import { ANCHOR, anchor } from '@/features/tour/anchors';
import { useRegisterPageContext } from '@/features/assistant/AssistantProvider';
import type { PageContext } from '@/features/assistant/assistantModel';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Checkbox, Field, NumberInput, RadioCardGroup, SelectInput } from '@/components/ui/Field';
import { Disclosure } from '@/components/ui/Disclosure';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { useEmployees, useOrganization } from '@/features/company/useCompany';
import { DEFAULT_EVP_ASSUMPTIONS } from '@/features/company/evpDefaults';
import { EVP_TIERS, computeCoverage, evpEngine, tierPrincipal } from '@/domain/engines/evp';
import { formatCurrency, formatNT, formatRatio } from '@/lib/format';
import type { Employee, EvpInputs, EvpTier, Organization } from '@/domain/types';

const RETURN_PRESETS = [6, 8, 10, 12];

export function EvpDashboard() {
  const organization = useOrganization();
  const employees = useEmployees();

  const loading = organization.status === 'loading' || employees.status === 'loading';
  const failed = organization.status === 'error' || employees.status === 'error';

  return (
    <SectionPage title="留才價值" description="量化企業福利金轉換成的留才效益。" showFreshness>
      {loading ? <LoadingSkeleton rows={8} label="載入留才價值資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入留才價值資料"
          error={organization.error ?? employees.error}
          onRetry={() => {
            organization.reload();
            employees.reload();
          }}
        />
      ) : null}
      {organization.data && employees.data ? (
        <DashboardBody organization={organization.data} employees={employees.data} />
      ) : null}
    </SectionPage>
  );
}

function DashboardBody({ organization, employees }: { organization: Organization; employees: Employee[] }) {
  // Backed by the URL rather than local state: the assistant's summary-tab
  // answer offers 「開啟 EVP 試算工具」 as a normal route action, and a route
  // action has to be a place you can actually navigate to. It also makes the
  // calculator deep-linkable, which the demo benefits from.
  const [searchParams, setSearchParams] = useSearchParams();
  const section: 'summary' | 'calculator' =
    searchParams.get('view') === 'calculator' ? 'calculator' : 'summary';
  const setSection = (next: 'summary' | 'calculator') => {
    const params = new URLSearchParams(searchParams);
    if (next === 'calculator') params.set('view', 'calculator');
    else params.delete('view');
    setSearchParams(params, { replace: true });
  };
  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department))).sort(),
    [employees],
  );
  const [department, setDepartment] = useState<string>('all');

  const filtered = department === 'all' ? employees : employees.filter((e) => e.department === department);
  const coverage = computeCoverage(filtered);

  const status: 'healthy' | 'attention' | 'insufficient-data' =
    filtered.length === 0
      ? 'insufficient-data'
      : coverage.coveragePct >= 70
        ? 'healthy'
        : 'attention';

  const statusCopy = {
    healthy: { label: '狀態健康', tone: 'success' as const, text: '參與率達 70% 以上，多數員工已納入計畫。' },
    attention: { label: '需要關注', tone: 'attention' as const, text: '參與率未達 70%，建議檢視未參與員工的提撥設定。' },
    'insufficient-data': { label: '資料不足', tone: 'inactive' as const, text: '所選範圍內沒有員工資料，無法計算。' },
  }[status];

  // ------------------------------------------- what the assistant may say
  // Summary-tab context. Deliberately carries no MOIC, payback or projected
  // saving: those come from the calculator's own inputs, which have not been
  // entered on this tab. Inventing them here — or letting the assistant look
  // "unsupported" — were both worse than saying what this tab is for and
  // offering the route to the tool that computes them.
  const summaryContext = useMemo<PageContext>(
    () => ({
      pageId: 'l2-evp-summary',
      title: '留才效益總覽',
      summary:
        '這一頁看的是「制度目前的實際狀況」：多少同事已經參與、自提比重多高、每月投入多少。要估算這筆投入值不值得、幾年回本，請切換到 EVP 試算工具。',
      metrics: [
        {
          key: 'coverage',
          label: '涵蓋率／參與率',
          value: `${formatRatio(coverage.coveragePct)}（${coverage.participants} / ${coverage.headcount} 位）`,
          hint: '有提撥紀錄的員工佔全體員工的比例。',
        },
        {
          key: 'selfContribution',
          label: '員工自提比例',
          value:
            coverage.selfContributionRatioPct === null
              ? '—'
              : formatRatio(coverage.selfContributionRatioPct),
          hint: '自提金佔總提撥金額的比重，反映員工的參與意願。',
        },
        {
          key: 'monthlyTotal',
          label: '每月提撥總額',
          value: formatNT(coverage.monthlyEmployerTotal + coverage.monthlyEmployeeTotal),
        },
      ],
      actions: [
        { label: '開啟 EVP 試算工具', kind: 'route', to: '/l2/plan/evp?view=calculator', capability: 'evp.execute' },
        { label: '查看員工名單', kind: 'route', to: '/l2/people', capability: 'employees.view' },
      ],
      glossary: ['參與率', '公提金與自提金', '方案本金', '回本年'],
      suggestions: [
        '這一頁是做什麼用的？',
        '參與率是什麼？',
        '帶我去 EVP 試算工具',
        '我下一步應該做什麼？',
      ],
      provenance: 'seeded',
    }),
    [coverage],
  );
  useRegisterPageContext(section === 'summary' ? summaryContext : null);

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label="檢視"
        {...anchor(ANCHOR.l2Evp)}
        className="flex w-fit rounded-lg border border-line bg-surface p-1"
      >
        {(
          [
            { key: 'summary' as const, label: '留才效益總覽' },
            { key: 'calculator' as const, label: 'EVP 試算工具' },
          ]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSection(tab.key)}
            aria-pressed={section === tab.key}
            className={[
              'rounded-md px-4 py-1.5 text-small transition-colors duration-200',
              section === tab.key ? 'bg-blue-100 font-semibold text-blue-600' : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {section === 'summary' ? (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-h3 text-ink">{organization.name}</h2>
              <label className="flex items-center gap-2">
                <span className="text-small text-muted">部門</span>
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
                >
                  <option value="all">全部部門</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <StatusBadge tone={statusCopy.tone}>{statusCopy.label}</StatusBadge>
              <span className="text-small text-muted">{statusCopy.text}</span>
            </div>

            <dl className="mt-6 grid gap-6 sm:grid-cols-3">
              <div>
                <dt className="text-label text-muted">涵蓋率／參與率</dt>
                <dd className="tnum mt-1 text-display text-ink">{formatRatio(coverage.coveragePct)}</dd>
                <p className="mt-1 text-small text-muted">
                  {coverage.participants} / {coverage.headcount} 位員工
                </p>
              </div>
              <div>
                <dt className="text-label text-muted">員工自提比例</dt>
                <dd className="tnum mt-1 text-h2 text-ink">
                  {coverage.selfContributionRatioPct === null ? '—' : formatRatio(coverage.selfContributionRatioPct)}
                </dd>
                <p className="mt-1 text-small text-muted">自提金佔總提撥金額比重</p>
              </div>
              <div>
                <dt className="text-label text-muted">每月提撥總額</dt>
                <dd className="tnum mt-1 text-h2 text-ink">
                  {formatNT(coverage.monthlyEmployerTotal + coverage.monthlyEmployeeTotal)}
                </dd>
                <p className="mt-1 text-small text-muted">
                  雇主 {formatNT(coverage.monthlyEmployerTotal)}／個人 {formatNT(coverage.monthlyEmployeeTotal)}
                </p>
              </div>
            </dl>
          </Card>

          <InlineAlert tone="info">
            多年期員工資產價值需要平均年薪、離職率與方案假設，請切換至「EVP 試算工具」輸入後試算。
          </InlineAlert>
        </div>
      ) : (
        <EvpCalculator employees={employees} organization={organization} />
      )}
    </div>
  );
}

/* ============================================================
   Calculator
   ============================================================ */

function EvpCalculator({ employees, organization }: { employees: Employee[]; organization: Organization }) {
  // Seven assumptions, all persisted: this is the calculator a presenter is
  // most likely to tune live, and losing the setup on a navigation is the
  // difference between a tool and a toy.
  const isNumberOrNull = (v: unknown) => v === null || typeof v === 'number';
  const [headcount, setHeadcount] = usePersistentState<number | null>(
    'evp.headcount',
    employees.length,
    isNumberOrNull,
  );
  const [averageSalary, setAverageSalary] = usePersistentState<number | null>(
    'evp.averageSalary',
    DEFAULT_EVP_ASSUMPTIONS.averageSalary,
    isNumberOrNull,
  );
  const [turnoverPct, setTurnoverPct] = usePersistentState<number | null>(
    'evp.turnoverPct',
    DEFAULT_EVP_ASSUMPTIONS.currentTurnoverPct,
    isNumberOrNull,
  );
  const [tierKey, setTierKey] = usePersistentState<EvpTier['key']>(
    'evp.tierKey',
    DEFAULT_EVP_ASSUMPTIONS.tierKey,
    (v) => EVP_TIERS.some((tier) => tier.key === v),
  );
  const [returnPct, setReturnPct] = usePersistentState<number>(
    'evp.returnPct',
    DEFAULT_EVP_ASSUMPTIONS.returnRate * 100,
    (v) => typeof v === 'number',
  );
  const [genZPct, setGenZPct] = usePersistentState<number | null>(
    'evp.genZPct',
    DEFAULT_EVP_ASSUMPTIONS.genZPct,
    isNumberOrNull,
  );
  const [includeProductivity, setIncludeProductivity] = usePersistentState<boolean>(
    'evp.includeProductivity',
    DEFAULT_EVP_ASSUMPTIONS.includeProductivity,
    (v) => typeof v === 'boolean',
  );

  const tier = EVP_TIERS.find((candidate) => candidate.key === tierKey) ?? EVP_TIERS[1];
  const r = returnPct / 100;

  const N = headcount ?? 0;
  const S = averageSalary ?? 0;
  const T0 = turnoverPct ?? 0;

  const principal = N > 0 && r > 0 ? tierPrincipal(N, tier, r) : 0;

  const inputs: EvpInputs = {
    headcount: N,
    averageSalary: S,
    currentTurnoverPct: T0,
    principal,
    replacementCostMultiple: DEFAULT_EVP_ASSUMPTIONS.replacementCostMultiple,
    genZPct: genZPct ?? 0,
    includeProductivity,
    returnRate: r,
  };

  const valid = N > 0 && S > 0 && T0 > 0 && r > 0;
  const result = useMemo(() => (valid ? evpEngine(inputs) : null), [valid, inputs]);

  /**
   * The payback chart's two series.
   *
   * `cumulative` is the engine's own `cumulativeSavings` array, untouched.
   *
   * `principal` is the plan's capital, repeated at every year — and it is flat
   * *by definition of the model*, not as a shortcut. DEV_03 is a
   * capital-preserving structure (SYSTEM-OVERVIEW.md §4.1): the company puts
   * in P0 once, and the annual employer contribution is funded entirely by the
   * return on it (`Cannual = P0 × r`), with the principal itself returned at
   * the end (`endAsset = P0`). There is no cumulative outlay that grows year
   * on year, so drawing a rising cost line would overstate what the company
   * spends and would move the crossover away from the payback year the engine
   * reports.
   *
   * Rendering the principal as a real series rather than a `ReferenceLine`
   * matters for two reasons: a `ReferenceLine` is excluded from Recharts'
   * y-domain calculation, so it was being clipped out of view whenever the
   * principal exceeded peak savings (exactly the case the reader most needs to
   * see — the plan that has not paid back yet); and only a real series appears
   * in the legend.
   *
   * Both values come from engine outputs and both move with the inputs.
   */
  const chartData = result
    ? result.cumulativeSavings.map((value, year) => ({
        year,
        cumulative: value,
        principal,
      }))
    : [];

  // ------------------------------------------- what the assistant may say
  // Every figure here is read straight off `result`; the assistant never
  // re-runs the engine and holds none of its constants.
  const assistantContext = useMemo<PageContext>(
    () => ({
      pageId: 'l2-evp-calculator',
      title: 'EVP 留才效益試算',
      summary:
        '這個工具在比較方案投入與留才效益：估算降低離職率後可節省的成本，並與一次性方案本金比較。當累積節省超過本金時，就是回本年。',
      metrics: result
        ? [
            {
              key: 'principal',
              label: '方案本金',
              value: formatNT(principal),
              hint: '公司一次性投入的計畫資金。保本型結構，期末取回，不會逐年累加。',
            },
            {
              key: 'annualGain',
              label: '年度節省成本',
              value: formatNT(result.annualGain),
              hint: '離職率改善後，每年省下的替補與生產力成本。',
            },
            {
              key: 'moic',
              label: '投資報酬倍數 (MOIC)',
              value: `${result.moic.toFixed(2)}x`,
              hint: '合計回收 ÷ 方案本金。大於 1 代表回收超過投入。',
            },
            {
              key: 'payback',
              label: '回本年',
              value: result.payback === null ? `＞${result.T} 年` : `第 ${result.payback.toFixed(1)} 年`,
              hint: '累積節省追平方案本金的年度，也就是圖上兩條線交會的位置。',
            },
            {
              key: 'netValue',
              label: `${result.T} 年累積淨值`,
              value: formatNT(result.netValue),
            },
          ]
        : [],
      actions: [
        { label: '查看員工名單', kind: 'route', to: '/l2/people', capability: 'employees.view' },
        { label: '查看公司總覽', kind: 'route', to: '/l2/overview' },
      ],
      glossary: ['方案本金', '回本年', 'MOIC', 'Gen Z 佔比', '參與率'],
      suggestions: [
        '這個方案值得投入嗎？',
        '年度淨效益怎麼算？',
        '為什麼需要 Gen Z 佔比？',
        '回本年是什麼？',
      ],
      // The calculator's inputs are user-entered assumptions, not account
      // facts — saying so keeps a tuned scenario from reading as a measurement.
      provenance: 'demo',
    }),
    [result, principal],
  );
  useRegisterPageContext(assistantContext);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <Card>
        <h2 className="text-h3 text-ink">試算條件</h2>
        <p className="mt-1 text-small text-muted">
          員工人數預設為 {organization.name} 目前名單人數，可依需要調整。
        </p>

        <div className="mt-5 space-y-5">
          <Field label="員工人數" required hint="計畫涵蓋的員工人數。">
            {({ id }) => (
              <NumberInput id={id} value={headcount} onChange={setHeadcount} unit="人" min={1} />
            )}
          </Field>
          <Field label="平均年薪" required>
            {({ id }) => (
              <NumberInput
                id={id}
                value={averageSalary}
                onChange={setAverageSalary}
                unit="NT$"
                unitPosition="leading"
                min={0}
                step={10000}
              />
            )}
          </Field>
          <Field label="目前年離職率" required>
            {({ id }) => (
              <NumberInput id={id} value={turnoverPct} onChange={setTurnoverPct} unit="%" min={0} max={100} step={0.5} />
            )}
          </Field>
          <Field label="Gen Z 佔比" hint="超過 30% 時會提升留任效果係數。">
            {({ id }) => <NumberInput id={id} value={genZPct} onChange={setGenZPct} unit="%" min={0} max={100} />}
          </Field>

          <div>
            <p className="mb-2 text-small font-medium text-ink">方案級別</p>
            <SelectInput
              id="evp-tier"
              value={tierKey}
              onChange={setTierKey}
              options={EVP_TIERS.map((t) => ({ value: t.key, label: `${t.label}（每人每年 ${formatCurrency(t.perPerson)}）` }))}
            />
          </div>

          <div>
            <p className="mb-2 text-small font-medium text-ink">預期年化報酬</p>
            <RadioCardGroup
              legend="預期年化報酬"
              value={String(returnPct)}
              onChange={(value) => setReturnPct(Number(value))}
              columns={2}
              options={RETURN_PRESETS.map((p) => ({ value: String(p), label: `${p}%` }))}
            />
          </div>

          <Checkbox
            checked={includeProductivity}
            onChange={setIncludeProductivity}
            label="納入生產力提升效果（額外的離職壓力降低估算）"
          />

          {principal > 0 ? (
            <p className="tnum text-small text-muted">
              方案本金（依人數與報酬率換算）：{formatNT(principal)}
            </p>
          ) : null}
        </div>
      </Card>

      <div className="space-y-6">
        {!valid ? (
          <InlineAlert tone="warning" title="請完成必填欄位">
            員工人數、平均年薪、年離職率與預期年化報酬皆為必填，且須大於 0。
          </InlineAlert>
        ) : null}

        {result ? (
          <>
            <Card>
              <h2 className="text-h3 text-ink">試算結果</h2>
              <dl className="mt-4 grid gap-5 sm:grid-cols-3">
                <div>
                  <dt className="text-label text-muted">離職率改善</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">−{result.dT.toFixed(2)} pp</dd>
                  <p className="mt-1 text-small text-muted">
                    {T0.toFixed(1)}% → {result.newTurnover.toFixed(2)}%
                  </p>
                </div>
                <div>
                  <dt className="text-label text-muted">年度公提金</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">{formatNT(result.Cannual)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted">年度節省成本</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">{formatNT(result.annualGain)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted">{result.T} 年累積淨值</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">{formatNT(result.netValue)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted">投資報酬倍數 (MOIC)</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">{result.moic.toFixed(2)}x</dd>
                </div>
                <div>
                  <dt className="text-label text-muted">回本年</dt>
                  <dd className="tnum mt-1 text-h2 text-ink">
                    {result.payback === null ? `＞${result.T} 年` : `Y${result.payback.toFixed(1)}`}
                  </dd>
                </div>
              </dl>
              <div className="mt-4">
                <Disclosure label="查看合計組成">
                  方案本金 {formatNT(principal)}，{result.T} 年總回收 {formatNT(result.totalReturn)}
                  （累積節省 {formatNT(result.totalSavings)} ＋ 期末資產 {formatNT(result.endAsset)}）。
                </Disclosure>
              </div>
            </Card>

            <ChartPanel
              title="累積節省 vs. 方案本金"
              description={
                result.payback === null
                  ? `累積的離職成本節省與一次性方案本金的對照。在 ${result.T} 年內兩線尚未交會，因此未達回本年。`
                  : `累積的離職成本節省與一次性方案本金的對照。兩線交會處即為回本年（第 ${result.payback.toFixed(
                      1,
                    )} 年）。`
              }
              unit="新臺幣"
              period={`第 0 – ${result.T} 年`}
            >
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
                    <CartesianGrid {...GRID_PROPS} />
                    {/* Numeric rather than the default category axis: the
                        payback year is interpolated (Y7.4), so the marker
                        below can only be placed at its true position on a
                        scale that understands fractional years. */}
                    <XAxis
                      dataKey="year"
                      type="number"
                      domain={[0, result.T]}
                      ticks={result.cumulativeSavings.map((_, year) => year)}
                      {...AXIS_PROPS}
                      tickFormatter={(v: number) => `第${v}年`}
                    />
                    <YAxis {...AXIS_PROPS} width={72} tickFormatter={(v: number) => formatNT(v)} />
                    <Tooltip
                      contentStyle={TOOLTIP_CONTENT_STYLE}
                      labelFormatter={(label) => `第 ${label} 年`}
                      formatter={(value, name) => [formatCurrency(Number(value ?? 0)), String(name)]}
                    />
                    <Legend
                      verticalAlign="top"
                      align="left"
                      height={28}
                      iconType="plainline"
                      wrapperStyle={{ fontSize: 13, color: 'var(--color-muted)' }}
                    />
                    {/* The payback year, marked where the engine says it is.
                        Drawn from `result.payback` — the same interpolated
                        value the KPI above reports — so the label and the
                        crossover can never disagree. */}
                    {result.payback !== null ? (
                      <ReferenceLine
                        x={result.payback}
                        stroke="var(--color-orange-600)"
                        strokeDasharray="4 4"
                        label={{
                          value: `回本年 Y${result.payback.toFixed(1)}`,
                          position: 'top',
                          fill: 'var(--color-orange-600)',
                          fontSize: 12,
                        }}
                      />
                    ) : null}
                    <Line
                      type="monotone"
                      dataKey="cumulative"
                      name="累積節省"
                      stroke={CHART_COLORS.primary}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    {/* Flat because the plan capital is paid once — see the
                        `chartData` comment above. */}
                    <Line
                      type="monotone"
                      dataKey="principal"
                      name="方案本金（一次性投入）"
                      stroke="var(--color-ink-navy)"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                      activeDot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>

            <Disclosure label="查看計算方法與假設">
              依 DEV_03 留才效益模型，以年度公提金換算離職率改善幅度，並將節省的替補成本以{' '}
              {formatRatio(returnPct)} 年化報酬折現至方案本金。所有數字為試算估計，非保證數值。
            </Disclosure>
          </>
        ) : null}
      </div>
    </div>
  );
}
