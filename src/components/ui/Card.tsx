/**
 * Card — the platform surface.
 *
 * This is the single highest-leverage object in the design system: almost
 * every page composes its content from Cards, so the surface language is set
 * here once rather than page by page.
 *
 * The treatment comes from the L3 My Plan direction, stepped down to a scale
 * that works on dense operational screens:
 *
 *   radius   20px (`--radius-panel`). My Plan's hero cards use 36px; that size
 *            is reserved for a page's single dominant composition. 20px is the
 *            everyday surface — clearly rounded, not comical on a table.
 *   edge     a soft two-layer shadow, no border. A hairline contact shadow
 *            gives the card an edge; a wide, very low opacity ambient shadow
 *            sits it on the canvas instead of pasting it there. This replaced
 *            the previous 1px border, which read as ruled paper.
 *   padding  24px, unchanged, so adopting the new surface moved no content.
 *
 * One coherent concept per card. Do not nest cards more than one level deep —
 * a card inside a card inside a card is the shape the legacy build had, and it
 * is what made it feel filed rather than designed. Where an inner grouping is
 * needed, use `tone="inset"`, which is a tinted seat rather than a second card.
 */

import type { CSSProperties, ReactNode } from 'react';

/**
 * `default`  white, the standard surface.
 * `brand`    filled Alpha blue. The page's single most important action or
 *            recommendation — one per page, or the emphasis means nothing.
 * `inset`    a tinted seat *inside* another card, for a chart and its figures.
 * `hero`     white at hero radius, for a page's dominant composition only.
 */
export type CardTone = 'default' | 'brand' | 'inset' | 'hero';

const TONES: Record<CardTone, string> = {
  default: 'rounded-panel bg-surface shadow-card',
  brand: 'rounded-panel bg-blue-600 text-white shadow-card',
  inset: 'rounded-inset bg-inset',
  hero: 'rounded-hero bg-surface shadow-card',
};

interface CardProps {
  children: ReactNode;
  className?: string;
  /** `none` when the card owns its own internal padding (e.g. a full-bleed table). */
  padding?: 'default' | 'none';
  tone?: CardTone;
  /** Entrance animation, supplied by a page that stages a reveal. */
  style?: CSSProperties;
  /**
   * Guided-tour anchor. Declared explicitly rather than spreading arbitrary
   * props: JSX spread does not excess-property-check, so an un-forwarded
   * `data-tour` would compile cleanly and then be silently dropped, leaving the
   * tour unable to find a step it was told exists.
   */
  'data-tour'?: string;
}

export function Card({
  children,
  className,
  padding = 'default',
  tone = 'default',
  style,
  'data-tour': dataTour,
}: CardProps) {
  return (
    <section
      className={[TONES[tone], padding === 'default' ? 'p-6' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={style}
      data-tour={dataTour}
    >
      {children}
    </section>
  );
}

interface CardHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Set on a `brand` card, where the default ink would be invisible. */
  onBrand?: boolean;
}

export function CardHeader({ title, description, action, onBrand = false }: CardHeaderProps) {
  return (
    <header className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className={`text-h3 ${onBrand ? 'text-white' : 'text-ink'}`}>{title}</h2>
        {description ? (
          <p className={`mt-1 text-small ${onBrand ? 'text-white/85' : 'text-muted'}`}>
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  );
}
