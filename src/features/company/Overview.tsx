/**
 * L2 Overview — 06_SCREEN_SPECS.md §L2 Overview.
 * Combines investment performance and EVP health into one decision page:
 * KPI strip, EVP summary, risk-model cards, employee exceptions, quick actions.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ButtonLink } from '@/components/ui/Button';
import { Disclosure } from '@/components/ui/Disclosure';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { DemoController } from '@/components/platform/DemoController';
import { ANCHOR, anchor } from '@/features/tour/anchors';
import { useRegisterPageContext } from '@/features/assistant/AssistantProvider';
import type { PageContext } from '@/features/assistant/assistantModel';
import { MascotReaction, ReactionStrip, focusRing, preloadMascots } from '@/components/platform/Reaction';
import { reactionDelay } from '@/components/platform/reactionModel';
import { usePrefersReducedMotion, useReplay } from '@/hooks/useMotion';
import { WORKFORCE_SCENARIOS, resolveWorkforcePulse } from '@/features/company/workforcePulse';
import type { WorkforceInput } from '@/features/company/workforcePulse';
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, RISK_COLORS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import {
  useAumHistory,
  useDataFreshness,
  useEmployees,
  useOrganization,
  usePortfolioModels,
} from '@/features/company/useCompany';
import { computeCoverage } from '@/domain/engines/evp';
import { DEFAULT_EVP_ASSUMPTIONS, estimateDefaultEvpValue } from '@/features/company/evpDefaults';
import { formatCurrency, formatDate, formatNT, formatPercent, formatRatio } from '@/lib/format';
import type { AumHistoryPoint, Employee, Organization, PortfolioModel } from '@/domain/types';

const RISK_LABELS: Record<string, string> = {
  RR3: '保守型 (RR3)',
  RR4: '穩健型 (RR4)',
  RR5: '積極型 (RR5)',
};

/** Set to false to remove the demo control; automatic evaluation keeps running. */
const DEMO_REACTIONS = true;

export function Overview() {
  const organization = useOrganization();
  const employees = useEmployees();
  const models = usePortfolioModels();
  const history = useAumHistory();
  const freshness = useDataFreshness();

  const [scenarioKey, setScenarioKey] = useState('auto');
  const { nonce, replay } = useReplay();
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(preloadMascots, []);

  const pick = (next: string) => {
    setScenarioKey(next);
    replay();
  };

  const loading =
    organization.status === 'loading' ||
    employees.status === 'loading' ||
    models.status === 'loading' ||
    history.status === 'loading';
  const failed =
    organization.status === 'error' ||
    employees.status === 'error' ||
    models.status === 'error' ||
    history.status === 'error';

  return (
    <SectionPage
      title="公司總覽"
      description="投資成效與留才價值的單一決策頁。"
      showFreshness
      action={<ButtonLink to="/l2/plan/advice">執行建議試算</ButtonLink>}
    >
      {loading ? <LoadingSkeleton rows={8} label="載入公司總覽" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入公司總覽"
          error={organization.error ?? employees.error ?? models.error ?? history.error}
          onRetry={() => {
            organization.reload();
            employees.reload();
            models.reload();
            history.reload();
          }}
        />
      ) : null}
      {organization.data && employees.data && models.data ? (
        <OverviewBody
          organization={organization.data}
          employees={employees.data}
          models={models.data}
          history={history.data ?? []}
          asOf={freshness.data}
          scenarioKey={scenarioKey}
          nonce={nonce}
        />
      ) : null}

      {DEMO_REACTIONS ? (
        <DemoController
          options={WORKFORCE_SCENARIOS}
          active={scenarioKey}
          onPick={pick}
          open={panelOpen}
          onToggle={() => setPanelOpen((v) => !v)}
        />
      ) : null}
    </SectionPage>
  );
}

