/**
 * Standard page frame: header, page-level tabs derived from the navigation
 * model, and the content slot. Screens compose this instead of re-deriving the
 * tab strip, so the tabs in `navigation.ts` stay the single source of truth.
 */

import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { findNavItem } from '@/navigation';
import { DataFreshness, PageHeader, PageTabs } from '@/components/shell/PageHeader';
import type { Crumb } from '@/components/shell/PageHeader';
import { useAsync } from '@/hooks/useAsync';

interface SectionPageProps {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Show the data-freshness stamp. Required wherever financial data appears. */
  showFreshness?: boolean;
  /** Hide the section tab strip (detail pages carry their own tabs). */
  hideTabs?: boolean;
  children: ReactNode;
}

export function SectionPage({
  title,
  description,
  action,
  breadcrumbs,
  showFreshness = false,
  hideTabs = false,
  children,
}: SectionPageProps) {
  const { role, adapter } = useSession();
  const { pathname } = useLocation();

  const navItem = role ? findNavItem(role, pathname) : undefined;
  const tabs = hideTabs ? [] : (navItem?.tabs ?? []);

  const { data: asOf } = useAsync(
    () => (showFreshness ? adapter.getDataFreshness() : Promise.resolve(null)),
    [adapter, showFreshness],
  );

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        action={action}
        breadcrumbs={breadcrumbs}
        meta={showFreshness ? <DataFreshness asOf={asOf} /> : undefined}
      />
      <PageTabs tabs={tabs} />
      <div className="space-y-6">{children}</div>
    </>
  );
}
