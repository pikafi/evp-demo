/**
 * Compact top application bar — 06_SCREEN_SPECS.md §App shell.
 *
 * ~64px tall, logo at left, at most six primary nav items, and help /
 * notifications / user menu / demo role switcher at right. The legacy
 * full-height dark sidebar is deliberately not reproduced.
 *
 * The bar is Alpha blue rather than white, so the brand is present on every
 * screen instead of only wherever a page happens to use it. The right-hand
 * controls keep their white surfaces — white pills on blue stay legible and
 * their dropdowns are unchanged — so only the wordmark, the logo mark and
 * `PrimaryNav` needed inverting.
 *
 * The global search / command menu that 03_APP_STRUCTURE.md places in this bar
 * arrived with Task 6 (`CommandMenu`), alongside the notification read state
 * and the help drawer's FAQ content.
 */

import { useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_HOME } from '@/auth/permissions';
import { PrimaryNav } from '@/components/shell/PrimaryNav';
import { RoleSwitcher } from '@/components/shell/RoleSwitcher';
import { NotificationMenu } from '@/components/shell/NotificationMenu';
import { UserMenu } from '@/components/shell/UserMenu';
import { HelpDrawer } from '@/components/shell/HelpDrawer';
import { ANCHOR, anchor } from '@/features/tour/anchors';
import { AssistantLauncher } from '@/features/assistant/AssistantLauncher';
import { AssistantPanel, ASSISTANT_ENABLED } from '@/features/assistant/AssistantPanel';
import { CommandMenu } from '@/components/shell/CommandMenu';

export function AppHeader() {
  const { role } = useSession();
  // The assistant hands off to the FAQ rather than restating it; the drawer
  // registers its opener here so the two stay separate features.
  const openHelpRef = useRef<(() => void) | null>(null);
  const registerHelpOpen = useCallback((fn: () => void) => {
    openHelpRef.current = fn;
  }, []);

  return (
    <header
      className="sticky top-0 z-20 bg-blue-600"
      style={{ height: 'var(--app-bar-height)' }}
    >
      <div className="mx-auto flex h-full max-w-(--content-max-width) items-center gap-6 px-6 xl:px-8">
        <Link
          to={role ? ROLE_HOME[role] : '/'}
          className="flex shrink-0 items-center gap-2"
          aria-label="阿爾發企業留才平台首頁"
        >
          <span
            aria-hidden
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-label text-blue-600"
          >
            A
          </span>
          <span className="text-body font-semibold text-white">企業留才平台</span>
        </Link>

        {role ? (
          <div className="h-full min-w-0 flex-1 overflow-x-auto" {...anchor(ANCHOR.nav)}>
            <PrimaryNav role={role} />
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <div className="flex shrink-0 items-center gap-2" {...anchor(ANCHOR.shellTools)}>
          <CommandMenu />
          <HelpDrawer registerOpen={registerHelpOpen} />
          {role ? <NotificationMenu /> : null}
          <RoleSwitcher />
          <UserMenu />
        </div>
      </div>

      {/* Both are `fixed`, so they render here only because the header owns
          the help-drawer registration the assistant hands off to. */}
      {ASSISTANT_ENABLED && role ? (
        <>
          <AssistantLauncher />
          <AssistantPanel onRequestHelp={() => openHelpRef.current?.()} />
        </>
      ) : null}
    </header>
  );
}
