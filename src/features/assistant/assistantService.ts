/**
 * Assistant service boundary.
 *
 * The same shape as the data adapter (`@/data/adapter`), for the same reason:
 * the UI talks to an interface, and swapping the deterministic demo engine for
 * a real model means implementing this once rather than editing the panel.
 *
 * `demoAssistant` answers from `PageContext` via the deterministic engine.
 * `liveAssistant` throws `NotImplementedError` on every call, exactly as the
 * live data adapter does — so switching to it fails loudly and specifically
 * instead of rendering an empty panel that looks like a model with nothing to
 * say.
 *
 * **There is no generative backend.** The product may be called an assistant,
 * but nothing here should imply a model is running: the panel carries a
 * one-time disclosure, and `AssistantAnswer.provenance` states what each answer
 * was built from.
 *
 * A future live implementation would keep the same contract, and the grounding
 * rules would move into its prompt: the `PageContext` becomes the context
 * window, `AssistantAnswer` becomes the required output schema, and the
 * capability filtering on actions stays on this side of the boundary — a model
 * must never be trusted to decide which routes a role may enter.
 */

import { NotImplementedError } from '@/data/adapter';
import { greet, respond } from '@/features/assistant/responseEngine';
import type { AssistantAnswer, PageContext } from '@/features/assistant/assistantModel';

export interface AssistantService {
  readonly source: 'demo' | 'live';
  /** The opening answer shown when the panel is first opened on a page. */
  greet(context: PageContext): Promise<AssistantAnswer>;
  ask(context: PageContext, question: string): Promise<AssistantAnswer>;
}

/**
 * A short delay so an answer reads as a response rather than an instant
 * substitution. Deliberately small — this is presentation pacing, not a fake
 * "thinking" theatre, and it is skipped entirely under reduced motion by the
 * panel, which simply does not animate the arrival.
 */
const PACING_MS = 260;

function paced<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), PACING_MS));
}

export const demoAssistant: AssistantService = {
  source: 'demo',
  greet: (context) => paced(greet(context)),
  ask: (context, question) => paced(respond(context, question)),
};

export const liveAssistant: AssistantService = {
  source: 'live',
  greet() {
    throw new NotImplementedError('assistant.greet');
  },
  ask() {
    throw new NotImplementedError('assistant.ask');
  },
};

/**
 * Selected the same way the data adapter is: by build-time env, defaulting to
 * the demo implementation. There is no live service to point at yet.
 */
export function getAssistantService(): AssistantService {
  return import.meta.env.VITE_ASSISTANT_SOURCE === 'live' ? liveAssistant : demoAssistant;
}
