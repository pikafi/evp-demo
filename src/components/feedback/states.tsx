/**
 * Page-level loading, empty, error, and forbidden states — 02_FEATURES.md
 * §Global. Every data surface in the application must be able to render all
 * four; none of them existed in the legacy build.
 */

import type { ReactNode } from 'react';

import { Button, ButtonLink } from '@/components/ui/Button';

/* ---------------------------------------------------------------- Loading */

interface LoadingSkeletonProps {
  /** Number of placeholder rows. */
  rows?: number;
  /** Accessible description of what is loading. */
  label?: string;
}

export function LoadingSkeleton({ rows = 4, label = '載入中' }: LoadingSkeletonProps) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-4 animate-pulse rounded bg-subtle"
          style={{ width: `${100 - index * 8}%` }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Card-shaped skeleton for KPI strips and chart panels. */
export function LoadingPanel({ label = '載入中', className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={['animate-pulse rounded-panel bg-surface p-6 shadow-card', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="h-3 w-24 rounded bg-subtle" />
      <div className="mt-4 h-8 w-40 rounded bg-subtle" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ Empty */

interface EmptyStateProps {
  title: string;
  /** Say why it is empty and what to do next — never just「沒有資料」. */
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-panel border border-dashed border-line bg-surface px-6 py-12 text-center">
      <h3 className="text-h3 text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-body text-muted">{description}</p>
      {action ? <div className="mt-6 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Error */

interface ErrorStateProps {
  title?: string;
  description?: string;
  error?: Error | null;
  onRetry?: () => void;
}

export function ErrorState({
  title = '無法載入資料',
  description = '請稍後再試，或聯繫系統管理員。',
  error,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="rounded-panel bg-red-100 px-6 py-8">
      <h3 className="text-h3 text-ink">{title}</h3>
      <p className="mt-2 text-body text-muted">{description}</p>
      {error ? (
        <p className="mt-3 font-mono text-small text-muted break-words">{error.message}</p>
      ) : null}
      {onRetry ? (
        <div className="mt-5">
          <Button variant="secondary" onClick={onRetry}>
            重新載入
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------- Forbidden */

/**
 * Rendered instead of a silent redirect when a role reaches a route it may not
 * use, so permission boundaries are visible during a demo (Task 0 §7).
 */
export function ForbiddenState({ roleLabel, homeHref }: { roleLabel: string; homeHref: string }) {
  return (
    <div className="rounded-panel bg-surface px-6 py-12 text-center shadow-card">
      <p className="text-label uppercase tracking-wide text-orange-600">403</p>
      <h3 className="mt-2 text-h2 text-ink">此頁面不在您的權限範圍</h3>
      <p className="mx-auto mt-2 max-w-md text-body text-muted">
        目前身分為 {roleLabel}，無法存取此區塊。若需要此權限，請聯繫系統管理員。
      </p>
      <div className="mt-6 flex justify-center">
        <ButtonLink to={homeHref}>返回首頁</ButtonLink>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Inline alert */

type AlertTone = 'info' | 'success' | 'warning' | 'error';

const ALERT_TONES: Record<AlertTone, string> = {
  info: 'border-blue-600/30 bg-blue-100',
  success: 'border-green-600/30 bg-green-100',
  warning: 'border-orange-600/30 bg-orange-100',
  error: 'border-red-600/30 bg-red-100',
};

interface InlineAlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}

export function InlineAlert({ tone = 'info', title, children }: InlineAlertProps) {
  return (
    <div className={`rounded-lg border px-4 py-3 ${ALERT_TONES[tone]}`}>
      {title ? <p className="text-body font-semibold text-ink">{title}</p> : null}
      <div className="text-small text-muted">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------ Status badge */

export type StatusTone = 'success' | 'attention' | 'critical' | 'info' | 'inactive';

const STATUS_TONES: Record<StatusTone, string> = {
  success: 'bg-green-100 text-green-600',
  attention: 'bg-orange-100 text-orange-600',
  critical: 'bg-red-100 text-red-600',
  info: 'bg-blue-100 text-blue-600',
  inactive: 'bg-subtle text-muted',
};

export function StatusBadge({ tone = 'info', children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-label ${STATUS_TONES[tone]}`}
    >
      {children}
    </span>
  );
}
