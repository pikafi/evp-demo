/**
 * Chart container — 09_CHART_AND_DATA_REQUIREMENTS.md §Shared rules:
 * "Every chart includes unit, period, and freshness" and "Empty charts must
 * explain why data is unavailable."
 */

import type { ReactNode } from 'react';

import { Card } from '@/components/ui/Card';
import { formatTimestamp } from '@/lib/format';

interface ChartPanelProps {
  title: string;
  description?: string;
  /** e.g. 「新臺幣」 — always state what the axis numbers mean. */
  unit: string;
  /** e.g. 「2025/07 – 2026/07」 */
  period: string;
  asOf?: string | null;
  action?: ReactNode;
  /** Rendered instead of the chart, explaining why there is nothing to draw. */
  emptyReason?: string;
  children: ReactNode;
}

export function ChartPanel({
  title,
  description,
  unit,
  period,
  asOf,
  action,
  emptyReason,
  children,
}: ChartPanelProps) {
  return (
    <Card>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-h3 text-ink">{title}</h2>
          {description ? <p className="mt-1 text-small text-muted">{description}</p> : null}
        </div>
        {action}
      </header>

      {emptyReason ? (
        <div className="rounded-lg border border-dashed border-line bg-subtle px-6 py-12 text-center">
          <p className="text-body text-muted">{emptyReason}</p>
        </div>
      ) : (
        children
      )}

      <footer className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">
        <span>單位：{unit}</span>
        <span>期間：{period}</span>
        {asOf ? <span className="tnum">資料更新時間 {formatTimestamp(asOf)}</span> : null}
      </footer>
    </Card>
  );
}
