/**
 * The Alpha reaction contract.
 *
 * A *reaction* is the platform's way of responding to what a page's numbers
 * actually say. It is one composed event: a headline, a supporting sentence,
 * optional reassurance, a mascot pose and its motion, a restrained decoration,
 * and a pointer to the one figure on the page the reaction is about.
 *
 * This module defines the shape and the vocabulary. It contains no thresholds
 * and no domain logic — each page owns an evaluator that decides *when* a
 * reaction fires, because the conditions that matter to a fund manager
 * watching platform drift are not the conditions that matter to an employee
 * watching a retirement projection. L3 My Plan's evaluator lives in
 * `@/domain/engines/planMood`; nothing in it may be reused elsewhere.
 *
 * The rules a page evaluator must honour, restated here because this file is
 * the contract every page signs:
 *
 *  1. One trigger, one message. If two facts are true, they are two reactions
 *     with a priority between them — never one vague positive blur.
 *  2. Every warning names its cause, in the headline or the first sentence.
 *     "Markets can fall" is not a cause. A cause is something that happened.
 *  3. Reassurance says what Alpha *does* — keeps updating, re-estimates from
 *     the latest data, helps review the next step. It never promises an
 *     outcome, never claims losses can be prevented, and never tells someone
 *     there is nothing to worry about.
 *  4. Nothing in a reaction may change a figure the page displays.
 */

/** Emotional register. Drives surface tint, heading colour and ring colour. */
export type ReactionTone = 'calm' | 'bright' | 'attention';

/**
 * How strongly a reaction competes for the page. Evaluators use this to order
 * candidates: `warning` outranks positives, `notice` does not.
 */
export type ReactionSeverity = 'neutral' | 'positive' | 'notice' | 'warning';

/** The mascot poses that exist as assets. Nothing else is a valid pose. */
export type MascotPose =
  | 'neutral'
  | 'presenting'
  | 'guiding-left'
  | 'guiding-right'
  | 'peeking'
  | 'thinking'
  | 'celebrating';

/**
 * Mascot entrance keyframes, defined in `index.css`. Each carries a different
 * emotional reading; they are not interchangeable.
 *
 *  settle   arrives and rests            — neutral, steady states
 *  cheer    two hops                     — celebration, milestones
 *  lean     leans toward what it means   — pointing at a figure
 *  present  squash-and-present pop       — explaining a recommendation
 *  dash     zips in and skids            — speed, acceleration
 *  dip      rises then droops            — a real setback
 *  peek     rises and stays leaning in   — checking something, mild concern
 */
export type MascotEntrance =
  | 'mood-settle'
  | 'mood-cheer'
  | 'mood-lean'
  | 'mood-present'
  | 'mood-dash'
  | 'mood-dip'
  | 'mood-peek';

/**
 * Decorations. Small, confined to the reaction strip, one per reaction — a
 * page never fills with ornament.
 *
 *  dots      ambient, nothing to report
 *  confetti  a genuine milestone (fires once, never loops)
 *  chevrons  forward progress
 *  rise      an improvement being explained
 *  speed     moving faster than before
 *  rain      a market-driven setback
 *  alert     an account-side cause: something missing, stale or short
 */
export type ReactionDecor = 'dots' | 'confetti' | 'chevrons' | 'rise' | 'speed' | 'rain' | 'alert';

/**
 * One reaction, ready to render.
 *
 * `focus` is a page-defined key naming which figure to emphasise — pages
 * compare it against their own figures, so the platform does not need to know
 * what 「progress」 or 「drift」 means.
 */
export interface Reaction<Focus extends string = string> {
  /** Stable identifier for the state, for keys and for tests. */
  id: string;
  severity: ReactionSeverity;
  tone: ReactionTone;

  headline: string;
  body: string;
  /** Only where the reaction needs one. Describes what Alpha does next. */
  reassurance?: string;

  pose: MascotPose;
  entrance: MascotEntrance;
  /** Whether the mascot idles after arriving. Only poses resting at
   *  translate(0) may idle, or the loop fights the resting offset. */
  idles: boolean;
  decor: ReactionDecor;

  /** Which figure on the page this reaction is about. */
  focus: Focus;

  /** True when any input came from a labelled demo scenario. */
  usesDemoData: boolean;
  /** Required when `usesDemoData`. Rendered on screen, verbatim. */
  demoLabel?: string;
}

/* ------------------------------------------------------------ tone tables */

/** Reaction-strip surface. */
export const TONE_SURFACE: Record<ReactionTone, string> = {
  calm: 'bg-inset',
  bright: 'bg-blue-100',
  attention: 'bg-orange-100',
};

/** Reaction headline. */
export const TONE_HEADING: Record<ReactionTone, string> = {
  calm: 'text-ink-navy',
  bright: 'text-blue-600',
  attention: 'text-orange-600',
};

/** Decoration ink. */
export const TONE_INK: Record<ReactionTone, string> = {
  calm: 'var(--color-blue-600)',
  bright: 'var(--color-blue-600)',
  attention: 'var(--color-orange-600)',
};

/** The focus ring drawn around the figure a reaction is about. */
export const TONE_RING: Record<ReactionTone | 'onBrand', string> = {
  calm: 'rgba(37,99,235,0.16)',
  bright: 'rgba(37,99,235,0.24)',
  attention: 'rgba(217,119,6,0.26)',
  /** For figures sitting on a filled blue card, where a blue ring is invisible. */
  onBrand: 'rgba(255,255,255,0.45)',
};

/* ------------------------------------------------------------ motion tokens */

/**
 * Shared durations and easings. Pages compose delays from their own reveal
 * beats, but the *speed* of a given kind of movement is a platform decision so
 * that two pages never feel like two products.
 */
export const MOTION = {
  /** Entrance of a card or panel. */
  surface: 640,
  /** A figure landing. */
  figure: 520,
  /** The reaction strip arriving. */
  strip: 460,
  /** The mascot's expressive entrance. */
  mascot: 900,
  /** The emphasis ring around a focused figure. */
  ring: 1500,
  /** The mascot's resting idle loop. */
  idle: 4200,
  /** Hover, disclosure, colour change. */
  control: 200,
  /** The platform easing. Decelerating, slightly overshooting. */
  ease: 'cubic-bezier(0.16,1,0.3,1)',
} as const;

/**
 * The delay before a reaction plays. On first paint it waits for the page's
 * own reveal; on every replay it is near-immediate, because the user just
 * pressed something and deserves an answer now.
 */
export function reactionDelay(isFirstRender: boolean, bootDelay: number): number {
  return isFirstRender ? bootDelay : 60;
}
