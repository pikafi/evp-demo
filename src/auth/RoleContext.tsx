/**
 * Session and role state.
 *
 * There is no authentication backend (Task 0 risk R6), so the current session is
 * a demo persona persisted to localStorage. The shape of this context is what
 * real auth will fill in later: components read `user`, `scope`, and `can()` and
 * do not care where the session came from.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { getAdapter, scopeForUser } from '@/data';
import type { DataAdapter } from '@/data';
import type { DataScope, Capability } from '@/auth/permissions';
import { can as roleCan } from '@/auth/permissions';
import type { RoleKey, User } from '@/domain/types';

const STORAGE_KEY = 'evp.demo.role';

/**
 * `unknown` while the check is in flight — guards must not redirect on it, or a
 * refresh would bounce a completed user back into onboarding.
 */
export type OnboardingStatus = 'unknown' | 'incomplete' | 'complete';

interface RoleContextValue {
  user: User | null;
  role: RoleKey | null;
  scope: DataScope | null;
  adapter: DataAdapter;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: Error | null;
  signIn: (role: RoleKey) => void;
  signOut: () => void;
  /** Capability check for the signed-in role. False when signed out. */
  can: (capability: Capability) => boolean;
  onboardingStatus: OnboardingStatus;
  /** Called by the onboarding flow on completion and by 「重新設定」. */
  setOnboardingStatus: (next: OnboardingStatus) => void;
  /** Clears stored progress and sends the user back through the flow. */
  restartOnboarding: () => Promise<void>;
}

const RoleContext = createContext<RoleContextValue | null>(null);

function readStoredRole(): RoleKey | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'L1' || stored === 'L2' || stored === 'L3' ? stored : null;
  } catch {
    // Private browsing or blocked storage — fall back to a signed-out session.
    return null;
  }
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const adapter = useMemo(() => getAdapter(), []);
  const [role, setRole] = useState<RoleKey | null>(() => readStoredRole());
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<RoleContextValue['status']>(role ? 'loading' : 'idle');
  const [error, setError] = useState<Error | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingStatus>('unknown');

  // Onboarding completion, resolved per role so guards know where to send the
  // user. Kept separate from the session request so a failure here degrades to
  // "run onboarding again" rather than blocking sign-in.
  useEffect(() => {
    if (!role) {
      setOnboardingStatus('unknown');
      return;
    }

    let cancelled = false;
    setOnboardingStatus('unknown');

    Promise.resolve()
      .then(() => adapter.getOnboardingProgress(role))
      .then((progress) => {
        if (cancelled) return;
        setOnboardingStatus(progress?.completedAt ? 'complete' : 'incomplete');
      })
      .catch(() => {
        if (!cancelled) setOnboardingStatus('incomplete');
      });

    return () => {
      cancelled = true;
    };
  }, [adapter, role]);

  useEffect(() => {
    if (!role) {
      setUser(null);
      setStatus('idle');
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setError(null);

    Promise.resolve()
      .then(() => adapter.getSession(role))
      .then((next) => {
        if (cancelled) return;
        setUser(next);
        setStatus('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause : new Error(String(cause)));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [adapter, role]);

  const signIn = useCallback((next: RoleKey) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Non-fatal: the session simply will not survive a refresh.
    }
    setRole(next);
  }, []);

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Non-fatal.
    }
    setRole(null);
  }, []);

  const restartOnboarding = useCallback(async () => {
    if (!role) return;
    await adapter.resetOnboarding(role);
    setOnboardingStatus('incomplete');
  }, [adapter, role]);

  const value = useMemo<RoleContextValue>(
    () => ({
      user,
      role,
      scope: user ? scopeForUser(user) : null,
      adapter,
      status,
      error,
      signIn,
      signOut,
      can: (capability) => (role ? roleCan(role, capability) : false),
      onboardingStatus,
      setOnboardingStatus,
      restartOnboarding,
    }),
    [user, role, adapter, status, error, signIn, signOut, onboardingStatus, restartOnboarding],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useSession(): RoleContextValue {
  const value = useContext(RoleContext);
  if (!value) throw new Error('useSession must be used inside <RoleProvider>.');
  return value;
}

/** Convenience for data hooks that must not run while signed out. */
export function useAdapter(): DataAdapter {
  return useSession().adapter;
}
