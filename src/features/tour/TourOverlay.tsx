/**
 * Tour overlay: the spotlight, the card, and where the card goes.
 *
 * Positioning is measured, never fixed. Every frame is derived from the target
 * element's own `getBoundingClientRect()`, so the card follows its anchor
 * through scrolling, resizing and responsive reflow. The legacy walkthrough
 * hard-coded `left: 240, top: 120` against a sidebar that no longer exists —
 * which is exactly how a tour rots.
 *
 * The spotlight is one element sized to the target with a very large spread
 * shadow, so a single box paints the entire dimmed surround. That keeps the
 * cut-out and the dimming in perfect register at any size, with no four-panel
 * arithmetic to get wrong at the edges.
 *
 * Non-blocking where it can be: the dim layer does not swallow clicks on the
 * highlighted element itself, so a user can interact with what is being
 * explained. Everything else is inert while the tour runs.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { MASCOT_ASSET } from '@/components/platform/Reaction';
import { MOTION } from '@/components/platform/reactionModel';
import { Button } from '@/components/ui/Button';
import { usePrefersReducedMotion } from '@/hooks/useMotion';
import { useModalFocus } from '@/hooks/useModalFocus';
import { useTour } from '@/features/tour/TourProvider';
import type { StepPlacement } from '@/features/tour/tourModel';

/** Gap between the highlighted element and the card. */
const GAP = 14;
/** Keep the card this far from every viewport edge. */
const MARGIN = 16;
const CARD_WIDTH = 340;
/** Padding of the spotlight cut-out around the target. */
const HALO = 8;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Choose a side with room, then clamp into the viewport.
 *
 * Placement is a preference, not a promise: a card asked to sit `right` of an
 * element near the right edge is moved rather than allowed to overflow. The
 * clamp runs last and unconditionally, so no combination of anchor position and
 * requested placement can put the card off screen.
 */
function positionCard(
  anchorBox: Box,
  cardSize: { width: number; height: number },
  placement: StepPlacement,
  viewport: { width: number; height: number },
): { top: number; left: number } {
  const spaceBelow = viewport.height - (anchorBox.top + anchorBox.height);
  const spaceAbove = anchorBox.top;
  const spaceRight = viewport.width - (anchorBox.left + anchorBox.width);
  const spaceLeft = anchorBox.left;

  let side: Exclude<StepPlacement, 'auto'>;
  if (placement !== 'auto') {
    side = placement;
    // Fall back when the requested side cannot fit the card.
    const fits =
      (side === 'bottom' && spaceBelow >= cardSize.height + GAP + MARGIN) ||
      (side === 'top' && spaceAbove >= cardSize.height + GAP + MARGIN) ||
      (side === 'right' && spaceRight >= cardSize.width + GAP + MARGIN) ||
      (side === 'left' && spaceLeft >= cardSize.width + GAP + MARGIN);
    if (!fits) side = spaceBelow >= spaceAbove ? 'bottom' : 'top';
  } else {
    side = spaceBelow >= cardSize.height + GAP + MARGIN ? 'bottom' : 'top';
  }

  let top: number;
  let left: number;
  switch (side) {
    case 'bottom':
      top = anchorBox.top + anchorBox.height + GAP;
      left = anchorBox.left + anchorBox.width / 2 - cardSize.width / 2;
      break;
    case 'top':
      top = anchorBox.top - cardSize.height - GAP;
      left = anchorBox.left + anchorBox.width / 2 - cardSize.width / 2;
      break;
    case 'right':
      top = anchorBox.top + anchorBox.height / 2 - cardSize.height / 2;
      left = anchorBox.left + anchorBox.width + GAP;
      break;
    case 'left':
    default:
      top = anchorBox.top + anchorBox.height / 2 - cardSize.height / 2;
      left = anchorBox.left - cardSize.width - GAP;
      break;
  }

  return {
    top: Math.min(Math.max(top, MARGIN), Math.max(MARGIN, viewport.height - cardSize.height - MARGIN)),
    left: Math.min(Math.max(left, MARGIN), Math.max(MARGIN, viewport.width - cardSize.width - MARGIN)),
  };
}

