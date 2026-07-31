/**
 * L1 Overview — 06_SCREEN_SPECS.md §L1 Overview.
 * Lets a fund manager read the platform state in under 30 seconds: KPI strip,
 * organization growth trend, per-organization AUM summary, recent activity,
 * and quick actions. Composition follows the approved L3 My Plan / L2
 * Overview standard: one consolidated KPI card with internal dividers, a
 * primary figure promoted above secondary ones, sparse borders, generous
 * section spacing.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { useSession } from '@/auth/RoleContext';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { DemoController } from '@/components/platform/DemoController';
import { ANCHOR, anchor } from '@/features/tour/anchors';
import { useRegisterPageContext } from '@/features/assistant/AssistantProvider';
import type { PageContext } from '@/features/assistant/assistantModel';
import { MascotReaction, ReactionStrip, focusRing, preloadMascots } from '@/components/platform/Reaction';
import { reactionDelay } from '@/components/platform/reactionModel';
import { usePrefersReducedMotion, useReplay } from '@/hooks/useMotion';
import { PULSE_SCENARIOS, resolvePlatformPulse } from '@/features/l1/platformPulse';
import type { PulseInput } from '@/features/l1/platformPulse';
import { AXIS_PROPS, CHART_COLORS, GRID_PROPS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { useAsync } from '@/hooks/useAsync';
import { useAuditEvents, useDataFreshness, useEmployees, useOrganizations } from '@/features/company/useCompany';
import { formatCurrency, formatDate, formatPercent, formatTimestamp } from '@/lib/format';
import type { AuditEvent, Employee, Organization } from '@/domain/types';

function greetingFor(): string {
  const hour = new Date().getHours();
  if (hour < 11) return '早安';
  if (hour < 18) return '午安';
  return '晚安';
}

/** Set to false to remove the demo control; automatic evaluation keeps running. */
const DEMO_REACTIONS = true;