function OverviewBody({
  organization,
  employees,
  models,
  history,
  asOf,
  scenarioKey,
  nonce,
}: {
  organization: Organization;
  employees: Employee[];
  models: PortfolioModel[];
  history: AumHistoryPoint[];
  asOf: string | null;
  scenarioKey: string;
  nonce: number;
}) {
  const reduced = usePrefersReducedMotion();
  const coverage = computeCoverage(employees);
  const evpEstimate = estimateDefaultEvpValue(employees);
  const notParticipating = coverage.headcount - coverage.participants;

  const departmentGroups = new Map<string, Employee[]>();
  employees.forEach((employee) => {
    const list = departmentGroups.get(employee.department) ?? [];
    list.push(employee);
    departmentGroups.set(employee.department, list);
  });
  const departmentCoverage = Array.from(departmentGroups.entries()).map(([department, list]) => ({
    department,
    ...computeCoverage(list),
  }));
  const lowestCoveragePct =
    departmentCoverage.length > 1 ? Math.min(...departmentCoverage.map((d) => d.coveragePct)) : null;
  const lowestDepartments =
    lowestCoveragePct !== null
      ? departmentCoverage.filter((d) => d.coveragePct === lowestCoveragePct)
      : [];
  const departmentGapPts = lowestCoveragePct !== null ? coverage.coveragePct - lowestCoveragePct : 0;
  // Only surface the callout when the gap is real, not a rounding artifact of
  // a small per-department headcount.
  const showDepartmentGap = departmentGapPts >= 10;

  const exceptions = employees
    .filter((employee) => employee.marketValue > 0 && (Math.abs(employee.driftPct) >= 3 || employee.cumulativeReturnPct < 0))
    .sort((a, b) => Math.abs(b.driftPct) - Math.abs(a.driftPct));

  const modelSummaries = models.map((model) => {
    const modelEmployees = employees.filter((e) => e.riskKey === model.riskKey && e.marketValue > 0);
    const totalValue = modelEmployees.reduce((sum, e) => sum + e.marketValue, 0);
    return { model, headcount: modelEmployees.length, totalValue };
  });

  const trend = history.map((point) => ({ month: point.month.slice(0, 7), total: point.total }));

  // ------------------------------------------------- the reaction, decided
  const pulseInput: WorkforceInput = {
    employees,
    organizationAum: organization.aum,
    monthlyChangePct: organization.monthlyChangePct ?? 0,
  };
  const pulse = resolveWorkforcePulse(pulseInput, scenarioKey);
  const replayKey = `${scenarioKey}-${nonce}`;
  const delay = reactionDelay(nonce === 0, 260);

  // ------------------------------------------- what the assistant may say
  const assistantContext = useMemo<PageContext>(
    () => ({
      pageId: 'l2-overview',
      title: '公司總覽',
      summary:
        '這一頁把公司退休福利的成效整理成一個畫面：投資總資產、員工自提金額、參與率與資金來源結構，並指出哪些員工的配置需要檢視。',
      metrics: [
        {
          key: 'aum',
          label: '投資總資產',
          value: `${formatCurrency(organization.aum)}（月變動 ${formatPercent(organization.monthlyChangePct ?? 0)}）`,
        },
        {
          key: 'coverage',
          label: '參與率',
          value: `${formatRatio(coverage.coveragePct)}（${coverage.participants} / ${coverage.headcount} 位）`,
          hint: '有提撥紀錄的員工佔全體員工的比例。',
          route: '/l2/people',
        },
        {
          key: 'selfContribution',
          label: '員工自提比重',
          value:
            coverage.selfContributionRatioPct === null
              ? '—'
              : formatRatio(coverage.selfContributionRatioPct),
          hint: '每月投入中來自員工自提的比例，反映同事的參與意願。',
        },
        {
          key: 'exceptions',
          label: '需要檢視的員工',
          value: `${exceptions.length} 位`,
          hint: '配置偏離超過 3%，或累積報酬為負的已投資帳戶。',
          route: '/l2/people',
        },
      ],
      reaction: pulse,
      actions: [
        { label: '查看員工名單', kind: 'route', to: '/l2/people', capability: 'employees.view' },
        { label: '前往留才效益試算', kind: 'route', to: '/l2/plan/evp', capability: 'evp.execute' },
        { label: '查看投資建議', kind: 'route', to: '/l2/plan/advice', capability: 'advice.execute' },
      ],
      glossary: ['參與率', '公提金與自提金', '偏離率'],
      suggestions: [
        '參與率是什麼？',
        '哪些員工需要檢視？',
        '我下一步應該做什麼？',
        '帶我去留才效益試算',
      ],
      provenance: pulse.usesDemoData ? 'demo' : 'seeded',
      asOf,
    }),
    [organization, coverage, exceptions.length, pulse, asOf],
  );
  useRegisterPageContext(assistantContext);

  return (
    <div className="space-y-10">
      {/* ------------------------------------------- what Alpha makes of it */}
      <div className="relative">
        <ReactionStrip
          key={`strip-${replayKey}`}
          reaction={pulse}
          reduced={reduced}
          delay={delay}
          className="lg:pr-40"
        />
        <MascotReaction
          key={`mascot-${replayKey}`}
          reaction={pulse}
          reduced={reduced}
          delay={delay}
          className="absolute right-6 bottom-0 hidden w-[8.5rem] lg:block"
        />
      </div>

      {/* --------------------------------------------------------- KPI strip */}
      <Card {...anchor(ANCHOR.l2Kpi)}>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-line">
          <div
            key={`aum-${replayKey}`}
            className="rounded-xl xl:pl-0"
            style={focusRing(reduced, pulse.focus === 'aum', pulse.tone, delay + 260)}
          >
            <h2 className="text-label text-muted">投資總資產</h2>
            <p className="tnum mt-2 text-display text-ink">{formatCurrency(organization.aum)}</p>
            <p className="mt-2 text-small text-muted">
              月變動 <span className="text-green-600">{formatPercent(organization.monthlyChangePct ?? 0)}</span>
            </p>
          </div>
          <div
            key={`self-${replayKey}`}
            className="rounded-xl xl:pl-6"
            style={focusRing(reduced, pulse.focus === 'selfContribution', pulse.tone, delay + 260)}
          >
            <h2 className="text-label text-muted">員工自提金額（每月）</h2>
            <p className="tnum mt-2 text-h2 text-ink">{formatCurrency(coverage.monthlyEmployeeTotal)}</p>
            <p className="mt-2 text-small text-muted">
              雇主提撥 {formatCurrency(coverage.monthlyEmployerTotal)}／月
            </p>
          </div>
          <div
            key={`coverage-${replayKey}`}
            {...anchor(ANCHOR.l2Coverage)}
            className="rounded-xl xl:pl-6"
            style={focusRing(reduced, pulse.focus === 'coverage', pulse.tone, delay + 260)}
          >
            <h2 className="text-label text-muted">參與率</h2>
            <p className="tnum mt-2 text-h2 text-ink">{formatRatio(coverage.coveragePct)}</p>
            <p className="mt-2 text-small text-muted">
              {coverage.participants} / {coverage.headcount} 位員工已有提撥
            </p>
          </div>
          <div className="xl:pl-6">
            <h2 className="text-label text-muted">資金來源結構</h2>
            <p className="tnum mt-2 text-h2 text-ink">
              {coverage.selfContributionRatioPct === null ? '—' : formatRatio(coverage.selfContributionRatioPct)}
            </p>
            <p className="mt-2 text-small text-muted">自提金佔總提撥比重</p>
          </div>
        </div>
      </Card>

      {/* --------------------------------------------------- Participation insight */}
      {/* A tinted seat rather than a second white card — the participation
          note is commentary on the strip above it, not a peer of it. */}
      <Card tone="inset">
        <p className="text-body text-ink">
          目前 {coverage.headcount} 位員工中有 {coverage.participants} 位正在使用公司退休福利
          {notParticipating > 0 ? `，尚有 ${notParticipating} 位員工尚未使用計畫。` : '。'}
        </p>
        {showDepartmentGap ? (
          <p className="mt-2 text-body text-muted">
            {lowestDepartments.map((d) => d.department).join('、')}
            {lowestDepartments.length > 1 ? '目前尚無員工使用計畫' : '參與率最低'}，低於公司平均{' '}
            {formatRatio(departmentGapPts, 0)} 個百分點。
          </p>
        ) : null}
        {notParticipating > 0 ? (
          <div className="mt-3">
            <ButtonLink to="/l2/people" variant="secondary" size="sm">
              查看尚未參與員工
            </ButtonLink>
          </div>
        ) : null}
      </Card>

      {/* --------------------------------------------------------- EVP summary */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-h3 text-ink">留才價值摘要</h2>
          <Link to="/l2/plan/evp" className="text-small text-blue-600 hover:underline">
            開啟留才價值儀表板
          </Link>
        </div>

        <dl className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">涵蓋率</dt>
            <dd className="tnum mt-1 text-h2 text-ink">{formatRatio(coverage.coveragePct)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">員工自提比例</dt>
            <dd className="tnum mt-1 text-h2 text-ink">
              {coverage.selfContributionRatioPct === null ? '—' : formatRatio(coverage.selfContributionRatioPct)}
            </dd>
          </div>
          <div>
            <dt className="text-label text-muted">
              預估 {DEFAULT_EVP_ASSUMPTIONS.horizonYears} 年期員工資產價值
            </dt>
            <dd className="tnum mt-1 text-h2 text-ink">
              {evpEstimate ? formatNT(evpEstimate.totalReturn) : '資料不足'}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <Disclosure label="查看試算假設">
            平均年薪 {formatNT(DEFAULT_EVP_ASSUMPTIONS.averageSalary)}、目前年離職率{' '}
            {formatRatio(DEFAULT_EVP_ASSUMPTIONS.currentTurnoverPct)}、標準方案、預期年化報酬{' '}
            {formatRatio(DEFAULT_EVP_ASSUMPTIONS.returnRate * 100)}。實際數字依貴公司條件而異，請於留才價值頁調整後重新試算。
          </Disclosure>
        </div>
      </Card>

      {/* -------------------------------------------------- Risk model summary */}
      <Card>
        <h2 className="text-h3 text-ink">風險模型績效</h2>
        <div className="mt-4 divide-y divide-line">
          {modelSummaries.map(({ model, headcount, totalValue }) => (
            <div key={model.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center sm:gap-6">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RISK_COLORS[model.riskKey] }}
                />
                <h3 className="text-body font-semibold text-ink">{model.name}</h3>
                <span className="text-small text-muted">{headcount} 位員工</span>
              </div>
              <p className="tnum text-h3 text-ink sm:text-right">{formatNT(totalValue)}</p>
              <div className="text-small text-muted sm:text-right">
                長期預期報酬 <span className="tnum text-ink">{formatRatio(model.expectedReturnPct)}</span>
              </div>
              <div className="text-small text-muted sm:text-right">
                年化波動度 <span className="tnum text-ink">{formatRatio(model.volatilityPct)}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {trend.length > 0 ? (
        <ChartPanel
          title="公司資產成長趨勢"
          description="每月結算後的公司整體投資資產。"
          unit="新臺幣"
          period={`${formatDate(history[0].month)} – ${formatDate(history[history.length - 1].month)}`}
          asOf={asOf}
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="month" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} width={72} tickFormatter={(v: number) => formatNT(v)} />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), '公司投資總資產']}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="公司投資總資產"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartPanel>
      ) : null}

      {/* ----------------------------------------------------------- Exceptions */}
      <Card>
        <h2 className="text-h3 text-ink">員工投資異常與顯著變動</h2>
        <p className="mt-1 text-small text-muted">配置偏離逾 3%，或近期報酬為負。</p>

        {exceptions.length === 0 ? (
          <p className="mt-4 text-body text-muted">目前沒有需要注意的帳戶。</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-small">
              <thead>
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="py-2 pr-3 font-semibold">員工</th>
                  <th className="py-2 pr-3 font-semibold">風險屬性</th>
                  <th className="py-2 pr-3 text-right font-semibold">配置偏離</th>
                  <th className="py-2 text-right font-semibold">累積報酬</th>
                </tr>
              </thead>
              <tbody>
                {exceptions.map((employee) => (
                  <tr key={employee.id} className="border-b border-line">
                    <td className="py-2 pr-3 text-ink">{employee.name}</td>
                    <td className="py-2 pr-3 text-ink">{RISK_LABELS[employee.riskKey]}</td>
                    <td className="tnum py-2 pr-3 text-right">
                      <StatusBadge tone={Math.abs(employee.driftPct) >= 3 ? 'critical' : 'inactive'}>
                        {formatPercent(employee.driftPct)}
                      </StatusBadge>
                    </td>
                    <td
                      className={`tnum py-2 text-right ${
                        employee.cumulativeReturnPct >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {formatPercent(employee.cumulativeReturnPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ------------------------------------------------------- Quick actions */}
      <div>
        <h2 className="text-label text-muted">快速操作</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <ButtonLink to="/l2/people" variant="secondary">
            新增／匯入員工
          </ButtonLink>
          <ButtonLink to="/l2/plan/advice" variant="secondary">
            執行建議試算
          </ButtonLink>
          <ButtonLink to="/l2/operations/trades/new" variant="secondary">
            登錄交易
          </ButtonLink>
          <ButtonLink to="/l2/simulation" variant="secondary">
            執行市場模擬
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
