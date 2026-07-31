/**
 * The assistant's persistent entry point, docked bottom-right.
 *
 * A mascot-led pill rather than a coloured circle with a speech glyph: the
 * mascot is Alpha's identity everywhere else in the product, so the control
 * needs no icon vocabulary of its own, and it cannot be mistaken for the
 * generic assistant bubble every other product ships. White surface, soft
 * platform shadow and a blue label — the same material as the header controls,
 * moved to where a persistent assistant belongs.
 *
 * **Placement avoids the demo-state controller**, which is fixed to the bottom
 * *centre* and can grow wide at 1024px. The launcher sits above that line
 * rather than beside it, so the two never collide at any supported width and
 * the pill is still reachable while a demo scenario is being switched.
 *
 * Below 1280px the label drops and the control becomes a compact circular
 * mascot mark, which is also what keeps it clear of narrower demo controls.
 */

import { useRef } from 'react';

import { MASCOT_ASSET } from '@/components/platform/Reaction';
import { MOTION } from '@/components/platform/reactionModel';
import { usePrefersReducedMotion } from '@/hooks/useMotion';
import { useAssistant } from '@/features/assistant/AssistantProvider';

export function AssistantLauncher() {
  const assistant = useAssistant();
  const reduced = usePrefersReducedMotion();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  // Hidden while the panel is open — the panel has its own close control, and
  // two controls for one thing on screen at once is clutter — but **not
  // unmounted**. The provider restores focus to this element on close, and an
  // unmounted node is disconnected by then, which silently dropped focus to
  // `<body>`. Staying mounted and inert keeps the reference valid.
  const hidden = assistant.open;

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => assistant.openPanel(buttonRef.current)}
      aria-haspopup="dialog"
      aria-expanded={assistant.open}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      aria-label="開啟 Alpha 助理"
      className={`fixed bottom-20 right-5 z-30 flex items-center gap-2 rounded-full bg-surface py-1.5 pl-1.5 pr-2 shadow-float ring-1 ring-ink-navy/10 transition-colors duration-200 hover:bg-blue-100 xl:pr-4 ${
        hidden ? 'invisible pointer-events-none' : ''
      }`}
      style={
        reduced
          ? undefined
          : { animation: `plan-land ${MOTION.figure}ms ${MOTION.ease} both` }
      }
    >
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100"
      >
        <img
          src={MASCOT_ASSET.neutral}
          alt=""
          className="h-8 w-8 select-none object-contain"
        />
      </span>
      <span className="hidden text-small font-semibold text-blue-600 xl:inline">Alpha 助理</span>
    </button>
  );
}
