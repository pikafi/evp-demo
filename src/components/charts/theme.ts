/**
 * Shared chart configuration — 07_DESIGN_SYSTEM.md §Charts and
 * 09_CHART_AND_DATA_REQUIREMENTS.md §Shared rules.
 *
 * Series colors are consistent across every page: the same concept keeps the
 * same colour wherever it appears, and risk keys keep the CVD-validated
 * RR3 blue / RR4 green / RR5 red mapping carried over from the legacy build.
 */

import type { RiskKey } from '@/domain/types';

export const CHART_COLORS = {
  primary: 'var(--color-blue-600)',
  employer: 'var(--color-blue-600)',
  employee: 'var(--color-green-600)',
  growth: 'var(--color-orange-600)',
  benefit: 'var(--color-navy-900)',
  target: 'var(--color-muted)',
  band: 'var(--color-blue-100)',
  grid: 'var(--color-line)',
  axis: 'var(--color-muted)',
} as const;

export const RISK_COLORS: Record<RiskKey, string> = {
  RR3: 'var(--color-rr3)',
  RR4: 'var(--color-rr4)',
  RR5: 'var(--color-rr5)',
};

/** Allocation slice colours, in assignment order. */
export const ALLOCATION_COLORS = [
  'var(--color-blue-600)',
  'var(--color-green-600)',
  'var(--color-orange-600)',
  'var(--color-navy-900)',
  'var(--color-red-600)',
];

export const AXIS_PROPS = {
  stroke: CHART_COLORS.axis,
  tick: { fill: 'var(--color-muted)', fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: CHART_COLORS.grid },
} as const;

export const GRID_PROPS = {
  stroke: CHART_COLORS.grid,
  strokeDasharray: '3 3',
  vertical: false,
} as const;

/** Tooltip container styling shared by every chart. */
export const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: 'var(--color-surface)',
  border: '1px solid var(--color-line)',
  borderRadius: '8px',
  fontSize: '13px',
  color: 'var(--color-ink)',
  boxShadow: '0 2px 10px rgba(20,40,80,.08)',
} as const;