export function L1Overview() {
  const { adapter, user } = useSession();
  const organizations = useOrganizations();
  const employees = useEmployees();
  const activity = useAuditEvents();
  const freshness = useDataFreshness();

  const [scenarioKey, setScenarioKey] = useState('auto');
  const { nonce, replay } = useReplay();
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(preloadMascots, []);

  const pick = (next: string) => {
    setScenarioKey(next);
    replay();
  };

  const aumHistories = useAsync(
    () =>
      organizations.data
        ? Promise.all(organizations.data.map((org) => adapter.getOrganizationAumHistory(org.id)))
        : Promise.resolve([]),
    [adapter, organizations.data],
  );

  const loading = organizations.status === 'loading' || employees.status === 'loading' || activity.status === 'loading';
  const failed = organizations.status === 'error' || employees.status === 'error' || activity.status === 'error';

  return (
    <SectionPage
      title="平台總覽"
      description={`${greetingFor()}，${user?.name ?? ''}。掌握全平台資產、機構成長與待處理事項。`}
      showFreshness
      action={<ButtonLink to="/l1/simulation">執行市場模擬</ButtonLink>}
    >
      {loading ? <LoadingSkeleton rows={8} label="載入平台總覽" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入平台總覽"
          error={organizations.error ?? employees.error ?? activity.error}
          onRetry={() => {
            organizations.reload();
            employees.reload();
            activity.reload();
          }}
        />
      ) : null}
      {organizations.data && employees.data && activity.data ? (
        <OverviewBody
          organizations={organizations.data}
          employees={employees.data}
          activity={activity.data}
          aumHistories={aumHistories.data ?? []}
          asOf={freshness.data}
          scenarioKey={scenarioKey}
          nonce={nonce}
        />
      ) : null}

      {DEMO_REACTIONS ? (
        <DemoController
          options={PULSE_SCENARIOS}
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
  organizations,
  employees,
  activity,
  aumHistories,
  asOf,
  scenarioKey,
  nonce,
}: {
  organizations: Organization[];
  employees: Employee[];
  activity: AuditEvent[];
  aumHistories: { month: string; total: number }[][];
  asOf: string | null;
  scenarioKey: string;
  nonce: number;
}) {
  const reduced = usePrefersReducedMotion();
  const totalAum = organizations.reduce((sum, org) => sum + org.aum, 0);
  const weightedChangePct =
    totalAum > 0
      ? organizations.reduce((sum, org) => sum + (org.monthlyChangePct ?? 0) * org.aum, 0) / totalAum
      : 0;
  const activeOrganizations = organizations.filter((org) => org.status === 'signed').length;
  const alerts = employees.filter((e) => e.marketValue > 0 && Math.abs(e.driftPct) >= 3);

  const trend = useMemo(() => {
    if (aumHistories.length === 0 || aumHistories[0].length === 0) return [];
    const months = aumHistories[0].map((point) => point.month);
    return months.map((month, t) => ({
      month: month.slice(0, 7),
      total: aumHistories.reduce((sum, series) => sum + (series[t]?.total ?? 0), 0),
    }));
  }, [aumHistories]);

  const recentActivity = [...activity]
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
    .slice(0, 6);

  // ------------------------------------------------- the reaction, decided
  // Only figures already computed for the KPI strip are handed to the
  // evaluator; nothing is derived specially for it.
  const pulseInput: PulseInput = {
    organizations,
    employees,
    weightedChangePct,
    totalAum,
    asOf,
    now: new Date(),
  };
  const pulse = resolvePlatformPulse(pulseInput, scenarioKey);
  const replayKey = `${scenarioKey}-${nonce}`;
  const delay = reactionDelay(nonce === 0, 260);

  // ------------------------------------------- what the assistant may say
  const worstDrift = alerts.reduce(
    (worst, e) => (Math.abs(e.driftPct) > Math.abs(worst) ? e.driftPct : worst),
    0,
  );
  const assistantContext = useMemo<PageContext>(
    () => ({
      pageId: 'l1-overview',
      title: '平台總覽',
      summary:
        '這一頁讓你在三十秒內判斷平台今天有沒有事要處理：全平台資產與月變動、有效機構與投資人數，以及配置偏離超過門檻的帳戶。',
      metrics: [
        {
          key: 'aum',
          label: '平台總 AUM',
          value: `${formatCurrency(totalAum)}（月變動 ${formatPercent(weightedChangePct)}）`,
          hint: '所有客戶機構投資資產的加總，月變動以各機構 AUM 加權。',
        },
        {
          key: 'organizations',
          label: '有效機構數',
          value: `${activeOrganizations} / ${organizations.length}`,
          route: '/l1/organizations',
        },
        {
          key: 'employees',
          label: '員工／投資人數',
          value: `${employees.length} 位（${employees.filter((e) => e.marketValue > 0).length} 位已有部位）`,
          route: '/l1/organizations/employees',
        },
        {
          key: 'alerts',
          label: '未處理警示',
          value:
            alerts.length > 0
              ? `${alerts.length} 個帳戶（最大偏離 ${formatPercent(worstDrift)}）`
              : '0 個帳戶',
          hint: '配置偏離超過 3% 的已投資帳戶。',
          route: '/l1/organizations/employees',
        },
      ],
      reaction: pulse,
      actions: [
        { label: '查看投資建議', kind: 'route', to: '/l1/portfolios/advice', capability: 'advice.execute' },
        { label: '查看員工名單', kind: 'route', to: '/l1/organizations/employees', capability: 'employees.view' },
        { label: '查看機構列表', kind: 'route', to: '/l1/organizations', capability: 'organizations.view' },
      ],
      glossary: ['偏離率', '風險屬性 RR3／RR4／RR5'],
      suggestions: [
        '哪些帳戶需要優先處理？',
        '偏離率是什麼？',
        '我下一步應該做什麼？',
        '帶我去投資建議頁面',
      ],
      provenance: pulse.usesDemoData ? 'demo' : 'seeded',
      asOf,
    }),
    [
      totalAum,
      weightedChangePct,
      activeOrganizations,
      organizations.length,
      employees,
      alerts.length,
      worstDrift,
      pulse,
      asOf,
    ],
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
        {/* The character earns its place here: this is the page's one
            interpretive statement, and it is the only place on an otherwise
            operational screen where a reaction is being made rather than a
            figure reported. */}
        <MascotReaction
          key={`mascot-${replayKey}`}
          reaction={pulse}
          reduced={reduced}
          delay={delay}
          className="absolute right-6 bottom-0 hidden w-[8.5rem] lg:block"
        />
      </div>

      {/* --------------------------------------------------------- KPI strip */}
      <Card {...anchor(ANCHOR.l1Kpi)}>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-line">
          <div
            key={`aum-${replayKey}`}
            className="rounded-xl xl:pl-0"
            style={focusRing(reduced, pulse.focus === 'aum', pulse.tone, delay + 260)}
          >
            <h2 className="text-label text-muted">平台總 AUM</h2>
            <p className="tnum mt-2 text-display text-ink">{formatCurrency(totalAum)}</p>
            <p className="mt-2 text-small text-muted">
              月變動{' '}
              <span className={weightedChangePct >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatPercent(weightedChangePct)}
              </span>
            </p>
          </div>
          <div className="xl:pl-6">
            <h2 className="text-label text-muted">有效機構數</h2>
            <p className="tnum mt-2 text-h2 text-ink">{activeOrganizations}</p>
            <p className="mt-2 text-small text-muted">共 {organizations.length} 個機構</p>
          </div>
          <div className="xl:pl-6">
            <h2 className="text-label text-muted">員工／投資人數</h2>
            <p className="tnum mt-2 text-h2 text-ink">{employees.length}</p>
            <p className="mt-2 text-small text-muted">
              {employees.filter((e) => e.marketValue > 0).length} 位已有投資部位
            </p>
          </div>
          <div
            key={`alerts-${replayKey}`}
            {...anchor(ANCHOR.l1Alerts)}
            className="rounded-xl xl:pl-6"
            style={focusRing(reduced, pulse.focus === 'alerts', pulse.tone, delay + 260)}
          >
            <h2 className="text-label text-muted">未處理警示</h2>
            <p className={`tnum mt-2 text-h2 ${alerts.length > 0 ? 'text-orange-600' : 'text-ink'}`}>{alerts.length}</p>
            <p className="mt-2 text-small text-muted">配置偏離逾 3% 的帳戶</p>
          </div>
        </div>
      </Card>

      {/* ----------------------------------------------------- Growth chart */}
      {trend.length > 0 ? (
        <ChartPanel
          title="平台資產成長趨勢"
          description="每月結算後的全平台投資總資產。"
          unit="新臺幣"
          period={`${formatDate(trend[0].month)} – ${formatDate(trend[trend.length - 1].month)}`}
          asOf={asOf}
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="month" {...AXIS_PROPS} />
                <YAxis {...AXIS_PROPS} width={72} tickFormatter={(v: number) => formatCurrency(v)} />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), '平台總 AUM']}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="平台總 AUM"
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

      {/* --------------------------------------------------- Organization summary */}
      <Card {...anchor(ANCHOR.l1Organizations)}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-h3 text-ink">機構配置與 AUM 摘要</h2>
          <Link to="/l1/organizations" className="text-small text-blue-600 hover:underline">
            查看全部機構
          </Link>
        </div>
        <div className="mt-4 divide-y divide-line">
          {organizations.map((org) => (
            <Link
              key={org.id}
              to={`/l1/organizations/${org.id}`}
              className="grid gap-2 py-4 transition-colors duration-200 first:pt-0 last:pb-0 hover:bg-subtle sm:grid-cols-[1fr_auto_auto_auto] sm:items-center sm:gap-6"
            >
              <div className="flex items-center gap-2">
                <StatusBadge tone={org.status === 'signed' ? 'success' : org.status === 'negotiating' ? 'attention' : 'inactive'}>
                  {org.status === 'signed' ? '已簽署' : org.status === 'negotiating' ? '洽談中' : '已終止'}
                </StatusBadge>
                <span className="text-body font-semibold text-ink">{org.name}</span>
              </div>
              <p className="tnum text-h3 text-ink sm:text-right">{formatCurrency(org.aum)}</p>
              <p className="text-small text-muted sm:text-right">
                月變動{' '}
                <span className={(org.monthlyChangePct ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatPercent(org.monthlyChangePct ?? 0)}
                </span>
              </p>
              <p className="text-small text-muted sm:text-right">{org.employeeCount ?? 0} 位員工</p>
            </Link>
          ))}
        </div>
      </Card>

      {/* ----------------------------------------------------- Recent activity */}
      <Card>
        <h2 className="text-h3 text-ink">近期活動</h2>
        {recentActivity.length === 0 ? (
          <p className="mt-4 text-body text-muted">目前沒有活動紀錄。</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recentActivity.map((event) => (
              <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-body text-ink">{event.action}</p>
                  <p className="mt-0.5 text-small text-muted">
                    {event.organizationLabel}．{event.actor}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tnum text-small text-muted">{formatTimestamp(event.timestamp)}</span>
                  <StatusBadge tone={event.succeeded ? 'success' : 'critical'}>
                    {event.succeeded ? '成功' : '失敗'}
                  </StatusBadge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ------------------------------------------------------- Quick actions */}
      <div>
        <h2 className="text-label text-muted">快速操作</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <ButtonLink to="/l1/organizations" variant="secondary">
            新增機構
          </ButtonLink>
          <ButtonLink to="/l1/portfolios/models/new" variant="secondary">
            建立投組模型
          </ButtonLink>
          <ButtonLink to="/l1/organizations/employees" variant="secondary">
            匯入員工
          </ButtonLink>
          <ButtonLink to="/l1/operations/trades/new" variant="secondary">
            登錄交易
          </ButtonLink>
          <ButtonLink to="/l1/simulation" variant="secondary">
            執行市場模擬
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
