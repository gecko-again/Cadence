import type { AccentColor, Tracker, TrackerKind } from '../../shared/cadence';
export { createStarterState } from '../../shared/starterState';

export interface AccentToken {
  label: string;
  hex: string;
  soft: string;
}

export const ACCENT_COLORS: Record<AccentColor, AccentToken> = {
  coral: { label: 'Move Pink', hex: '#FA114F', soft: 'rgba(250, 17, 79, 0.16)' },
  lime: { label: 'Activity Green', hex: '#30D158', soft: 'rgba(48, 209, 88, 0.16)' },
  cyan: { label: 'Sky Teal', hex: '#32ADE6', soft: 'rgba(50, 173, 230, 0.16)' },
  blue: { label: 'System Blue', hex: '#0A84FF', soft: 'rgba(10, 132, 255, 0.16)' },
  orange: { label: 'Warm Orange', hex: '#FF9F0A', soft: 'rgba(255, 159, 10, 0.16)' },
  purple: { label: 'Iris Purple', hex: '#BF5AF2', soft: 'rgba(191, 90, 242, 0.16)' },
  amber: { label: 'Notes Amber', hex: '#FFD60A', soft: 'rgba(255, 214, 10, 0.18)' },
};

export interface TrackerTemplate {
  id: string;
  name: string;
  description: string;
  kind: TrackerKind;
  icon: string;
  color: AccentColor;
  defaults: Partial<Tracker>;
}

export const TRACKER_TEMPLATES: TrackerTemplate[] = [
  {
    id: 'tpl-steps',
    name: 'Daily Steps',
    description: '10,000 steps goal with quick +1k / +2.5k taps',
    kind: 'fitness',
    icon: 'footprints',
    color: 'coral',
    defaults: {
      title: 'Daily Steps',
      subtitle: 'Stay active all day',
      unit: 'steps',
      target: 10000,
      quickSteps: [1000, 2500],
      period: 'daily',
    },
  },
  {
    id: 'tpl-water',
    name: 'Hydration',
    description: 'Daily 3,000 ml water tracker',
    kind: 'fitness',
    icon: 'droplets',
    color: 'cyan',
    defaults: {
      title: 'Hydration',
      subtitle: 'Daily water intake',
      unit: 'ml',
      target: 3000,
      quickSteps: [250, 500],
      period: 'daily',
    },
  },
  {
    id: 'tpl-training',
    name: 'Training Days',
    description: '4x/week split with smart rest days',
    kind: 'training',
    icon: 'dumbbell',
    color: 'lime',
    defaults: {
      title: 'Strength Training',
      subtitle: '4 sessions each week',
      weeklyGoal: 4,
      scheduledDays: [1, 3, 5, 6],
    },
  },
  {
    id: 'tpl-event',
    name: 'Event Countdown',
    description: 'Days remaining + milestone checkpoints',
    kind: 'countdown',
    icon: 'flag',
    color: 'orange',
    defaults: {
      title: 'Big Event',
      subtitle: 'Target date countdown',
    },
  },
  {
    id: 'tpl-habit',
    name: 'Clean Streak',
    description: 'Count days since starting a streak',
    kind: 'habit',
    icon: 'sparkles',
    color: 'purple',
    defaults: {
      title: 'Clean Streak',
      subtitle: 'Keep the momentum going',
      habitMode: 'days-since',
      bestStreak: 30,
    },
  },
  {
    id: 'tpl-focus',
    name: 'Deep Focus',
    description: 'Daily focused work or study minutes',
    kind: 'focus',
    icon: 'timer',
    color: 'blue',
    defaults: {
      title: 'Deep Work',
      subtitle: 'Focused study or practice',
      unit: 'min',
      target: 120,
      quickSteps: [25, 45],
      period: 'daily',
    },
  },
];
