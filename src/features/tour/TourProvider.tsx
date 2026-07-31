/**
 * Tour controller.
 *
 * Owns *when* the tour is running and *which* step is showing. It knows
 * nothing about how a step looks — `TourOverlay` does that — and nothing about
 * what any step says, which lives in `tours.ts`.
 *
 * The hard part is that steps span routes. A step declares the route its target
 * lives on; the controller navigates there and then **waits for the element to
 * actually exist** before showing the card. Pages load asynchronously from the
 * adapter, so navigating and rendering immediately would anchor the card to
 * nothing on every cross-route step.
 *
 * Waiting is bounded. If a target never appears — data failed to load, a route
 * changed, an anchor was removed — the step is skipped rather than left hanging
 * on a spinner. A tour that silently moves on is recoverable; a tour stuck on a
 * broken step in front of an audience is not.
 *
 * Mounted once inside the router so it can navigate, and above the outlet so it
 * survives the route changes it causes.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { findAnchor } from '@/features/tour/anchors';
import { TOURS } from '@/features/tour/tours';
import { useTourState } from '@/features/tour/useTourState';
import type { TourStateApi } from '@/features/tour/useTourState';
import type { TourDefinition, TourStep } from '@/features/tour/tourModel';
import type { RoleKey } from '@/domain/types';

/** How long to wait for a step's target before giving up on it. */
const TARGET_TIMEOUT_MS = 2500;
const TARGET_POLL_MS = 80;

interface TourContextValue {
  /** Null when no tour is running. */
  definition: TourDefinition | null;
  step: TourStep | null;
  stepIndex: number;
  stepCount: number;
  /** True once the user has advanced past the final step. */
  finished: boolean;
  /** True while waiting for a cross-route target to render. */
  settling: boolean;
  /** The element the current step points at, once found. */
  targetEl: HTMLElement | null;

  start: (role?: RoleKey) => void;
  next: () => void;
  back: () => void;
  /** Close without finishing — records a dismissal. */
  skip: () => void;
  /** Close from the completion card — records a completion. */
  finish: () => void;

  state: TourStateApi;
  /** Set by whichever control launched the tour, so focus can return to it. */
  setLauncher: (el: HTMLElement | null) => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const value = useContext(TourContext);
  if (!value) throw new Error('useTour must be used inside <TourProvider>');
  return value;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const { role } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const state = useTourState();

  const [activeRole, setActiveRole] = useState<RoleKey | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [targetEl, setTargetEl] = useState<HTMLElement | null>(null);
  const [settling, setSettling] = useState(false);

  const launcherRef = useRef<HTMLElement | null>(null);
  const setLauncher = useCallback((el: HTMLElement | null) => {
    launcherRef.current = el;
  }, []);

  const definition = activeRole ? TOURS[activeRole] : null;
  const steps = definition?.steps ?? [];
  const step = !finished && definition ? (steps[stepIndex] ?? null) : null;

  const close = useCallback(() => {
    setActiveRole(null);
    setStepIndex(0);
    setFinished(false);
    setTargetEl(null);
    setSettling(false);
    // Return focus to whatever opened the tour. The overlay's own focus trap
    // cannot do this — by the time it unmounts, the launcher may be inside a
    // menu that has since closed, so the reference is captured at launch.
    const launcher = launcherRef.current;
    if (launcher?.isConnected) launcher.focus();
  }, []);

  const start = useCallback(
    (which?: RoleKey) => {
      const target = which ?? role;
      if (!target) return;
      setActiveRole(target);
      setStepIndex(0);
      setFinished(false);
      setTargetEl(null);
      // Route to the tour's starting page before the first step resolves, so
      // launching from an unrelated route does not fail step 1.
      const start = TOURS[target].startRoute;
      if (pathname !== start) navigate(start);
    },
    [navigate, pathname, role],
  );

  const next = useCallback(() => {
    if (!definition) return;
    setStepIndex((i) => {
      if (i + 1 >= definition.steps.length) {
        setFinished(true);
        return i;
      }
      return i + 1;
    });
  }, [definition]);

  const back = useCallback(() => {
    if (finished) {
      setFinished(false);
      return;
    }
    setStepIndex((i) => Math.max(0, i - 1));
  }, [finished]);

  const skip = useCallback(() => {
    if (activeRole) state.markDismissed(activeRole, steps[stepIndex]?.id);
    close();
  }, [activeRole, close, state, stepIndex, steps]);

  const finish = useCallback(() => {
    if (activeRole) state.markCompleted(activeRole, steps[steps.length - 1]?.id);
    close();
  }, [activeRole, close, state, steps]);

  // Switching persona mid-tour would leave a tour running against a role whose
  // routes the user can no longer enter.
  useEffect(() => {
    if (activeRole && role && role !== activeRole) close();
  }, [activeRole, close, role]);

  /**
   * Resolve the current step: navigate if needed, then poll until the anchor
   * exists. Bounded — a target that never appears skips its step rather than
   * stalling the tour.
   */
  useEffect(() => {
    if (!step) {
      setTargetEl(null);
      setSettling(false);
      return;
    }

    let cancelled = false;
    setSettling(true);
    setTargetEl(null);

    if (step.route && pathname !== step.route) {
      navigate(step.route);
      // The route change re-runs this effect with the new pathname.
      return () => {
        cancelled = true;
      };
    }

    const deadline = Date.now() + TARGET_TIMEOUT_MS;
    let timer = 0;

    const poll = () => {
      if (cancelled) return;
      const el = findAnchor(step.target);
      if (el) {
        setTargetEl(el);
        setSettling(false);
        return;
      }
      if (Date.now() > deadline) {
        // Give up on this step rather than trapping the user on it.
        setSettling(false);
        setTargetEl(null);
        if (stepIndex + 1 < steps.length) setStepIndex((i) => i + 1);
        else setFinished(true);
        return;
      }
      timer = window.setTimeout(poll, TARGET_POLL_MS);
    };
    poll();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [navigate, pathname, step, stepIndex, steps.length]);

  const value = useMemo<TourContextValue>(
    () => ({
      definition,
      step,
      stepIndex,
      stepCount: steps.length,
      finished,
      settling,
      targetEl,
      start,
      next,
      back,
      skip,
      finish,
      state,
      setLauncher,
    }),
    [
      definition,
      step,
      stepIndex,
      steps.length,
      finished,
      settling,
      targetEl,
      start,
      next,
      back,
      skip,
      finish,
      state,
      setLauncher,
    ],
  );

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}
