/**
 * Tour vocabulary — the shape a tour step has, and nothing about what any
 * particular tour says.
 *
 * Split from `tours.ts` on purpose: the mechanics (controller, overlay,
 * positioning) depend on this file and never on the copy, so adding a step to
 * the L2 tour cannot require touching the engine that runs it.
 */

import type { MascotPose } from '@/components/platform/reactionModel';
import type { AnchorId } from '@/features/tour/anchors';

/** Where the card sits relative to its anchor, when there is room. */
export type StepPlacement = 'auto' | 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
  /** Stable id, used as the React key and in the persisted last-step record. */
  id: string;
  /** The element this step highlights. */
  target: AnchorId;
  /**
   * Route the target lives on. The controller navigates here first and waits
   * for the element to render. Omit for a target present on every route.
   */
  route?: string;
  headline: string;
  /** One sentence. Two at the absolute most — this is a tour, not a manual. */
  body: string;
  placement?: StepPlacement;
  /**
   * Mascot pose for this step, if any. Most steps have none: a character on
   * every card stops meaning anything. Reserved for the opening step, a step
   * worth a flourish, and the finish.
   */
  pose?: MascotPose;
}

export interface TourDefinition {
  /** Where the tour begins. The controller routes here before step 1. */
  startRoute: string;
  steps: TourStep[];
  /** Shown on the completion card, after the last step. */
  completion: {
    headline: string;
    body: string;
  };
}
