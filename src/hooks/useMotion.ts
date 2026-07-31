/**
 * Motion primitives shared by every animated surface in the platform.
 *
 * Three things live here because all three were previously private to L3 My
 * Plan and are needed anywhere a page reacts to its data:
 *
 *  - `usePrefersReducedMotion` — the honest version. `index.css` also collapses
 *    every animation to 0.01ms under the media query, which is a safety net,
 *    but a component that *knows* motion is off can render the end state
 *    directly instead of flashing through a compressed animation. Any surface
 *    that animates should ask, not rely on the net.
 *  - `useReplay` — the demo requirement, generalised. Returns a nonce and a
 *    bump. Compose it into a React key and an element remounts, replaying its
 *    entrance with no reload — including when the user re-selects the state
 *    that is already showing.
 *  - `useCountUp` — a figure counting to its real value. The final value is
 *    always the exact input; only the frames between are synthetic.
 *
 * Reduced motion is never allowed to hide information: every consumer renders
 * the finished state when `reduced` is true.
 */

import { useCallback, useEffect, useState } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  return reduced;
}

export interface Replay {
  /** Increments on every `replay()`. Compose into a React key. */
  nonce: number;
  replay: () => void;
  /** True until the first replay — lets a page run its load reveal once. */
  isFirstRender: boolean;
}

/**
 * One-click replay for demo surfaces.
 *
 * The nonce goes into the React key of every element that should re-animate.
 * Because the key changes even when the selected state does not, pressing the
 * active state again replays it — which is the behaviour a live demo needs.
 */
export function useReplay(): Replay {
  const [nonce, setNonce] = useState(0);
  const replay = useCallback(() => setNonce((n) => n + 1), []);
  return { nonce, replay, isFirstRender: nonce === 0 };
}

/**
 * Counts a figure up to its real value once, on mount.
 *
 * Skipped entirely under reduced motion. A background tab suspends
 * requestAnimationFrame, so a timer also settles the figure — without it, a
 * number that starts at zero would stay at zero for anyone who opens the page
 * and looks away.
 */
export function useCountUp(
  target: number,
  { duration, delay, enabled }: { duration: number; delay: number; enabled: boolean },
): number {
  const [value, setValue] = useState(enabled ? 0 : target);

  useEffect(() => {
    if (!enabled) {
      setValue(target);
      return;
    }
    let frame = 0;
    let origin = 0;
    const step = (now: number) => {
      if (!origin) origin = now;
      const elapsed = now - origin - delay;
      if (elapsed < 0) {
        frame = requestAnimationFrame(step);
        return;
      }
      const t = Math.min(elapsed / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    const settleAt = window.setTimeout(() => setValue(target), delay + duration + 120);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settleAt);
    };
  }, [target, duration, delay, enabled]);

  return value;
}
