/**
 * Contextual help drawer.
 *
 * Task 1 built the shell affordance and its motion (250–350ms for a page-level
 * panel, per 07_DESIGN_SYSTEM.md). Task 6 fills it with the two things
 * 02_FEATURES.md §Global asks for — "contextual help and FAQ access":
 *
 *  - **Where you are.** A short line naming the current section and what it is
 *    for, resolved from the navigation model rather than a second hard-coded
 *    route table, so a route rename cannot leave the help text lying.
 *  - **The FAQ**, ported verbatim from the legacy build and filtered to the
 *    signed-in role. A fund manager is not offered an answer about their own
 *    自提金, and an employee is not offered one about drift thresholds they
 *    cannot act on.
 *
 * Answers are native `<details>`, the same element `Disclosure` uses, so the
 * drawer keeps the platform's disclosure behaviour and needs no open-state
 * bookkeeping of its own.
 */

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/auth/permissions';
import { findNavItem } from '@/navigation';
import { useAsync } from '@/hooks/useAsync';
import { useDismissable } from '@/hooks/useDismissable';
import { useModalFocus } from '@/hooks/useModalFocus';
import { CloseIcon, HelpIcon } from '@/components/shell/icons';
import { useTour } from '@/features/tour/TourProvider';
import type { FaqEntry } from '@/domain/types';

export function HelpDrawer({
  /**
   * Lets the shell open this drawer from elsewhere — the assistant's
   * 「查看完整說明」 action hands off to the FAQ rather than duplicating it.
   * A registration callback rather than a controlled `open` prop, so the
   * drawer keeps owning its own dismissal behaviour.
   */
  registerOpen,
}: {
  registerOpen?: (openDrawer: () => void) => void;
} = {}) {
  const { open, setOpen, close, toggle, ref } = useDismissable<HTMLDivElement>();
  // `aria-modal="true"` promises assistive technology that the page behind is
  // inert; without a trap that promise was not kept.
  const panelRef = useModalFocus<HTMLElement>(open);
  const { role, adapter } = useSession();
  const { pathname } = useLocation();
  const tour = useTour();
  // Focus returns here when the tour ends. The button inside the drawer is
  // gone by then — the drawer closes as the tour starts — so the *trigger*
  // is registered instead: it is always mounted, and it is the control the
  // user would reach for to replay.
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // Only fetched once the drawer has been opened — help content is never on
  // the critical path of a page load.
  const { data, status } = useAsync<FaqEntry[]>(
    () => (open ? adapter.listFaqs() : Promise.resolve([])),
    [adapter, open],
  );

  const section = role ? findNavItem(role, pathname) : undefined;
  const entries = (data ?? []).filter((entry) => (role ? entry.roles.includes(role) : true));

  // Preserve the seed's category order rather than sorting alphabetically —
  // the legacy FAQ reads as a sequence (before / during / after).
  const categories: string[] = [];
  entries.forEach((entry) => {
    if (!categories.includes(entry.category)) categories.push(entry.category);
  });

  useEffect(() => {
    registerOpen?.(() => setOpen(true));
  }, [registerOpen, setOpen]);

  // A drawer covers the page; lock background scroll while it is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label="說明"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink"
      >
        <HelpIcon />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40 bg-navy-900/20" aria-hidden />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="說明"
            tabIndex={-1}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-surface shadow-float outline-none"
          >
            <header className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-h3 text-ink">說明</h2>
              <button
                type="button"
                onClick={close}
                aria-label="關閉說明"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink"
              >
                <CloseIcon />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Where you are. A tinted seat, not a nested card. */}
              {role ? (
                <div className="rounded-panel bg-inset px-5 py-4">
                  <p className="text-label text-muted">目前位置</p>
                  <p className="mt-1.5 text-body font-semibold text-ink-navy">
                    {section ? section.label : ROLE_LABELS[role]}
                  </p>
                  <p className="mt-1 text-small text-slate">{ROLE_DESCRIPTIONS[role]}</p>
                </div>
              ) : null}

              {/* Tour entry point. Placed above the FAQ because "show me
                  around" is the question someone opens Help to ask before they
                  know which FAQ entry they need. */}
              {role ? (
                <button
                  type="button"
                  onClick={() => {
                    tour.setLauncher(triggerRef.current);
                    close();
                    tour.start(role);
                  }}
                  className="mt-4 flex w-full items-center gap-3 rounded-panel bg-blue-100 px-5 py-4 text-left transition-colors duration-200 hover:bg-blue-100/70"
                >
                  <span aria-hidden className="text-h3">🧭</span>
                  <span className="min-w-0">
                    <span className="block text-body font-semibold text-blue-600">
                      {tour.state.recordOf(role).completed ? '重新查看導覽' : '功能導覽'}
                    </span>
                    <span className="mt-0.5 block text-small text-muted">
                      用 5 分鐘認識這個角色最常用的頁面與操作。
                    </span>
                  </span>
                </button>
              ) : null}

              <h3 className="mt-6 text-label text-muted">常見問題</h3>

              {status === 'loading' ? (
                <p className="mt-3 text-small text-muted">載入說明內容…</p>
              ) : status === 'error' ? (
                <p className="mt-3 text-small text-muted">無法載入說明內容。</p>
              ) : entries.length === 0 ? (
                <p className="mt-3 text-small text-muted">目前沒有適用於此身分的說明條目。</p>
              ) : (
                categories.map((category) => (
                  <section key={category} className="mt-4">
                    <p className="text-small font-semibold text-ink-navy">{category}</p>
                    <div className="mt-1">
                      {entries
                        .filter((entry) => entry.category === category)
                        .map((entry) => (
                          <details key={entry.id} className="group border-b border-line py-3 last:border-b-0">
                            <summary className="flex cursor-pointer list-none items-start gap-2 text-body text-ink">
                              <svg
                                aria-hidden
                                viewBox="0 0 16 16"
                                fill="none"
                                className="mt-1 h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-90"
                              >
                                <path
                                  d="M6 4l4 4-4 4"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              {entry.question}
                            </summary>
                            <p className="mt-2 pl-5 text-small leading-6 text-muted">{entry.answer}</p>
                          </details>
                        ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </aside>
        </>
      ) : null}
    </div>
  );
}
