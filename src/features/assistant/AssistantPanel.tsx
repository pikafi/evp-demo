/**
 * The Alpha assistant panel.
 *
 * Docked to the right edge under the app bar, not a floating bubble: it belongs
 * to the shell, the way the help drawer does, and the design system forbids
 * isolating the mascot in a chatbot-style card
 * (`L3_MY_PLAN_VISUAL_DIRECTION.md` §mascot).
 *
 * Deliberately **not** a chat transcript. There are no alternating bubbles and
 * no avatars-per-line. Each answer is a *response card* — mascot, headline,
 * short body, the figures it quoted, and the actions it can take — so an answer
 * carrying real numbers looks different from a definition, and neither looks
 * like a generic model reply. The mascot sits inside the response surface, as
 * part of the answer, never floating beside it.
 *
 * The demo disclosure appears once, in the header, and never again per message.
 * Individual answers carry a provenance chip only when they are *not* plain
 * account data — a badge on every line would be noise, and its absence has to
 * mean something.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { MASCOT_ASSET } from '@/components/platform/Reaction';
import { MOTION, TONE_HEADING, TONE_SURFACE } from '@/components/platform/reactionModel';
import { Button } from '@/components/ui/Button';
import { usePrefersReducedMotion } from '@/hooks/useMotion';
import { useModalFocus } from '@/hooks/useModalFocus';
import { useAssistant } from '@/features/assistant/AssistantProvider';
import { useTour } from '@/features/tour/TourProvider';
import type { AssistantAction, AssistantAnswer } from '@/features/assistant/assistantModel';

/** Set to false to remove the assistant entirely; nothing else changes. */
export const ASSISTANT_ENABLED = true;

/**
 * Per-answer provenance chip.
 *
 * Only synthetic scenarios are badged. `seeded` is the demo account's own
 * data — the header already discloses that this is a demo, and repeating it on
 * every card is the noise the brief warns against. Reserving the chip for
 * `demo` keeps its *absence* meaningful: a badge means "this figure came from
 * a scenario, not from the account".
 */
const PROVENANCE_LABEL = {
  live: null,
  seeded: null,
  demo: '展示情境資料',
} as const;

export function AssistantPanel({ onRequestHelp }: { onRequestHelp: () => void }) {
  const assistant = useAssistant();
  const tour = useTour();
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();
  const panelRef = useModalFocus<HTMLDivElement>(assistant.open);
  const [draft, setDraft] = useState('');
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const { open, page, intro, turns, busy, pending } = assistant;

  /**
   * Screen-reader announcement for newly completed answers.
   *
   * Held in a dedicated live region rather than marking the cards themselves
   * live: the panel re-renders on every keystroke and on every queue change,
   * and a live container would re-read the whole conversation each time. The
   * region holds one string, updated only when a *new* answer id appears — so
   * a re-render of the same answer announces nothing, and the loading line is
   * never read as if it were a result.
   */
  const newest = turns.length > 0 ? turns[turns.length - 1].answer : intro;
  const announcedId = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (busy || !newest || newest.id === announcedId.current) return;
    announcedId.current = newest.id;
    setAnnouncement(
      [newest.headline, newest.body, newest.note].filter(Boolean).join('。'),
    );
  }, [busy, newest]);

  // A closed panel must not leave a stale answer queued for announcement.
  useEffect(() => {
    if (!open) {
      announcedId.current = null;
      setAnnouncement('');
    }
  }, [open]);

  // Keep the newest answer in view as the conversation grows.
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, intro, busy]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') assistant.closePanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, assistant]);

  if (!open) return null;

  const runAction = (action: AssistantAction) => {
    if (action.kind === 'route' && action.to) {
      navigate(action.to);
      return;
    }
    if (action.kind === 'help') {
      assistant.closePanel();
      onRequestHelp();
      return;
    }
    if (action.kind === 'tour') {
      assistant.closePanel();
      tour.start();
    }
  };

  const submit = () => {
    if (!draft.trim()) return;
    assistant.ask(draft);
    setDraft('');
  };

  return (
    <>
      {/* Dim is light and click-through-to-close, not a hard modal wall — the
          assistant explains the page behind it, which should stay readable. */}
      <div className="fixed inset-0 z-40 bg-navy-900/15" aria-hidden onClick={assistant.closePanel} />

      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Alpha 智慧助理"
        tabIndex={-1}
        className="fixed right-0 z-50 flex w-full max-w-[26rem] flex-col bg-surface shadow-float outline-none"
        style={{ top: 'var(--app-bar-height)', bottom: 0 }}
      >
        <header className="flex items-start gap-3 border-b border-line px-5 py-4">
          <img src={MASCOT_ASSET.neutral} alt="" aria-hidden className="w-11 shrink-0 select-none" />
          <div className="min-w-0 flex-1">
            <h2 className="text-h3 text-ink">Alpha 智慧助理</h2>
            {/* The one and only disclosure. Stated plainly, once. */}
            <p className="mt-0.5 text-small text-muted">
              此示範助理依目前頁面資料與預設規則提供說明。
            </p>
          </div>
          <button
            type="button"
            onClick={assistant.closePanel}
            aria-label="關閉助理"
            className="shrink-0 rounded-lg px-2 py-1 text-small text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink"
          >
            ✕
          </button>
        </header>

        <div ref={scrollerRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!page ? (
            <p className="text-body text-muted">
              這一頁還沒有提供可解說的資料。你可以用下方的「查看完整說明」或開啟功能導覽。
            </p>
          ) : null}

          {intro ? <ResponseCard answer={intro} onAction={runAction} reduced={reduced} /> : null}

          {turns.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-3.5 py-2 text-small text-white">
                {turn.question}
              </p>
              <ResponseCard answer={turn.answer} onAction={runAction} reduced={reduced} />
            </div>
          ))}

          {busy ? (
            <p className="text-small text-muted">
              {pending ? 'Alpha 正在整理，接著回答你選的問題…' : 'Alpha 正在整理這一頁的資料…'}
            </p>
          ) : null}

          {/* What is waiting, and a way out of it. Feedback rather than a
              disabled control that swallows the press silently. */}
          {pending ? (
            <div className="flex items-center gap-2 rounded-panel bg-inset px-3.5 py-2.5">
              <span className="min-w-0 flex-1 text-small text-ink-navy">
                <span className="text-muted">已排入：</span>
                {pending}
              </span>
              <button
                type="button"
                onClick={assistant.cancelPending}
                className="shrink-0 rounded-full px-2 py-1 text-small text-muted transition-colors duration-200 hover:bg-surface hover:text-ink"
              >
                取消
              </button>
            </div>
          ) : null}

          {/* Suggestions stay available throughout, not just on open — they are
              the fastest path to a grounded answer at any point. */}
          {page && assistant.suggestions.length > 0 ? (
            <div className="pt-1">
              <p className="text-label text-muted">你可以問</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {assistant.suggestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => assistant.ask(question)}
                    aria-describedby={pending === question ? 'assistant-pending' : undefined}
                    className={`rounded-full px-3 py-1.5 text-small transition-colors duration-200 ${
                      pending === question
                        ? 'bg-blue-100 text-blue-600 ring-1 ring-blue-600/30'
                        : 'bg-inset text-ink-navy hover:bg-blue-100 hover:text-blue-600'
                    }`}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>
        <p id="assistant-pending" className="sr-only">
          已排入佇列，將在目前的回答完成後回覆。
        </p>

        <footer className="border-t border-line px-5 py-3">
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submit();
              }}
              placeholder="輸入你的問題…"
              aria-label="輸入你的問題"
              className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-body text-ink placeholder:text-muted"
            />
            <Button size="sm" onClick={submit} disabled={busy || !draft.trim()}>
              送出
            </Button>
          </div>
          {turns.length > 0 ? (
            <button
              type="button"
              onClick={assistant.reset}
              className="mt-2 text-small text-muted transition-colors duration-200 hover:text-ink"
            >
              清除對話
            </button>
          ) : null}
        </footer>
      </aside>
    </>
  );
}

