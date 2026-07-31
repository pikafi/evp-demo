/**
 * Rendering for the Alpha reaction contract — see `./reaction.ts` for the
 * shape and the rules. Nothing here decides *when* a reaction fires; pages
 * pass in a finished `Reaction` and these components display it.
 *
 * Three pieces, deliberately separable: the strip carries the words, the
 * mascot carries the emotion, and the focus ring carries the connection to the
 * figure being talked about. A page may use the strip without the mascot — a
 * dense operational table wants the message and not the character — but it
 * must never use the mascot without a message, or the character is reacting to
 * nothing.
 */

import type { CSSProperties } from 'react';

import {
  MOTION,
  TONE_HEADING,
  TONE_INK,
  TONE_RING,
  TONE_SURFACE,
} from '@/components/platform/reactionModel';
import type {
  MascotPose,
  Reaction,
  ReactionDecor,
  ReactionTone,
} from '@/components/platform/reactionModel';
import mascotNeutral from '@/assets/brand/mascot/neutral.png';
import mascotPresenting from '@/assets/brand/mascot/presenting.png';
import mascotGuidingLeft from '@/assets/brand/mascot/guiding-left.png';
import mascotGuidingRight from '@/assets/brand/mascot/guiding-right.png';
import mascotPeeking from '@/assets/brand/mascot/peeking.png';
import mascotThinking from '@/assets/brand/mascot/thinking.png';
import mascotCelebrating from '@/assets/brand/mascot/celebrating.png';

export const MASCOT_ASSET: Record<MascotPose, string> = {
  neutral: mascotNeutral,
  presenting: mascotPresenting,
  'guiding-left': mascotGuidingLeft,
  'guiding-right': mascotGuidingRight,
  peeking: mascotPeeking,
  thinking: mascotThinking,
  celebrating: mascotCelebrating,
};

/** Warm every pose so switching reaction never flashes an unloaded image. */
export function preloadMascots(): void {
  Object.values(MASCOT_ASSET).forEach((src) => {
    const img = new Image();
    img.src = src;
  });
}

/* ----------------------------------------------------------------- strip */

/**
 * The reaction message: decoration, headline, supporting sentence, and — where
 * the reaction carries one — the reassurance line and the demo-data badge.
 *
 * The reassurance is rendered quieter than the sentence it follows. It softens
 * a fact; it must never read as louder than the fact.
 *
 * The demo badge is not optional styling. A reaction built from a demo
 * scenario states figures the account does not have, and without the badge it
 * would read as a fact about the user's own money.
 */
