import {
  BookOpen,
  Calendar,
  Droplets,
  Dumbbell,
  Flag,
  Flame,
  Footprints,
  Heart,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import type { AccentColor } from '../../shared/cadence';
import { ACCENT_COLORS } from '../utils/presets';

export const TRACKER_ICON_OPTIONS = [
  'footprints',
  'droplets',
  'dumbbell',
  'flag',
  'calendar',
  'sparkles',
  'timer',
  'flame',
  'heart',
  'book',
  'target',
] as const;

export function TrackerIcon({
  name,
  size = 18,
  color,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  const props = { size, strokeWidth: 2, color, 'aria-hidden': true as const };
  switch (name) {
    case 'footprints':
      return <Footprints {...props} />;
    case 'droplets':
      return <Droplets {...props} />;
    case 'dumbbell':
      return <Dumbbell {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'calendar':
      return <Calendar {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'timer':
      return <Timer {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    default:
      return <Target {...props} />;
  }
}

export function IconBadge({
  icon,
  color,
  size = 38,
}: {
  icon: string;
  color: AccentColor;
  size?: number;
}) {
  const token = ACCENT_COLORS[color] ?? ACCENT_COLORS.blue;
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        background: token.soft,
        color: token.hex,
        display: 'inline-grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <TrackerIcon name={icon} size={Math.round(size * 0.5)} />
    </span>
  );
}
