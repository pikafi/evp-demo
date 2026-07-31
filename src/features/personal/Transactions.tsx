/**
 * L3 transactions — 06_SCREEN_SPECS.md §L3 Transactions.
 * Search and filters, expandable detail, evidence download, source labels,
 * and explicit empty and failed states.
 */

import { useMemo, useState } from 'react';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingSkeleton,
  StatusBadge,
} from '@/components/feedback/states';
import type { StatusTone } from '@/components/feedback/states';
import { useSession } from '@/auth/RoleContext';
import { useEmployeeId, useTransactions } from '@/features/personal/usePersonal';
import { formatCurrency, formatDate, formatTimestamp } from '@/lib/format';
import type { ContributionSource, Transaction, TransactionStatus } from '@/domain/types';

const STATUS_LABEL: Record<TransactionStatus, string> = {
  confirmed: '已確認',
  pending: '處理中',
  failed: '失敗',
};

const STATUS_TONE: Record<TransactionStatus, StatusTone> = {
  confirmed: 'success',
  pending: 'attention',
  failed: 'critical',
};

const SOURCE_LABEL: Record<ContributionSource, string> = {
  employer: '機構(公司)',
  employee: '個人自提',
};

type SourceFilter = ContributionSource | 'all';
type StatusFilter = TransactionStatus | 'all';

export function Transactions() {
  const { data, status, error, reload } = useTransactions();

  return (
    <SectionPage title="成交明細" description="查詢個人交易紀錄並下載交易憑證。" showFreshness>
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入成交明細" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入成交明細" error={error} onRetry={reload} />
      ) : null}
      {data ? <TransactionsBody transactions={data} /> : null}
    </SectionPage>
  );
}

