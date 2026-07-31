/**
 * Role-specific primary navigation — 06_SCREEN_SPECS.md §App shell.
 * Maximum six items, horizontal, with an explicit active state. This replaces
 * the legacy full-height dark sidebar, which is explicitly forbidden.
 *
 * Active state is computed from each item's `match` prefixes rather than from
 * its link target: several sections point at a default tab whose path is
 * narrower than the section they own (e.g. 交易作業 links to `/operations/trades`
 * but must stay active on `/operations/imports`).
 */

import { Link, useLocation } from 'react-router-dom';

import { NAVIGATION } from '@/navigation';
import type { NavItem } from '@/navigation';
import type { RoleKey } from '@/domain/types';

function isActive(item: NavItem, pathname: string): boolean {
  return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function PrimaryNav({ role }: { role: RoleKey }) {
  const { pathname } = useLocation();
  const items = NAVIGATION[role];

  return (
    <nav aria-label="主要導覽" className="h-full">
      <ul className="flex h-full items-stretch gap-1">
        {items.map((item) => {
          const active = isActive(item, pathname);
          return (
            <li key={item.key} className="flex">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={[
                  'relative flex items-center whitespace-nowrap px-2 text-body transition-colors duration-200 xl:px-3',
                  'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors after:duration-200',
                  // The bar is Alpha blue, so the active state is carried by
                  // white weight and a white underline rather than by colour.
                  active
                    ? 'font-semibold text-white after:bg-white'
                    : 'text-white/75 after:bg-transparent hover:text-white',
                ].join(' ')}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
