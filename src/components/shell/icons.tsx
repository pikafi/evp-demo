/**
 * The handful of chrome icons the shell needs, inlined rather than pulling in an
 * icon package. Every icon is decorative — per 07_DESIGN_SYSTEM.md, important
 * actions keep their text label and icons only support it.
 */

const BASE = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function ChevronDownIcon() {
  return (
    <svg {...BASE}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg {...BASE}>
      <path d="M8 2a4 4 0 0 0-4 4v2.5L3 11h10l-1-2.5V6a4 4 0 0 0-4-4Z" />
      <path d="M6.5 13a1.5 1.5 0 0 0 3 0" />
    </svg>
  );
}

export function HelpIcon() {
  return (
    <svg {...BASE}>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.4 6.2a1.7 1.7 0 1 1 2 1.7v1" />
      <path d="M8.4 11.4h-.01" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg {...BASE}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}
