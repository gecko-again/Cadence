import type { AccentColor } from '../../shared/cadence';
import { ACCENT_COLORS } from '../utils/presets';

export interface RingDatum {
  id: string;
  label: string;
  pct: number; // 0..100
  color: AccentColor;
  valueLabel: string;
}

/**
 * Apple Watch-style concentric progress rings rendered with crisp rounded caps.
 */
export function ActivityRings({
  rings,
  size = 136,
  strokeWidth = 12,
  gap = 4,
}: {
  rings: RingDatum[];
  size?: number;
  strokeWidth?: number;
  gap?: number;
}) {
  const visibleRings = rings.slice(0, 3);
  const center = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={
        visibleRings.length > 0
          ? visibleRings.map((r) => `${r.label}: ${r.pct}%`).join(', ')
          : 'Activity rings'
      }
      style={{ flexShrink: 0 }}
    >
      {visibleRings.map((ring, idx) => {
        const radius = center - strokeWidth / 2 - idx * (strokeWidth + gap) - 2;
        if (radius <= 4) return null;
        const circumference = 2 * Math.PI * radius;
        const clamped = Math.max(0, Math.min(100, ring.pct));
        const offset = circumference - (clamped / 100) * circumference;
        const hex = ACCENT_COLORS[ring.color]?.hex ?? ACCENT_COLORS.blue.hex;

        return (
          <g key={ring.id}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={hex}
              strokeOpacity={0.18}
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={hex}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${center} ${center})`}
              style={{
                transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </g>
        );
      })}
    </svg>
  );
}
