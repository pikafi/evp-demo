/**
 * The platform demo control.
 *
 * This is a presentation product: any state-dependent behaviour has to be
 * reachable in one click, in front of an audience, without a reload and
 * without waiting for real data to happen to be in the right shape.
 *
 * The contract:
 *
 *  - Every state a page can show is one button.
 *  - Pressing the *active* state replays it. Pages get this by composing
 *    `useReplay`'s nonce into their React keys.
 *  - Automatic behaviour stays available and stays first, so the honest
 *    reading of real data is never buried behind the demo.
 *  - States built on synthetic data are marked here *and* on the page. An
 *    operator must be able to see which buttons will show invented figures
 *    before pressing one.
 *  - The whole control collapses to a single pill, and a page removes it by
 *    not rendering it. No other code changes when the demo tooling goes.
 *
 * Deliberately fixed to the viewport rather than placed in the layout: it
 * belongs to the demo, not to the page, and it must not shift the composition
 * being demonstrated.
 */

export interface DemoOption {
  /** Stable key — also the value the page switches on. */
  key: string;
  label: string;
  /** True when selecting this shows figures the real data does not support. */
  usesDemoData?: boolean;
  /** What the synthetic scenario changes. Shown on hover and on the page. */
  demoLabel?: string;
}

export function DemoController({
  options,
  active,
  onPick,
  open,
  onToggle,
  label = '展示狀態',
}: {
  options: DemoOption[];
  active: string;
  /** Called on every press, including a press of the already-active option. */
  onPick: (key: string) => void;
  open: boolean;
  onToggle: () => void;
  label?: string;
}) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink-navy px-4 py-2 text-small font-semibold text-white shadow-card"
      >
        {label}
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-full bg-surface p-2 pl-3 shadow-card ring-1 ring-ink-navy/10">
      <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-1 text-label text-orange-600">
        {label}
      </span>
      {options.map((option, index) => {
        const selected = option.key === active;
        // The first option is the automatic one by convention; it is tinted
        // even when inactive so the honest default stays visible.
        const isAuto = index === 0;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={selected}
            title={option.usesDemoData ? option.demoLabel : undefined}
            onClick={() => onPick(option.key)}
            className={[
              'shrink-0 rounded-full px-3.5 py-1.5 text-small font-semibold transition-colors duration-150',
              selected
                ? 'bg-blue-600 text-white'
                : isAuto
                  ? 'text-blue-600 hover:bg-blue-100'
                  : 'text-slate hover:bg-inset',
            ].join(' ')}
          >
            {option.label}
            {option.usesDemoData ? (
              <span
                aria-label="使用展示資料"
                className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                  selected ? 'bg-white/70' : 'bg-orange-600'
                }`}
              />
            ) : null}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onToggle}
        aria-label={`隱藏${label}控制`}
        className="ml-1 shrink-0 rounded-full px-2.5 py-1.5 text-small text-slate hover:bg-inset"
      >
        ✕
      </button>
    </div>
  );
}