export function ReactionStrip({
  reaction,
  reduced,
  delay,
  className = '',
}: {
  reaction: Reaction;
  reduced: boolean;
  delay: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`flex items-start gap-4 rounded-panel px-6 py-5 ${TONE_SURFACE[reaction.tone]} ${className}`}
      style={
        reduced
          ? undefined
          : { animation: `mood-strip ${MOTION.strip}ms ${delay}ms ${MOTION.ease} both` }
      }
    >
      <Decoration kind={reaction.decor} tone={reaction.tone} reduced={reduced} delay={delay + 120} />
      <div className="min-w-0">
        <p className={`text-h2 ${TONE_HEADING[reaction.tone]}`}>{reaction.headline}</p>
        <p className="mt-1.5 text-body text-ink-navy/75">{reaction.body}</p>
        {reaction.reassurance ? (
          <p className="mt-2.5 text-small text-ink-navy/60">{reaction.reassurance}</p>
        ) : null}
        {reaction.usesDemoData && reaction.demoLabel ? (
          <p className="mt-3 inline-flex items-center rounded-full bg-orange-100 px-2.5 py-1 text-label text-orange-600">
            {reaction.demoLabel}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- mascot */

/**
 * The character, posed and animated by the active reaction.
 *
 * Decorative by definition — the message is in the strip, so this is
 * `aria-hidden` and nothing is lost when it is absent. Pages position it
 * themselves: where the mascot belongs depends on what it is pointing at.
 */
export function MascotReaction({
  reaction,
  reduced,
  delay,
  className = '',
}: {
  reaction: Reaction;
  reduced: boolean;
  delay: number;
  className?: string;
}) {
  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <span className="absolute inset-x-[22%] bottom-[2%] h-3 rounded-[50%] bg-ink-navy/22 blur-md opacity-40" />
      <img
        src={MASCOT_ASSET[reaction.pose]}
        alt=""
        className="relative w-full max-w-none"
        style={mascotMotion(reduced, reaction, delay)}
      />
    </div>
  );
}

/**
 * The expressive entrance, optionally handing off to a slow idle. Only poses
 * that rest at translate(0) idle — otherwise the loop fights the resting
 * offset and the character drifts.
 */
export function mascotMotion(
  reduced: boolean,
  reaction: Pick<Reaction, 'entrance' | 'idles'>,
  delay: number,
): CSSProperties | undefined {
  if (reduced) return undefined;
  const entrance = `${reaction.entrance} ${MOTION.mascot}ms ${delay}ms ${MOTION.ease} both`;
  if (!reaction.idles) return { animation: entrance };
  return { animation: `${entrance}, plan-hover ${MOTION.idle}ms ${delay + 1000}ms ease-in-out infinite` };
}

/* ------------------------------------------------------------ focus ring */

/**
 * Two soft rings around whichever figure the reaction is about, then nothing.
 *
 * Returns an empty style when this element is not the focus, or when motion is
 * reduced — the emphasis is decorative, and the figure it points at is on the
 * page either way.
 */
export function focusRing(
  reduced: boolean,
  isFocus: boolean,
  tone: ReactionTone | 'onBrand',
  delay: number,
): CSSProperties {
  if (!isFocus || reduced) return {};
  return {
    ['--mood-ring' as string]: TONE_RING[tone],
    animation: `mood-focus ${MOTION.ring}ms ${delay}ms ease-out both`,
  } as CSSProperties;
}

/* ------------------------------------------------------------ decoration */

/**
 * One decoration per reaction — no two states in a set should share a
 * treatment, or the page stops distinguishing them. Small and confined to the
 * strip. `confetti` fires once; the rest are slow loops that read as ambient
 * rather than as something demanding attention.
 */
export function Decoration({
  kind,
  tone,
  reduced,
  delay,
}: {
  kind: ReactionDecor;
  tone: ReactionTone;
  reduced: boolean;
  delay: number;
}) {
  const ink = TONE_INK[tone];
  const anim = (name: string, dur: number, i: number, loop = true): CSSProperties | undefined =>
    reduced
      ? undefined
      : ({
          animation: `${name} ${dur}ms ${delay + i * 140}ms ease-in-out ${loop ? 'infinite' : 'both'}`,
        } as CSSProperties);

  return (
    <span aria-hidden className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center">
      {kind === 'dots' ? (
        <span className="flex items-end gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: ink, ...anim('mood-spark', 2400, i) }}
            />
          ))}
        </span>
      ) : null}

      {kind === 'confetti' ? (
        <>
          <span className="text-h2">🎉</span>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="absolute h-1.5 w-1.5 rounded-[2px]"
              style={{
                left: `${8 + i * 6}px`,
                bottom: '6px',
                backgroundColor:
                  i % 3 === 0
                    ? 'var(--color-blue-600)'
                    : i % 3 === 1
                      ? 'var(--color-purple)'
                      : 'var(--color-ink-navy)',
                ...(reduced
                  ? { opacity: 0 }
                  : { animation: `mood-confetti 1100ms ${delay + i * 90}ms ease-out both` }),
              }}
            />
          ))}
        </>
      ) : null}

      {kind === 'chevrons' ? (
        <span className="flex items-center">
          {[0, 1, 2].map((i) => (
            <svg
              key={i}
              viewBox="0 0 8 14"
              className="h-3.5 w-2"
              style={{ color: ink, ...anim('mood-drift', 1600, i) }}
            >
              <path d="M1 1l5 6-5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ))}
        </span>
      ) : null}

      {kind === 'rise' ? (
        <span className="relative flex h-full w-full items-center justify-center">
          {[0, 1, 2].map((i) => (
            <svg
              key={i}
              viewBox="0 0 10 12"
              className="absolute h-3 w-2.5"
              style={{ left: `${8 + i * 11}px`, color: ink, ...anim('mood-rise', 1800, i) }}
            >
              <path
                d="M5 11V2m0 0L1.5 5.5M5 2l3.5 3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          ))}
        </span>
      ) : null}

      {kind === 'speed' ? (
        <span className="flex flex-col items-end gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1 rounded-full"
              style={{ width: `${10 + i * 6}px`, backgroundColor: ink, ...anim('mood-streak', 1200, i) }}
            />
          ))}
        </span>
      ) : null}

      {kind === 'alert' ? (
        <span className="relative flex h-full w-full items-center justify-center">
          <span
            className="absolute h-9 w-9 rounded-full"
            style={{ backgroundColor: ink, opacity: 0.12, ...anim('mood-pulse', 2600, 0) }}
          />
          <svg viewBox="0 0 20 20" className="relative h-5 w-5" style={{ color: ink }}>
            <path
              d="M10 5.5v5.5M10 14.2v.3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              style={anim('mood-nudge', 2200, 1)}
            />
          </svg>
        </span>
      ) : null}

      {kind === 'rain' ? (
        <span className="relative flex h-full w-full items-start justify-center">
          <svg viewBox="0 0 26 16" className="mt-1 w-7" style={{ color: ink }}>
            <path
              d="M7 14a4.5 4.5 0 0 1 .5-9 6 6 0 0 1 11.3 1.6A3.9 3.9 0 0 1 19 14H7z"
              fill="currentColor"
              opacity="0.35"
            />
          </svg>
          {[0, 1].map((i) => (
            <span
              key={i}
              className="absolute h-2 w-1 rounded-full"
              style={{
                top: '22px',
                left: `${14 + i * 9}px`,
                backgroundColor: ink,
                ...anim('mood-drop', 1500, i),
              }}
            />
          ))}
        </span>
      ) : null}
    </span>
  );
}
