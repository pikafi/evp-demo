/**
 * Formatting helpers.
 *
 * `formatNT` and `formatPercent` are ports of `fmtNT` / `pct` from the legacy
 * build (index.html:96, 103). The 億/萬 convention they implement is what every
 * Traditional Chinese money figure in the product relies on, so the rounding
 * behaviour is preserved exactly rather than replaced with Intl defaults.
 */

/** Full currency, e.g. `NT$1,250,000`. Legacy `fmtUSD`. */
export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return `NT$${Math.round(value).toLocaleString('zh-TW')}`;
}

/**
 * Compact Traditional Chinese money units. Legacy `fmtNT`.
 * ≥ 1e8 → 億 (2 dp); ≥ 1e4 → 萬 (0 dp above 1e7, else 1 dp); otherwise grouped.
 */
export function formatNT(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2)} 億`;
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(abs >= 1e7 ? 0 : 1)} 萬`;
  return `${sign}${Math.round(abs).toLocaleString('zh-TW')}`;
}

/** Signed percentage from a 0–100 value, e.g. `+12.5%`. Legacy `pct`. */
export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(digits)}%`;
}

/** Unsigned percentage from a 0–100 value, e.g. `62.5%`. */
export function formatRatio(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

/** `2026-07-28` → `2026/07/28`. */
export function formatDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, '/');
}

/** Data-freshness stamp, e.g. `2026/07/28 14:00 (UTC+8)`. */
export function formatTimestamp(iso: string): string {
  const normalized = iso.replace('T', ' ');
  const [date, time = ''] = normalized.split(' ');
  return `${date.replace(/-/g, '/')} ${time.slice(0, 5)} (UTC+8)`.trim();
}
