/**
 * L2 trade history — 06_SCREEN_SPECS.md §L1 Trade history, reused for L2.
 * Search, date/source/type/status filters, expandable batch detail, evidence
 * download, and a retry affordance for failed/draft batches.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState, InlineAlert, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import type { StatusTone } from '@/components/feedback/states';
import { useTradeBatches } from '@/features/company/useCompany';
import { formatCurrency, formatDate } from '@/lib/format';
import type { ContributionSource, Organization, TradeBatch, TradeBatchStatus } from '@/domain/types';

const STATUS_LABEL: Record<TradeBatchStatus, string> = { draft: '草稿', submitted: '已送出', settled: '已結算', failed: '失敗' };
const STATUS_TONE: Record<TradeBatchStatus, StatusTone> = { draft: 'inactive', submitted: 'attention', settled: 'success', failed: 'critical' };
const SOURCE_LABEL: Record<ContributionSource, string> = { employer: '機構(公司)', employee: '個人自提' };

interface TradeHistoryProps {
  /** When provided (L1), adds an organization column and filter across every organization's batches. */
  organizations?: Organization[];
  /** Route prefix for the 「新增交易批次」 actions. Defaults to the L2 path. */
  basePath?: string;
}

export function TradeHistory({ organizations, basePath = '/l2' }: TradeHistoryProps) {
  const { data, status, error, reload } = useTradeBatches();

  return (
    <SectionPage
      title="交易紀錄"
      description="查詢已登錄的成交批次與執行狀態。"
      showFreshness
      action={<ButtonLink to={`${basePath}/operations/trades/new`}>新增交易批次</ButtonLink>}
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入交易紀錄" /> : null}
      {status === 'error' ? <ErrorState title="無法載入交易紀錄" error={error} onRetry={reload} /> : null}
      {data ? <HistoryBody batches={data} organizations={organizations} basePath={basePath} /> : null}
    </SectionPage>
  );
}

