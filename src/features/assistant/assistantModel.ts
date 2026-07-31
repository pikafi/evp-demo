/**
 * Alpha assistant — the context contract and the answer shape.
 *
 * The whole design rests on one rule: **the assistant may only say things the
 * page has explicitly told it.** It never reads the DOM, never re-derives a
 * figure, and never holds a threshold of its own. A page publishes a
 * `PageContext`; the response engine composes answers out of that and nothing
 * else. If a page has not published a fact, the assistant does not know it and
 * says so.
 *
 * This is what separates it from the legacy `ChatWidget` (index.html:1009),
 * which matched seven keywords against seven fixed paragraphs. Those answers
 * were true in general and never about the account in front of you. Here the
 * copy is assembled from live figures at answer time, so 「公司已為你累積
 * NT$580,000，占 71.3%」 is read off the same numbers the hero card shows.
 *
 * The `Reaction` a page is already showing is reused verbatim as the warning
 * explanation. The reaction engines (`planMood`, `platformPulse`,
 * `workforcePulse`) have cause-specific headlines, source metrics and
 * non-guaranteeing reassurance built in and reviewed; re-writing that in the
 * assistant would create a second, unreviewed voice for the same event.
 */

import type { Capability } from '@/auth/permissions';
import type { MascotPose, Reaction, ReactionTone } from '@/components/platform/reactionModel';

/** Where a figure came from. Shown to the user, never guessed. */
export type DataProvenance =
  | 'live'
  /** From the seeded demo account — real inside the demo, not a real person's money. */
  | 'seeded'
  /** From a deliberately synthetic scenario. Always disclosed. */
  | 'demo';

/** One figure the page is displaying, with enough context to explain it. */
export interface AssistantMetric {
  key: string;
  label: string;
  /** Pre-formatted by the page, so the assistant never formats money itself. */
  value: string;
  /** One sentence: what this figure means. Omitted when the label says it all. */
  hint?: string;
  /** Where the user can see more. Must be a route their role may enter. */
  route?: string;
}

export type ActionKind = 'route' | 'tour' | 'help';

/**
 * Something the assistant can offer to do. Route actions are filtered against
 * the role's capabilities before they are ever rendered — the assistant must
 * not offer a destination the user would be refused at.
 */
export interface AssistantAction {
  label: string;
  kind: ActionKind;
  /** Required for `kind: 'route'`. */
  to?: string;
  /** When set, the action is hidden unless the role holds this capability. */
  capability?: Capability;
}

/** A term the assistant can define, grounded in how this product uses it. */
export interface GlossaryEntry {
  term: string;
  /** Alternate spellings and the English form, all lower-cased. */
  aliases: string[];
  definition: string;
  /** Optional pointer to where the term is visible in the product. */
  route?: string;
}

/**
 * What a page tells the assistant about itself.
 *
 * Published by the page via `useRegisterPageContext`. Pages that publish
 * nothing still get navigation, FAQ and tour help — the assistant degrades to
 * "I know where you are and what you can reach", which is honest and useful,
 * rather than pretending to understand a screen it was told nothing about.
 */
export interface PageContext {
  pageId: string;
  title: string;
  /** One or two sentences: what this page is *for*. */
  summary: string;
  metrics: AssistantMetric[];
  /** The page's current reaction, if it shows one. Reused verbatim. */
  reaction?: Reaction;
  /** The page's active recommendation, already computed by the page. */
  recommendation?: {
    headline: string;
    detail: string;
    action?: AssistantAction;
  };
  actions: AssistantAction[];
  /** Glossary terms worth offering here, by `GlossaryEntry.term`. */
  glossary: string[];
  /** Questions to offer when the panel opens on this page. 3–5. */
  suggestions: string[];
  provenance: DataProvenance;
  asOf?: string | null;
}

/* ------------------------------------------------------------ the answer */

export type AnswerType =
  | 'page'
  | 'metric'
  | 'warning'
  | 'recommendation'
  | 'navigate'
  | 'glossary'
  | 'next'
  | 'unsupported';

/**
 * A structured answer. The panel renders these fields; it never receives a
 * pre-formatted blob of text, so every answer can be laid out consistently and
 * every quoted figure stays inspectable.
 */
export interface AssistantAnswer {
  id: string;
  type: AnswerType;
  headline: string;
  /** Short. Two sentences is the target, four the hard ceiling. */
  body: string;
  /** Non-guaranteeing follow-up, for warnings and projections. */
  note?: string;
  /** Figures quoted in this answer, shown as evidence beneath it. */
  metrics: AssistantMetric[];
  actions: AssistantAction[];
  pose: MascotPose;
  tone: ReactionTone;
  /** Which page context produced this, for the "based on" line. */
  sourcePageId: string;
  provenance: DataProvenance;
}

/** One turn in the panel's short local history. */
export interface AssistantTurn {
  id: string;
  question: string;
  answer: AssistantAnswer;
}
