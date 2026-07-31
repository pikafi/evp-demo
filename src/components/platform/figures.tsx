/**
 * The figure vocabulary: how Alpha states a number.
 *
 * These are the pieces that repeat across L1, L2 and L3 once the pages are
 * looked at side by side — a dominant figure with its label, a labelled row in
 * a summary list, a progress track with its reading, a legend tying colours to
 * amounts, and a soft status pill. They exist because the alternative was the
 * same twelve utility classes retyped on every page, drifting a little each
 * time.
 *
 * Shared rules they encode:
 *
 *  - Money and percentages are tabular (`tnum`) everywhere, so columns align
 *    and a figure does not jitter while it counts.
 *  - One dominant figure per page, at hero scale. Everything else steps down.
 *  - A figure that a reaction is pointing at accepts a focus ring; nothing
 *    else about it changes.
 *  - Rules, not boxes. Summary rows are separated by hairlines rather than
 *    nested cards — nesting cards inside cards is what made the legacy build
 *    feel filed rather than designed.
 */

import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { formatRatio } from '@/lib/format';

/* ------------------------------------------------------------ hero figure */

/**
 * The one figure a page is about, at hero scale.
 *
 * At most one per page. If a second figure wants this size, the page has not
 * decided what it is for.
 */
export function HeroFigure({
  label,
  value,
  detail,
  tone = 'ink',
  style,
  className = '',
}: {
  label: string;
  /** Pre-formatted. Count-up belongs to the page, which owns the timing. */
  value: string;
  detail?: ReactNode;
  /** `onBrand` for a figure sitting on a filled blue card. */
  tone?: 'ink' | 'onBrand';
  /** Focus ring supplied by the page's reaction layer. */
  style?: CSSProperties;
  className?: string;
}) {
  const onBrand = tone === 'onBrand';
  return (
    <div className={className}>
      <p className={`text-body ${onBrand ? 'text-white/85' : 'text-slate'}`}>{label}</p>
      <p
        className={`tnum mt-1.5 inline-block rounded-2xl text-hero tracking-[-0.02em] ${
          onBrand ? 'text-white' : 'text-ink-navy'
        }`}
        style={style}
      >
        {value}
      </p>
      {detail ? (
        <p className={`tnum mt-1.5 text-body ${onBrand ? 'text-white/85' : 'text-slate'}`}>
          {detail}
        </p>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------- metric row */

/**
 * One supporting metric: label and figure on the first line, evidence and its
 * link on the second, so a full explanation fits a narrow column without
 * wrapping mid-phrase.
 */
export function MetricRow({
  label,
  value,
  detail,
  valueClassName = 'text-ink-navy',
  link,
  style,
}: {
  label: string;
  value: string;
  detail?: ReactNode;
  valueClassName?: string;
  link?: { to: string; label: string };
  /** Focus ring supplied by the page's reaction layer. */
  style?: CSSProperties;
}) {
  // The radius exists only so a focus ring is not a hard rectangle. Applied
  // unconditionally it would round the divider rule's ends, so it is present
  // only on the row a reaction is pointing at.
  const focused = style !== undefined && Object.keys(style).length > 0;
  return (
    <div
      className={`border-b border-line py-3.5 last:border-b-0 ${focused ? 'rounded-xl' : ''}`}
      style={style}
    >
      <div className="flex items-baseline gap-4">
        <dt className="text-body text-slate">{label}</dt>
        <dd className={`tnum ml-auto text-h3 font-bold ${valueClassName}`}>{value}</dd>
      </div>
      {detail || link ? (
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="tnum min-w-0 text-small text-slate">{detail}</span>
          {link ? (
            <Link
              to={link.to}
              className="ml-auto shrink-0 text-small font-medium text-blue-600 hover:underline"
            >
              {link.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------- progress track */

/**
 * A goal-progress bar and its reading.
 *
 * The fill is always driven by the value; the animation only affects how it
 * gets there. Under reduced motion, or after the first paint, it is simply
 * drawn at its final width — progress is information, never something hidden
 * behind an animation.
 */
export function ProgressTrack({
  value,
  label,
  detail,
  animate = false,
  delay = 0,
  style,
}: {
  /** 0–100. Values above 100 fill the track; the reading shows the real number. */
  value: number;
  label?: ReactNode;
  detail?: ReactNode;
  animate?: boolean;
  delay?: number;
  /** Focus ring supplied by the page's reaction layer. */
  style?: CSSProperties;
}) {
  const width = Math.min(Math.max(value, 0), 100);
  return (
    <div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-silver" style={style}>
        <div
          className="h-full rounded-full bg-blue-600"
          style={
            animate
              ? ({
                  ['--plan-extent' as string]: `${width}%`,
                  animation: `plan-extend 600ms ${delay}ms cubic-bezier(0.16,1,0.3,1) both`,
                } as CSSProperties)
              : { width: `${width}%` }
          }
        />
      </div>
      {label ? <p className="tnum mt-3 text-body text-ink-navy">{label}</p> : null}
      {detail ? <p className="tnum mt-1 text-small text-slate">{detail}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------- data legend */

export interface LegendEntry {
  key: string;
  label: string;
  /** Pre-formatted amount. */
  value: string;
  /** 0–100. Omit where a share is not meaningful. */
  pct?: number;
  color: string;
}

/**
 * The legend for a composition chart, carrying the exact figures rather than
 * only the colours. A legend that names a colour but makes the reader estimate
 * the amount off the chart is not doing its job.
 *
 * `total` draws the summing rule that makes the parts read as one whole.
 */
export function DataLegend({
  entries,
  total,
  className = '',
}: {
  entries: LegendEntry[];
  total?: { label: string; value: string };
  className?: string;
}) {
  return (
    <dl className={`w-full min-w-0 ${className}`}>
      {entries.map((entry) => (
        <div key={entry.key} className="flex items-center gap-3 border-b border-ink-navy/10 py-3">
          <span
            aria-hidden
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <dt className="text-small text-slate">{entry.label}</dt>
          <dd className="tnum ml-auto text-body font-bold text-ink-navy">{entry.value}</dd>
          {entry.pct !== undefined ? (
            <span className="tnum w-11 shrink-0 text-right text-small text-slate">
              {formatRatio(entry.pct)}
            </span>
          ) : null}
        </div>
      ))}
      {total ? (
        <div className="mt-1 flex items-baseline gap-3 border-t-2 border-ink-navy pt-3">
          <dt className="text-small text-slate">{total.label}</dt>
          <dd className="tnum ml-auto text-h3 font-bold text-ink-navy">{total.value}</dd>
        </div>
      ) : null}
    </dl>
  );
}

/* -------------------------------------------------------------------- pill */

export type PillTone = 'neutral' | 'positive' | 'attention' | 'brand' | 'onBrand';

const PILL_TONES: Record<PillTone, string> = {
  neutral: 'bg-inset text-ink-navy',
  positive: 'bg-blue-100 text-blue-600',
  attention: 'bg-orange-100 text-orange-600',
  brand: 'bg-blue-600 text-white',
  onBrand: 'bg-white/15 text-white',
};

/**
 * Soft status pill. Full-radius and lightly filled — the same shape language
 * as the primary action and the progress track, which is most of what keeps
 * the platform reading as friendly rather than filed.
 */
export function Pill({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: PillTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-small font-semibold ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
