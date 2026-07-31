/**
 * Tour completion state.
 *
 * Stored **separately from onboarding completion**, and this separation is the
 * whole point: replaying the tour must never require resetting onboarding, and
 * finishing onboarding must never be undone by dismissing a tour. They answer
 * different questions — "is this account set up?" versus "has this person been
 * shown around?" — and conflating them was what made the legacy build's
 * 重看導覽 destructive.
 *
 * Keyed by role, because a demo persona switches between L1/L2/L3 and each has
 * its own tour. Someone who has seen the L3 tour has not seen the L1 one.
 *
 * Under the `evp.` prefix like everything else the demo writes, so Task 7's
 * 重設示範資料 clears it — but nothing else does.
 */

import { useCallback, useEffect, useState } from 'react';

import { readJson, writeJson } from '@/lib/storage';
import type { RoleKey } from '@/domain/types';

const STORAGE_KEY = 'evp.tour.state';

export interface RoleTourRecord {
  /** Reached the completion card. */
  completed?: boolean;
  /** Closed or skipped before the end. Suppresses the auto-offer, not replay. */
  dismissed?: boolean;
  /** Step id the user last reached, for reporting and for resume-in-place. */
  lastStepId?: string;
  /** When either terminal state was recorded. */
  at?: string;
}

export type TourState = Partial<Record<RoleKey, RoleTourRecord>>;

function read(): TourState {
  return readJson<TourState>(STORAGE_KEY) ?? {};
}

export interface TourStateApi {
  state: TourState;
  recordOf: (role: RoleKey) => RoleTourRecord;
  /** True when the role has neither finished nor dismissed its tour. */
  shouldOffer: (role: RoleKey) => boolean;
  markCompleted: (role: RoleKey, lastStepId?: string) => void;
  markDismissed: (role: RoleKey, lastStepId?: string) => void;
  /** Clears one role's record so the tour can be offered afresh. */
  reset: (role: RoleKey) => void;
  resetAll: () => void;
}

export function useTourState(): TourStateApi {
  const [state, setState] = useState<TourState>(read);

  // Another tab (or the demo reset) may have rewritten the record.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setState(read());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const patch = useCallback((role: RoleKey, next: RoleTourRecord | null) => {
    setState((current) => {
      const merged: TourState = { ...current };
      if (next === null) delete merged[role];
      else merged[role] = { ...current[role], ...next };
      writeJson(STORAGE_KEY, merged);
      return merged;
    });
  }, []);

  const stamp = () => new Date().toISOString().slice(0, 19);

  return {
    state,
    recordOf: useCallback((role) => state[role] ?? {}, [state]),
    shouldOffer: useCallback(
      (role) => {
        const record = state[role];
        return !record?.completed && !record?.dismissed;
      },
      [state],
    ),
    markCompleted: useCallback(
      (role, lastStepId) => patch(role, { completed: true, lastStepId, at: stamp() }),
      [patch],
    ),
    markDismissed: useCallback(
      (role, lastStepId) => patch(role, { dismissed: true, lastStepId, at: stamp() }),
      [patch],
    ),
    reset: useCallback((role) => patch(role, null), [patch]),
    resetAll: useCallback(() => {
      writeJson(STORAGE_KEY, {});
      setState({});
    }, []),
  };
}