export function TourOverlay() {
  const tour = useTour();
  const reduced = usePrefersReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useModalFocus<HTMLDivElement>(tour.definition !== null);

  const [anchorBox, setAnchorBox] = useState<Box | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);

  const { definition, step, stepIndex, stepCount, finished, settling, targetEl } = tour;
  const running = definition !== null;

  // Bring the target into view before measuring it, or a card anchored to
  // something below the fold is positioned off screen.
  useEffect(() => {
    if (!targetEl) return;
    targetEl.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [targetEl, reduced]);

  // Measure on every relevant change, and keep measuring while the smooth
  // scroll above is still settling.
  useLayoutEffect(() => {
    if (!targetEl) {
      setAnchorBox(null);
      return;
    }

    const measure = () => {
      const r = targetEl.getBoundingClientRect();
      setAnchorBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();

    const onChange = () => measure();
    window.addEventListener('resize', onChange);
    window.addEventListener('scroll', onChange, true);
    // Re-measure for a few frames so the card lands correctly after a smooth
    // scroll, without subscribing to an animation loop for the whole tour.
    const settle = window.setInterval(measure, 100);
    const stop = window.setTimeout(() => window.clearInterval(settle), 900);

    return () => {
      window.removeEventListener('resize', onChange);
      window.removeEventListener('scroll', onChange, true);
      window.clearInterval(settle);
      window.clearTimeout(stop);
    };
  }, [targetEl]);

  // Position the card once both its own size and the anchor box are known.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    if (!anchorBox) {
      // Completion card, or a step whose target could not be measured: centre.
      setCardPos({
        top: Math.max(MARGIN, viewport.height / 2 - size.height / 2),
        left: Math.max(MARGIN, viewport.width / 2 - size.width / 2),
      });
      return;
    }
    setCardPos(positionCard(anchorBox, size, step?.placement ?? 'auto', viewport));
  }, [anchorBox, step, finished]);

  // Escape closes from anywhere, like every other modal surface in the shell.
  useEffect(() => {
    if (!running) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') tour.skip();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [running, tour]);

  if (!running) return null;

  const pose = finished ? 'celebrating' : step?.pose;
  const headline = finished ? definition.completion.headline : (step?.headline ?? '');
  const body = finished ? definition.completion.body : (step?.body ?? '');
  const isLast = stepIndex === stepCount - 1;

  return (
    <>
      {/* Dimmed surround with a cut-out at the target. `pointer-events-none`
          so the highlighted element stays usable; the card sits above it. */}
      {anchorBox && !finished ? (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[60] rounded-xl"
          style={{
            top: anchorBox.top - HALO,
            left: anchorBox.left - HALO,
            width: anchorBox.width + HALO * 2,
            height: anchorBox.height + HALO * 2,
            boxShadow: '0 0 0 9999px rgba(19, 32, 59, 0.55)',
            outline: '2px solid var(--color-blue-600)',
            outlineOffset: 2,
            transition: reduced ? undefined : `all ${MOTION.control}ms ${MOTION.ease}`,
          }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 z-[60] bg-navy-900/55" />
      )}

      {/* Step announcement for screen readers. Separate from the visible card so
          the whole card is not re-read on every keystroke. */}
      <p aria-live="polite" className="sr-only">
        {finished
          ? definition.completion.headline
          : `第 ${stepIndex + 1} 步，共 ${stepCount} 步：${headline}`}
      </p>

      <div
        ref={(node) => {
          cardRef.current = node;
          focusRef.current = node;
        }}
        role="dialog"
        aria-modal="true"
        aria-label={finished ? '導覽完成' : `功能導覽，第 ${stepIndex + 1} 步，共 ${stepCount} 步`}
        tabIndex={-1}
        className="fixed z-[61] w-[21.25rem] rounded-panel bg-surface p-5 shadow-float outline-none"
        style={{
          top: cardPos?.top ?? -9999,
          left: cardPos?.left ?? -9999,
          width: CARD_WIDTH,
          opacity: cardPos ? 1 : 0,
          animation:
            reduced || !cardPos ? undefined : `mood-strip ${MOTION.strip}ms ${MOTION.ease} both`,
        }}
      >
        <div className="flex items-start gap-3">
          {pose ? (
            <img
              src={MASCOT_ASSET[pose]}
              alt=""
              aria-hidden
              className="-mt-1 w-14 shrink-0 select-none"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className={`text-h3 ${finished ? 'text-blue-600' : 'text-ink-navy'}`}>{headline}</p>
            <p className="mt-1.5 text-small leading-6 text-muted">{body}</p>
          </div>
        </div>

        {settling ? (
          <p className="mt-3 text-small text-muted">正在前往下一個位置…</p>
        ) : null}

        <div className="mt-5 flex items-center justify-between gap-3">
          {finished ? (
            <>
              <button
                type="button"
                onClick={tour.back}
                className="text-small text-muted transition-colors duration-200 hover:text-ink"
              >
                上一步
              </button>
              <Button onClick={tour.finish}>開始使用</Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="tnum text-small text-muted">
                  {stepIndex + 1} / {stepCount}
                </span>
                <span aria-hidden className="flex gap-1">
                  {Array.from({ length: stepCount }, (_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 rounded-full ${
                        i === stepIndex ? 'bg-blue-600' : 'bg-silver'
                      }`}
                    />
                  ))}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={tour.skip}
                  className="rounded-lg px-2 py-1.5 text-small text-muted transition-colors duration-200 hover:text-ink"
                >
                  略過
                </button>
                {stepIndex > 0 ? (
                  <Button variant="secondary" size="sm" onClick={tour.back}>
                    上一步
                  </Button>
                ) : null}
                <Button size="sm" onClick={tour.next}>
                  {isLast ? '完成' : '下一步'}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
