/**
 * Route guards.
 *
 * A role may only enter its own URL prefix. Reaching another role's route
 * renders a 403 state rather than silently redirecting, so a permission
 * boundary is visible during a demo instead of looking like a broken link.
 */

import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_HOME, ROLE_LABELS } from '@/auth/permissions';
import { AppLayout } from '@/components/shell/AppLayout';
import { ErrorState, ForbiddenState, LoadingSkeleton } from '@/components/feedback/states';
import type { RoleKey } from '@/domain/types';

export function RequireRole({ role, children }: { role: RoleKey; children: ReactNode }) {
  const { role: current, status, error, onboardingStatus } = useSession();
  const location = useLocation();

  if (!current) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  // 05_ONBOARDING.md: a user who has not finished setup is sent through it, and
  // one who has "never sees it again unless they choose 重新設定". `unknown`
  // means the check is still in flight — redirecting on it would bounce a
  // completed user back into the flow on every refresh.
  if (onboardingStatus === 'incomplete') {
    return <Navigate to="/onboarding" replace />;
  }

  // Loading, error, and forbidden all render inside the shell so the user keeps
  // their navigation instead of landing on a bare page with no way out.
  if (status === 'loading' || onboardingStatus === 'unknown') {
    return (
      <AppLayout>
        <LoadingSkeleton rows={5} label="載入使用者資料" />
      </AppLayout>
    );
  }

  if (status === 'error') {
    return (
      <AppLayout>
        <ErrorState
          title="無法載入使用者資料"
          description="登入狀態讀取失敗，請重新選擇身分。"
          error={error}
        />
      </AppLayout>
    );
  }

  if (current !== role) {
    return (
      <AppLayout>
        <ForbiddenState roleLabel={ROLE_LABELS[current]} homeHref={ROLE_HOME[current]} />
      </AppLayout>
    );
  }

  return <>{children}</>;
}

/** Sends a signed-in user to their role home; otherwise to the sign-in screen. */
export function HomeRedirect() {
  const { role } = useSession();
  return <Navigate to={role ? ROLE_HOME[role] : '/'} replace />;
}
