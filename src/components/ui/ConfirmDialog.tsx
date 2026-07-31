/**
 * Confirmation dialog — 02_FEATURES.md §Global ("confirmation dialogs for
 * destructive or consequential actions") and Task 7.
 *
 * One shared dialog replaces the single bespoke one that existed inline in the
 * L1 accounts screen, so every consequential action in the platform asks the
 * same way and gets the same keyboard behaviour.
 *
 * What makes an action need this: it destroys work the user cannot trivially
 * redo (removing a holding from a model they are editing, wiping onboarding
 * progress), or it changes something other people see. Reversible navigation
 * and read-only actions must not use it — a confirmation on everything trains
 * users to dismiss confirmations.
 *
 * `tone="danger"` is for genuinely destructive actions only. Following the
 * design system §2, red is reserved for failure and destruction; a merely
 * consequential action uses the default and reads as a question, not an alarm.
 */

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { useModalFocus } from '@/hooks/useModalFocus';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '確認',
  cancelLabel = '取消',
  tone = 'default',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  /** Disables both actions while the confirmed work is in flight. */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useModalFocus<HTMLDivElement>(open);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-navy-900/30"
        aria-hidden
        onClick={busy ? undefined : onCancel}
      />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onCancel();
        }}
        className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-panel bg-surface p-6 shadow-float"
      >
        <h2 id="confirm-title" className="text-h3 text-ink">
          {title}
        </h2>
        <div className="mt-2 text-body text-muted">{description}</div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'primary'}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? '處理中…' : confirmLabel}
          </Button>
        </div>
      </div>
    </>
  );
}
