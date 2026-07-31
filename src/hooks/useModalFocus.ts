/**
 * Focus management for modal surfaces — Task 7 §keyboard navigation.
 *
 * Three things every `aria-modal="true"` surface owes a keyboard user, none of
 * which the shell had before:
 *
 *  1. **Trap.** Tab must cycle inside the dialog. Without this, tabbing walks
 *     out of the dialog and into the page behind it, which is still visible
 *     but not operable — the user is editing something they cannot see.
 *  2. **Initial focus.** Focus moves into the dialog when it opens, so the
 *     next keystroke goes somewhere sensible instead of to `<body>`.
 *  3. **Restore.** On close, focus returns to whatever opened the dialog. A
 *     user who pressed Escape should be back on the button they pressed, not
 *     dumped at the top of the document.
 *
 * `aria-modal="true"` without a trap is a promise to assistive technology that
 * the rest of the page is inert. It was being made and not kept.
 *
 * Deliberately small: it queries focusable descendants on each Tab rather than
 * caching them, because these dialogs change contents as the user types (the
 * command menu's result list) and a cached list would go stale.
 */

import { useEffect, useRef } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function useModalFocus<T extends HTMLElement>(
  open: boolean,
  { autoFocus = true }: { autoFocus?: boolean } = {},
) {
  const containerRef = useRef<T | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    // Remember who opened us, before focus moves.
    restoreRef.current = document.activeElement as HTMLElement | null;

    const container = containerRef.current;
    if (autoFocus && container) {
      const first = container.querySelector<HTMLElement>(FOCUSABLE);
      // The container itself is the fallback target, so focus never stays on
      // the page behind a dialog that happens to contain no controls.
      (first ?? container).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const node = containerRef.current;
      if (!node) return;

      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      // Wrap at both ends, and pull focus back in if it has already escaped.
      if (event.shiftKey && (active === first || !node.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !node.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      // Restore only if focus is still somewhere in (or lost from) the dialog;
      // if the user has deliberately clicked elsewhere, leave them there.
      const active = document.activeElement;
      const inside = containerRef.current?.contains(active as Node);
      if ((inside || active === document.body) && restoreRef.current?.isConnected) {
        restoreRef.current.focus();
      }
    };
  }, [open, autoFocus]);

  return containerRef;
}
