/**
 * Goal-progress ring. Drawn from the value via stroke-dashoffset rather than
 * from fixed path coordinates, per 09_CHART_AND_DATA_REQUIREMENTS.md.
 */

import { formatRatio } from '@/lib/format';

interface ProgressRingProps {
  /** 0–100. Values above 100 fill the ring but the label shows the real number. */
  value: number;
  size?: number;
  stroke?: number;
  label: string;
  /** Ring colour; defaults to the primary series colour. */
  color?: string;
}

export function ProgressRing({
  value,
  size = 148,
  stroke = 16,
  label,
  color = 'var(--color-blue-600)',
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(Math.max(value, 0), 100);
  const offset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label} ${formatRatio(value)}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-subtle)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 320ms var(--ease-standard)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum text-h2 text-ink">{formatRatio(value)}</span>
        <span className="mt-0.5 text-small text-muted">{label}</span>
      </div>
    </div>
  );
}
