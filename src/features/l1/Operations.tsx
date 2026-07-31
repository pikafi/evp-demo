/**
 * L1 Operations — 06_SCREEN_SPECS.md §L1 Trade entry / Trade history /
 * Import history. Trade entry and history reuse `features/company/{TradeEntry,
 * TradeHistory}.tsx` with an organization picker instead of duplicating the
 * stepper and table; import history is new (no L2 equivalent screen tracks
 * import runs as their own list).
 */

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/feedback/states';
import { TradeEntry } from '@/features/company/TradeEntry';
import { TradeHistory } from '@/features/company/TradeHistory';
import { useImportResults, useOrganizations } from '@/features/company/useCompany';
import { formatTimestamp } from '@/lib/format';
import type { ImportKind, ImportResult } from '@/domain/types';

const KIND_LABEL: Record<ImportKind, string> = { employees: '員工名單', trades: '交易批次', advice: '試算金額' };

/* ============================================================
   Trade entry / history — thin wrappers supplying the organization list
   ============================================================ */

export function L1TradeEntry() {
  const { data, status, error, reload } = useOrganizations();

  if (status === 'loading') return <LoadingSkeleton rows={6} label="載入機構列表" />;
  if (status === 'error' || !data) return <ErrorState title="無法載入機構列表" error={error} onRetry={reload} />;
  if (data.length === 0) {
    return (
      <SectionPage title="新增交易批次" description="登錄買賣成交回報並送出批次。">
        <ErrorState title="尚未建立任何機構" description="請先於「機構」新增至少一個客戶機構，才能登錄交易。" />
      </SectionPage>
    );
  }
  return <TradeEntry organizations={data} basePath="/l1" />;
}

export function L1TradeHistory() {
  const { data, status, error, reload } = useOrganizations();

  if (status === 'loading') return <LoadingSkeleton rows={6} label="載入機構列表" />;
  if (status === 'error') return <ErrorState title="無法載入機構列表" error={error} onRetry={reload} />;
  return <TradeHistory organizations={data ?? []} basePath="/l1" />;
}

/* ============================================================
   Import history
   ============================================================ */

export function ImportHistory() {
  const { data, status, error, reload } = useImportResults();

  return (
    <SectionPage title="匯入紀錄" description="查詢員工、交易與試算資料的匯入歷程。">
      {status === 'loading' ? <LoadingSkeleton rows={4} label="載入匯入紀錄" /> : null}
      {status === 'error' ? <ErrorState title="無法載入匯入紀錄" error={error} onRetry={reload} /> : null}
      {data ? <ImportHistoryBody results={data} /> : null}
    </SectionPage>
  );
}

function downloadErrorRows(result: ImportResult) {
  const lines = [
    `匯入錯誤列 / Import Error Rows`,
    '（示範文件：本檔案由前端依畫面資料產生，尚未串接正式文件服務）',
    '',
    `檔名\t${result.fileName}`,
    `類型\t${KIND_LABEL[result.kind]}`,
    `總筆數\t${result.totalRows}`,
    `成功\t${result.validRows}`,
    `失敗\t${result.invalidRows}`,
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${result.fileName}.errors.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function ImportHistoryBody({ results }: { results: ImportResult[] }) {
  const sorted = [...results].sort((a, b) => ((a.importedAt ?? '') < (b.importedAt ?? '') ? 1 : -1));

  return (
    <Card padding="none">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-small">
          <thead>
            <tr className="border-b border-line text-left text-label text-muted">
              <th className="px-4 py-3 font-semibold">匯入類型</th>
              <th className="px-4 py-3 font-semibold">檔名</th>
              <th className="px-4 py-3 text-right font-semibold">總筆數</th>
              <th className="px-4 py-3 text-right font-semibold">成功</th>
              <th className="px-4 py-3 text-right font-semibold">失敗</th>
              <th className="px-4 py-3 font-semibold">執行者</th>
              <th className="px-4 py-3 font-semibold">時間</th>
              <th className="px-4 py-3 font-semibold">錯誤列</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((result, index) => (
              <tr key={`${result.fileName}-${index}`} className="border-b border-line">
                <td className="px-4 py-3 text-ink">{KIND_LABEL[result.kind]}</td>
                <td className="px-4 py-3 text-ink">{result.fileName}</td>
                <td className="tnum px-4 py-3 text-right text-ink">{result.totalRows}</td>
                <td className="tnum px-4 py-3 text-right text-green-600">{result.validRows}</td>
                <td className="tnum px-4 py-3 text-right">
                  {result.invalidRows > 0 ? (
                    <StatusBadge tone="critical">{result.invalidRows}</StatusBadge>
                  ) : (
                    <span className="text-muted">0</span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink">{result.importedBy ?? '—'}</td>
                <td className="tnum px-4 py-3 text-muted">{result.importedAt ? formatTimestamp(result.importedAt) : '—'}</td>
                <td className="px-4 py-3">
                  {result.invalidRows > 0 ? (
                    <button type="button" onClick={() => downloadErrorRows(result)} className="text-small text-blue-600 hover:underline">
                      下載錯誤列
                    </button>
                  ) : (
                    <span className="text-small text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-small text-muted">
                  尚無匯入紀錄。
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
