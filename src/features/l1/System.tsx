/**
 * L1 System — 06_SCREEN_SPECS.md §L1 System. Four tabs share this file,
 * matching the multi-export convention already used by
 * `features/personal/Profile.tsx`:
 *  - `SystemMonitoring`     /l1/system
 *  - `SystemNotifications`  /l1/system/notifications
 *  - `SystemSettings`       /l1/system/settings
 *  - `SystemAudit`          /l1/system/audit
 */

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { useSession } from '@/auth/RoleContext';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, NumberInput, RadioCardGroup, SelectInput, TextInput } from '@/components/ui/Field';
import { ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { ChartPanel } from '@/components/charts/ChartPanel';
import { AXIS_PROPS, GRID_PROPS, TOOLTIP_CONTENT_STYLE } from '@/components/charts/theme';
import { useAsync } from '@/hooks/useAsync';
import { useAuditEvents, useDataFreshness, useOrganizations } from '@/features/company/useCompany';
import { formatCurrency, formatPercent, formatTimestamp } from '@/lib/format';
import type { AuditEvent, Notification, Organization } from '@/domain/types';

/* ============================================================
   1. Global monitoring
   ============================================================ */

export function SystemMonitoring() {
  const { adapter, scope } = useSession();
  const organizations = useOrganizations();
  const notifications = useAsync(
    () => (scope ? adapter.listNotifications(scope) : Promise.resolve([])),
    [adapter, scope],
  );
  const freshness = useDataFreshness();

  const loading = organizations.status === 'loading' || notifications.status === 'loading';
  const failed = organizations.status === 'error' || notifications.status === 'error';

  return (
    <SectionPage title="全域監控" description="平台層級的資產、成長與營運狀態。" showFreshness>
      {loading ? <LoadingSkeleton rows={8} label="載入全域監控資料" /> : null}
      {failed ? (
        <ErrorState
          title="無法載入全域監控資料"
          error={organizations.error ?? notifications.error}
          onRetry={() => {
            organizations.reload();
            notifications.reload();
          }}
        />
      ) : null}
      {organizations.data && notifications.data ? (
        <MonitoringBody organizations={organizations.data} notifications={notifications.data} asOf={freshness.data} />
      ) : null}
    </SectionPage>
  );
}

function MonitoringBody({
  organizations,
  notifications,
  asOf,
}: {
  organizations: Organization[];
  notifications: Notification[];
  asOf: string | null;
}) {
  const totalAum = organizations.reduce((sum, org) => sum + org.aum, 0);
  const chartData = organizations.map((org) => ({ name: org.name, changePct: org.monthlyChangePct ?? 0 }));

  return (
    <div className="space-y-8">
      <Card>
        <h2 className="text-label text-muted">平台總 AUM</h2>
        <p className="tnum mt-2 text-display text-ink">{formatCurrency(totalAum)}</p>
        <p className="mt-2 text-small text-muted">跨 {organizations.length} 個機構加總。</p>
      </Card>

      <ChartPanel
        title="各機構月 AUM 成長"
        description="正值以紅色、負值以綠色標示（依台股慣例）。"
        unit="百分比"
        period="本月"
        asOf={asOf}
      >
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 12 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="name" {...AXIS_PROPS} />
              <YAxis {...AXIS_PROPS} width={56} tickFormatter={(v: number) => `${v}%`} />
              <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} formatter={(value) => [formatPercent(Number(value ?? 0)), '月變動']} />
              <Bar dataKey="changePct" radius={[4, 4, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.changePct >= 0 ? 'var(--color-red-600)' : 'var(--color-green-600)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      <Card>
        <h2 className="text-h3 text-ink">營運警示</h2>
        {notifications.length === 0 ? (
          <p className="mt-3 text-body text-muted">目前沒有待處理的營運警示。</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {notifications.map((n) => (
              <li key={n.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-body text-ink">{n.title}</p>
                  {n.body ? <p className="mt-0.5 text-small text-muted">{n.body}</p> : null}
                </div>
                <StatusBadge tone={n.severity === 'error' ? 'critical' : n.severity === 'warning' ? 'attention' : n.severity === 'success' ? 'success' : 'info'}>
                  {n.severity === 'error' ? '錯誤' : n.severity === 'warning' ? '警示' : n.severity === 'success' ? '完成' : '資訊'}
                </StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="text-h3 text-ink">資料同步狀態</h2>
        <div className="mt-3 flex items-center gap-2">
          <StatusBadge tone="success">同步正常</StatusBadge>
          <span className="text-small text-muted">
            {asOf ? `最後同步時間 ${formatTimestamp(asOf)}` : '尚無同步紀錄'}
          </span>
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   2. Notifications
   ============================================================ */

type SendRule = 'all' | 'important' | 'none';

export function SystemNotifications() {
  const { adapter, scope } = useSession();
  const { data, status, error, reload } = useAsync(
    () => (scope ? adapter.listNotifications(scope) : Promise.resolve([])),
    [adapter, scope],
  );
  const [rule, setRule] = useState<SendRule>('important');
  const [saved, setSaved] = useState(false);

  return (
    <SectionPage title="通知" description="系統通知與寄送規則。">
      {status === 'loading' ? <LoadingSkeleton rows={4} label="載入通知" /> : null}
      {status === 'error' ? <ErrorState title="無法載入通知" error={error} onRetry={reload} /> : null}
      {data ? (
        <div className="space-y-6">
          <Card>
            <h2 className="text-h3 text-ink">通知清單</h2>
            {data.length === 0 ? (
              <p className="mt-3 text-body text-muted">目前沒有通知。</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {data.map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-body text-ink">{n.title}</p>
                      <p className="mt-0.5 text-small text-muted">{formatTimestamp(n.createdAt)}</p>
                    </div>
                    <StatusBadge tone={n.readAt ? 'inactive' : 'attention'}>{n.readAt ? '已讀' : '未讀'}</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="text-h3 text-ink">通知寄送規則</h2>
            <div className="mt-4">
              <RadioCardGroup
                legend="通知寄送規則"
                value={rule}
                onChange={(next) => {
                  setRule(next);
                  setSaved(false);
                }}
                columns={3}
                options={[
                  { value: 'all', label: '全部通知', description: '交易、匯入、警示與月報都寄送。' },
                  { value: 'important', label: '僅重要事項', description: '偏離率警示、失敗交易與權限變更。' },
                  { value: 'none', label: '不寄送', description: '僅在平台內顯示通知。' },
                ]}
              />
            </div>
            {saved ? (
              <div className="mt-4">
                <InlineAlert tone="success">寄送規則已儲存。</InlineAlert>
              </div>
            ) : null}
            <div className="mt-4">
              <Button onClick={() => setSaved(true)}>儲存設定</Button>
            </div>
          </Card>
        </div>
      ) : null}
    </SectionPage>
  );
}

/* ============================================================
   3. Settings
   ============================================================ */

export function SystemSettings() {
  const [reportFrequency, setReportFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [recipient, setRecipient] = useState('manager@alpha-fund.example');
  const [autoSync, setAutoSync] = useState(true);
  const [thresholdPct, setThresholdPct] = useState<number | null>(3);
  const [saved, setSaved] = useState(false);

  const save = () => setSaved(true);

  return (
    <SectionPage title="系統設定" description="平台層級參數與排程設定。">
      <div className="space-y-6">
        {saved ? <InlineAlert tone="success">系統設定已儲存。</InlineAlert> : null}

        <Card>
          <h2 className="text-h3 text-ink">配置偏離警示門檻</h2>
          <p className="mt-1 text-small text-muted">超過此門檻的員工帳戶會出現在總覽的未處理警示中。</p>
          <div className="mt-4 max-w-xs">
            <Field label="門檻">
              {({ id }) => (
                <NumberInput
                  id={id}
                  value={thresholdPct}
                  onChange={(v) => {
                    setThresholdPct(v);
                    setSaved(false);
                  }}
                  unit="%"
                  min={0}
                  max={100}
                  step={0.5}
                />
              )}
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="text-h3 text-ink">排程報表設定</h2>
          <div className="mt-4 space-y-5">
            <div>
              <p className="mb-2 text-small font-medium text-ink">報表頻率</p>
              <RadioCardGroup
                legend="報表頻率"
                value={reportFrequency}
                onChange={(next) => {
                  setReportFrequency(next);
                  setSaved(false);
                }}
                columns={3}
                options={[
                  { value: 'daily', label: '每日' },
                  { value: 'weekly', label: '每週' },
                  { value: 'monthly', label: '每月' },
                ]}
              />
            </div>
            <div className="max-w-sm">
              <Field label="收件者電子郵件" required>
                {({ id }) => (
                  <TextInput
                    id={id}
                    type="email"
                    value={recipient}
                    onChange={(v) => {
                      setRecipient(v);
                      setSaved(false);
                    }}
                  />
                )}
              </Field>
            </div>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => {
                  setAutoSync(e.target.checked);
                  setSaved(false);
                }}
                className="h-4 w-4 accent-blue-600"
              />
              <span className="text-body text-ink">啟用自動資料同步</span>
            </label>
          </div>
        </Card>

        <div>
          <Button onClick={save}>儲存設定</Button>
        </div>
      </div>
    </SectionPage>
  );
}

/* ============================================================
   4. Audit log
   ============================================================ */

export function SystemAudit() {
  const { data, status, error, reload } = useAuditEvents();

  return (
    <SectionPage title="稽核紀錄" description="操作稽核與資料同步狀態。">
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入稽核紀錄" /> : null}
      {status === 'error' ? <ErrorState title="無法載入稽核紀錄" error={error} onRetry={reload} /> : null}
      {data ? <AuditBody events={data} /> : null}
    </SectionPage>
  );
}

function AuditBody({ events }: { events: AuditEvent[] }) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<'all' | 'success' | 'failed'>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return events.filter((event) => {
      if (result === 'success' && !event.succeeded) return false;
      if (result === 'failed' && event.succeeded) return false;
      if (!needle) return true;
      return `${event.action} ${event.actor} ${event.organizationLabel}`.toLowerCase().includes(needle);
    });
  }, [events, query, result]);

  const exportCsv = () => {
    const header = ['時間', '機構', '操作', '執行者', '結果'];
    const rows = filtered.map((event) => [
      event.timestamp,
      event.organizationLabel,
      event.action,
      event.actor,
      event.succeeded ? '成功' : '失敗',
    ]);
    const content = [header, ...rows].map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = '稽核紀錄.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="操作、執行者或機構"
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">結果</span>
            <SelectInput
              id="audit-result"
              value={result}
              onChange={setResult}
              options={[
                { value: 'all', label: '全部' },
                { value: 'success', label: '成功' },
                { value: 'failed', label: '失敗' },
              ]}
            />
          </label>
          <div className="flex-1" />
          <Button variant="secondary" onClick={exportCsv}>
            匯出 CSV
          </Button>
        </div>
      </Card>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-small">
            <thead>
              <tr className="border-b border-line text-left text-label text-muted">
                <th className="px-4 py-3 font-semibold">時間</th>
                <th className="px-4 py-3 font-semibold">機構</th>
                <th className="px-4 py-3 font-semibold">操作</th>
                <th className="px-4 py-3 font-semibold">執行者</th>
                <th className="px-4 py-3 font-semibold">結果</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((event) => (
                <tr key={event.id} className="border-b border-line">
                  <td className="tnum px-4 py-3 text-muted">{formatTimestamp(event.timestamp)}</td>
                  <td className="px-4 py-3 text-ink">{event.organizationLabel}</td>
                  <td className="px-4 py-3 text-ink">{event.action}</td>
                  <td className="px-4 py-3 text-ink">{event.actor}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={event.succeeded ? 'success' : 'critical'}>{event.succeeded ? '成功' : '失敗'}</StatusBadge>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-small text-muted">
                    沒有符合條件的紀錄。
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