/**
 * One answer. The mascot is inside the card, sharing its surface with the
 * message — the design system's rule that a character never reacts to nothing.
 */
function ResponseCard({
  answer,
  onAction,
  reduced,
}: {
  answer: AssistantAnswer;
  onAction: (action: AssistantAction) => void;
  reduced: boolean;
}) {
  const assistant = useAssistant();
  const actions = assistant.allowedActions(answer.actions);
  const provenance = PROVENANCE_LABEL[answer.provenance];

  return (
    <div
      className={`rounded-panel px-4 py-4 ${TONE_SURFACE[answer.tone]}`}
      style={
        reduced ? undefined : { animation: `mood-strip ${MOTION.strip}ms ${MOTION.ease} both` }
      }
    >
      <div className="flex items-start gap-3">
        <img
          src={MASCOT_ASSET[answer.pose]}
          alt=""
          aria-hidden
          className="-mt-1 w-12 shrink-0 select-none"
        />
        <div className="min-w-0 flex-1">
          {/* Screen readers get the whole answer as one announcement. */}
          <p className={`text-body font-semibold ${TONE_HEADING[answer.tone]}`}>{answer.headline}</p>
          <p className="mt-1 text-small leading-6 text-ink-navy/80">{answer.body}</p>
          {answer.note ? (
            <p className="mt-2 text-small leading-6 text-ink-navy/60">{answer.note}</p>
          ) : null}
        </div>
      </div>

      {answer.metrics.length > 0 ? (
        <dl className="mt-3 space-y-1.5 border-t border-ink-navy/10 pt-3">
          {answer.metrics.map((metric) => (
            <div key={metric.key} className="flex items-baseline gap-3">
              <dt className="text-small text-slate">{metric.label}</dt>
              <dd className="tnum ml-auto text-small font-semibold text-ink-navy">{metric.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {actions.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              // Matches the dedupe key in `allowedActions`, which guarantees
              // uniqueness. Keying on the label alone collides whenever two
              // actions share a label but point at different routes.
              key={`${action.kind}:${action.to ?? action.label}`}
              type="button"
              onClick={() => onAction(action)}
              className="rounded-full bg-surface px-3 py-1.5 text-small font-semibold text-blue-600 shadow-card transition-colors duration-200 hover:bg-blue-100"
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}

      {provenance ? (
        <p className="mt-3 inline-flex items-center rounded-full bg-orange-100 px-2.5 py-1 text-label text-orange-600">
          {provenance}
        </p>
      ) : null}
    </div>
  );
}
