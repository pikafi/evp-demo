/**
 * Page header, page-level tabs, breadcrumbs, and the data-freshness stamp —
 * 06_SCREEN_SPECS.md §App shell.
 *
 * Breadcrumbs appear only on deep detail/edit pages; the header carries the page
 * title, a concise description, and at most one primary action.
 */

import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

import type { TabItem } from '@/navigation';
import { formatTimestamp } from '@/lib/format';

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="麵包屑" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-small text-muted">
        {items.map((crumb, index) => (
          <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden>/</span> : null}
            {crumb.to ? (
              <Link to={crumb.to} className="transition-colors duration-200 hover:text-ink">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-ink">{crumb.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Timestamp shown wherever financial data appears (02_FEATURES.md §Global). */
export function DataFreshness({ asOf }: { asOf: string | null }) {
  if (!asOf) return null;
  return (
    <p className="tnum text-small text-muted">資料更新時間 {formatTimestamp(asOf)}</p>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  /** At most one primary action, per 07_DESIGN_SYSTEM.md §Buttons. */
  action?: ReactNode;
  breadcrumbs?: Crumb[];
  meta?: ReactNode;
}

export function PageHeader({ title, description, action, breadcrumbs, meta }: PageHeaderProps) {
  return (
    <header className="mb-6">
      {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-h1 text-ink">{title}</h1>
          {description ? <p className="mt-1.5 max-w-2xl text-body text-muted">{description}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          {meta}
          {action}
        </div>
      </div>
    </header>
  );
}

export function PageTabs({ tabs }: { tabs: TabItem[] }) {
  if (tabs.length === 0) return null;

  return (
    <div className="mb-6 border-b border-line">
      <nav aria-label="頁面分頁">
        <ul className="flex flex-wrap items-center gap-1">
          {tabs.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  [
                    'relative inline-flex h-10 items-center px-3 text-body transition-colors duration-200',
                    'after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:rounded-full',
                    isActive
                      ? 'font-semibold text-blue-600 after:bg-blue-600'
                      : 'text-muted after:bg-transparent hover:text-ink',
                  ].join(' ')
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
