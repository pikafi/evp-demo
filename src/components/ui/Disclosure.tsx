/**
 * Disclosure — collapsed-by-default container for assumptions/methodology
 * copy that would otherwise compete with primary figures for attention.
 * Native <details>/<summary> so expand/collapse, keyboard and screen-reader
 * behavior come for free.
 */

import type { ReactNode } from 'react';

interface DisclosureProps {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function Disclosure({ label, children, defaultOpen = false }: DisclosureProps) {
  return (
    <details className="group" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-small text-muted transition-colors duration-150 hover:text-ink">
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-open:rotate-90"
        >
          <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {label}
      </summary>
      <div className="mt-2 max-w-2xl pl-5 text-small text-muted">{children}</div>
    </details>
  );
}
