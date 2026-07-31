/**
 * Application shell layout. Everything inside a role prefix renders here.
 *
 * Layout constants come from 07_DESIGN_SYSTEM.md: 1280px content max width,
 * 32px horizontal padding at desktop and 24px below, 24px section gap.
 *
 * The skip link (Task 7 §keyboard navigation) is the first focusable element
 * on every page. Without it a keyboard user tabs through the wordmark, six nav
 * items, search, help, notifications, the role switcher and the user menu
 * before reaching content — on every navigation. It is visually hidden until
 * focused, then appears as a normal control.
 */

import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';

import { AppHeader } from '@/components/shell/AppHeader';
import { TourOverlay } from '@/features/tour/TourOverlay';

/** `children` is for standalone pages (404); nested routes use the outlet. */
export function AppLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-app">
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-surface px-4 py-2 text-body font-semibold text-blue-600 shadow-float focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-3 focus-visible:z-50"
      >
        跳至主要內容
      </a>
      <AppHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-(--content-max-width) px-6 py-8 outline-none xl:px-8"
      >
        {children ?? <Outlet />}
      </main>
      <TourOverlay />
    </div>
  );
}