function HistoryBody({
  batches,
  organizations,
  basePath,
}: {
  batches: TradeBatch[];
  organizations?: Organization[];
  basePath: string;
}) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<ContributionSource | 'all'>('all');
  const [status, setStatus] = useState<TradeBatchStatus | 'all'>('all');
  const [organizationId, setOrganizationId] = useState<string | 'all'>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const orgNameById = useMemo(
    () => new Map((organizations ?? []).map((org) => [org.id, org.name])),
    [organizations],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return batches.filter((batch) => {
      if (source !== 'all' && batch.contributionSource !== source) return false;
      if (status !== 'all' && batch.status !== status) return false;
      if (organizationId !== 'all' && batch.organizationId !== organizationId) return false;
      if (!needle) return true;
      return [batch.id, ...batch.lines.map((l) => l.employeeLabel)].join(' ').toLowerCase().includes(needle);
    });
  }, [batches, query, source, status, organizationId]);

  const hasFilters = query.trim() !== '' || source !== 'all' || status !== 'all' || organizationId !== 'all';
  const clear = () => {
    setQuery('');
    setSource('all');
    setStatus('all');
    setOrganizationId('all');
  };

  if (batches.length === 0) {
    return (
      <EmptyState
        title="尚無交易紀錄"
        description="登錄第一筆交易後，批次紀錄會顯示在這裡。"
        action={<ButtonLink to={`${basePath}/operations/trades/new`}>新增交易批次</ButtonLink>}
      />
    );
  }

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
              placeholder="批次編號或員工姓名"
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">資金來源</span>
            <select value={source} onChange={(e) => setSource(e.target.value as typeof source)} className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink">
              <option value="all">全部</option>
              <option value="employer">機構(公司)</option>
              <option value="employee">個人自提</option>
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">狀態</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink">
              <option value="all">全部</option>
              <option value="draft">草稿</option>
              <option value="submitted">已送出</option>
              <option value="settled">已結算</option>
              <option value="failed">失敗</option>
            </select>
          </label>
          {organizations ? (
            <label>
              <span className="mb-1.5 block text-small font-medium text-ink">機構</span>
              <select
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
              >
                <option value="all">全部機構</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {hasFilters ? (
            <Button variant="tertiary" onClick={clear}>
              清除條件
            </Button>
          ) : null}
        </div>
        <p className="mt-4 text-small text-muted">
          共 {filtered.length} 筆{hasFilters ? `（全部 ${batches.length} 筆）` : ''}
        </p>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="沒有符合條件的批次" description="請調整搜尋關鍵字或篩選條件。" action={<Button variant="secondary" onClick={clear}>清除條件</Button>} />
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-small">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="px-4 py-3 font-semibold">批次編號</th>
                  {organizations ? <th className="px-4 py-3 font-semibold">機構</th> : null}
                  <th className="px-4 py-3 font-semibold">日期</th>
                  <th className="px-4 py-3 font-semibold">買賣別</th>
                  <th className="px-4 py-3 font-semibold">資金來源</th>
                  <th className="px-4 py-3 text-right font-semibold">參與人數</th>
                  <th className="px-4 py-3 text-right font-semibold">金額</th>
                  <th className="px-4 py-3 font-semibold">狀態</th>
                  <th className="px-4 py-3 font-semibold">明細</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((batch) => (
                  <BatchRow
                    key={batch.id}
                    batch={batch}
                    organizationName={organizations ? (orgNameById.get(batch.organizationId) ?? batch.organizationId) : undefined}
                    basePath={basePath}
                    expanded={expanded === batch.id}
                    onToggle={() => setExpanded(expanded === batch.id ? null : batch.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function BatchRow({
  batch,
  organizationName,
  basePath,
  expanded,
  onToggle,
}: {
  batch: TradeBatch;
  organizationName?: string;
  basePath: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const detailId = `batch-detail-${batch.id}`;
  const columnCount = organizationName !== undefined ? 9 : 8;

  const downloadEvidence = () => {
    const lines = [
      '成交批次憑證 / Trade Batch Evidence',
      '（示範文件：本檔案由前端依畫面資料產生，尚未串接正式文件服務）',
      '',
      `批次編號\t${batch.id}`,
      `交易日期\t${batch.tradeDate}`,
      `買賣別\t${batch.direction === 'buy' ? '買入' : '賣出'}`,
      `資金來源\t${SOURCE_LABEL[batch.contributionSource]}`,
      `參與人數\t${batch.participantCount}`,
      `合計金額\t${formatCurrency(batch.totalAmount)}`,
      `狀態\t${STATUS_LABEL[batch.status]}`,
      '',
      '明細：',
      ...batch.lines.map((line) => `${line.employeeLabel}\t${line.securityCode}\t${line.direction === 'buy' ? '買' : '賣'}\t${formatCurrency(line.amount)}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${batch.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <tr className={`border-b border-line ${expanded ? 'bg-subtle' : ''}`}>
        <td className="px-4 py-3 text-ink">{batch.id}</td>
        {organizationName !== undefined ? <td className="px-4 py-3 text-ink">{organizationName}</td> : null}
        <td className="tnum px-4 py-3 text-ink">{formatDate(batch.tradeDate)}</td>
        <td className="px-4 py-3 text-ink">{batch.direction === 'buy' ? '買入' : '賣出'}</td>
        <td className="px-4 py-3 text-ink">{SOURCE_LABEL[batch.contributionSource]}</td>
        <td className="tnum px-4 py-3 text-right text-ink">{batch.participantCount}</td>
        <td className="tnum px-4 py-3 text-right text-ink">{formatCurrency(batch.totalAmount)}</td>
        <td className="px-4 py-3">
          <StatusBadge tone={STATUS_TONE[batch.status]}>{STATUS_LABEL[batch.status]}</StatusBadge>
        </td>
        <td className="px-4 py-3">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={detailId}
            className="text-small text-blue-600 transition-colors duration-200 hover:underline"
          >
            {expanded ? '收合' : '展開'}
          </button>
        </td>
      </tr>

      {expanded ? (
        <tr id={detailId} className="border-b border-line bg-subtle">
          <td colSpan={columnCount} className="px-4 py-4">
            {batch.status === 'failed' ? (
              <div className="mb-4">
                <InlineAlert tone="error" title="此批次執行失敗">
                  請確認參與員工的帳戶狀態後，於「新增交易批次」重新登錄。
                </InlineAlert>
              </div>
            ) : null}
            {batch.status === 'draft' ? (
              <div className="mb-4">
                <InlineAlert tone="warning" title="此批次尚未送出">
                  仍為草稿狀態，請於「新增交易批次」完成送出，或忽略此草稿。
                </InlineAlert>
              </div>
            ) : null}

            <table className="w-full min-w-[480px] border-collapse text-small">
              <thead>
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="py-2 pr-3 font-semibold">員工</th>
                  <th className="py-2 pr-3 font-semibold">標的</th>
                  <th className="py-2 text-right font-semibold">金額</th>
                </tr>
              </thead>
              <tbody>
                {batch.lines.map((line) => (
                  <tr key={line.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-3 text-ink">{line.employeeLabel}</td>
                    <td className="py-2 pr-3 text-ink">
                      {line.securityCode}
                      {line.securityName ? <span className="ml-1.5 text-muted">{line.securityName}</span> : null}
                    </td>
                    <td className="tnum py-2 text-right text-ink">{formatCurrency(line.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={downloadEvidence}>
                下載交易憑證
              </Button>
              {batch.status === 'failed' || batch.status === 'draft' ? (
                <Link to={`${basePath}/operations/trades/new`} className="text-small text-blue-600 hover:underline">
                  重新登錄
                </Link>
              ) : null}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