function TransactionsBody({ transactions }: { transactions: Transaction[] }) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<SourceFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return transactions.filter((transaction) => {
      if (source !== 'all' && transaction.source !== source) return false;
      if (statusFilter !== 'all' && transaction.status !== statusFilter) return false;
      if (!needle) return true;
      return [
        transaction.id,
        transaction.type,
        transaction.securityLabel,
        transaction.securityCode ?? '',
        transaction.detail?.reference ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [transactions, query, source, statusFilter]);

  const failedCount = transactions.filter((item) => item.status === 'failed').length;
  const hasFilters = query.trim() !== '' || source !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setSource('all');
    setStatusFilter('all');
  };

  if (transactions.length === 0) {
    return (
      <EmptyState
        title="尚無交易紀錄"
        description="您的第一筆提撥完成後，交易明細會顯示在這裡，並可下載交易憑證。"
      />
    );
  }

  return (
    <>
      {failedCount > 0 ? (
        <InlineAlert tone="error" title={`有 ${failedCount} 筆交易未完成`}>
          失敗的交易不會扣款，也不會投入投資組合。系統會於下一個交易日重新嘗試；若持續失敗請聯繫公司人資。
        </InlineAlert>
      ) : null}

      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <label className="min-w-56 flex-1">
            <span className="mb-1.5 block text-small font-medium text-ink">搜尋</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="交易編號、標的或憑證編號"
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
          </label>

          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">資金來源</span>
            <select
              value={source}
              onChange={(event) => setSource(event.target.value as SourceFilter)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="all">全部</option>
              <option value="employer">機構(公司)</option>
              <option value="employee">個人自提</option>
            </select>
          </label>

          <label>
            <span className="mb-1.5 block text-small font-medium text-ink">狀態</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="h-10 rounded-lg border border-line bg-surface px-3 text-body text-ink"
            >
              <option value="all">全部</option>
              <option value="confirmed">已確認</option>
              <option value="pending">處理中</option>
              <option value="failed">失敗</option>
            </select>
          </label>

          {hasFilters ? (
            <Button variant="tertiary" onClick={clearFilters}>
              清除條件
            </Button>
          ) : null}
        </div>

        <p className="mt-4 text-small text-muted">
          共 {filtered.length} 筆
          {hasFilters ? `（全部 ${transactions.length} 筆）` : ''}
        </p>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="沒有符合條件的交易"
          description="請調整搜尋關鍵字或篩選條件後再試一次。"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              清除條件
            </Button>
          }
        />
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-small">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="px-4 py-3 font-semibold">日期</th>
                  <th className="px-4 py-3 font-semibold">交易編號</th>
                  <th className="px-4 py-3 font-semibold">資金來源</th>
                  <th className="px-4 py-3 font-semibold">交易類型</th>
                  <th className="px-4 py-3 font-semibold">標的</th>
                  <th className="px-4 py-3 text-right font-semibold">金額</th>
                  <th className="px-4 py-3 font-semibold">狀態</th>
                  <th className="px-4 py-3 font-semibold">明細</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    expanded={expanded === transaction.id}
                    onToggle={() =>
                      setExpanded(expanded === transaction.id ? null : transaction.id)
                    }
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

function TransactionRow({
  transaction,
  expanded,
  onToggle,
}: {
  transaction: Transaction;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { adapter } = useSession();
  const employeeId = useEmployeeId();
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const detailId = `transaction-detail-${transaction.id}`;

  const download = async () => {
    if (!employeeId) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const evidence = await adapter.getTransactionEvidence(employeeId, transaction.id);
      const blob = new Blob([evidence.content], { type: evidence.mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = evidence.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : '下載失敗。');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <tr className={`border-b border-line ${expanded ? 'bg-subtle' : ''}`}>
        <td className="tnum px-4 py-3 text-ink">{formatDate(transaction.date)}</td>
        <td className="px-4 py-3 text-ink">{transaction.id}</td>
        <td className="px-4 py-3 text-ink">{SOURCE_LABEL[transaction.source]}</td>
        <td className="px-4 py-3 text-ink">{transaction.type}</td>
        <td className="px-4 py-3 text-ink">{transaction.securityLabel}</td>
        <td className="tnum px-4 py-3 text-right text-ink">
          {formatCurrency(transaction.amount)}
        </td>
        <td className="px-4 py-3">
          <StatusBadge tone={STATUS_TONE[transaction.status]}>
            {STATUS_LABEL[transaction.status]}
          </StatusBadge>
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
          <td colSpan={8} className="px-4 py-4">
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-label text-muted">申請日期</dt>
                <dd className="tnum mt-1 text-body text-ink">
                  {transaction.detail?.appliedAt ? formatDate(transaction.detail.appliedAt) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-label text-muted">完成時間</dt>
                <dd className="tnum mt-1 text-body text-ink">
                  {transaction.detail?.settledAt
                    ? formatTimestamp(transaction.detail.settledAt)
                    : '尚未完成'}
                </dd>
              </div>
              <div>
                <dt className="text-label text-muted">憑證編號</dt>
                <dd className="mt-1 text-body text-ink">{transaction.detail?.reference ?? '—'}</dd>
              </div>
            </dl>

            {transaction.status === 'failed' ? (
              <div className="mt-4">
                <InlineAlert tone="error" title="這筆交易未成功">
                  款項未扣除、未投入投資組合。系統會於下一個交易日重新嘗試。
                </InlineAlert>
              </div>
            ) : null}

            {transaction.status === 'pending' ? (
              <div className="mt-4">
                <InlineAlert tone="warning" title="這筆交易處理中">
                  將於下一個交易日執行，完成後可在此下載交易憑證。
                </InlineAlert>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={download}
                disabled={transaction.status !== 'confirmed' || downloading}
              >
                {downloading ? '產生中…' : '下載交易憑證'}
              </Button>
              {transaction.status !== 'confirmed' ? (
                <span className="text-small text-muted">僅已確認的交易可下載憑證。</span>
              ) : null}
            </div>

            {downloadError ? (
              <p role="alert" className="mt-3 text-small text-red-600">
                {downloadError}
              </p>
            ) : null}
          </td>
        </tr>
      ) : null}
    </>
  );
}
