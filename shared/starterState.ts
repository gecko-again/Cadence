import type { CadenceState, DailyEntry, Tracker, WidgetConfig } from './cadence';

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addLocalDaysIso(isoDate: string, offsetDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + offsetDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Generates clean starter data for first-run experience across both Electron and web preview.
 */
export function createStarterState(): CadenceState {
  const today = getLocalTodayIso();
  const yesterday = addLocalDaysIso(today, -1);
  const eventTarget = addLocalDaysIso(today, 42);
  const eventStart = addLocalDaysIso(today, -18);
  const tripTarget = addLocalDaysIso(today, 14);
  const tripStart = addLocalDaysIso(today, -10);

  const trainingLogs: Tracker['trainingLogs'] = {};
  for (let i = 20; i >= 1; i--) {
    const dayIso = addLocalDaysIso(today, -i);
    const [yy, mm, dd] = dayIso.split('-').map(Number);
    const dow = new Date(yy, mm - 1, dd).getDay();
    if ([1, 3, 5, 6].includes(dow)) {
      trainingLogs[dayIso] = {
        status: 'trained',
        intensity: dow === 6 ? 'intense' : 'moderate',
        label:
          dow === 1
            ? 'Push Day'
            : dow === 3
              ? 'Pull & Core'
              : dow === 5
                ? 'Legs'
                : 'Long Run',
      };
    } else if (dow === 0 || dow === 4) {
      trainingLogs[dayIso] = { status: 'rest' };
    }
  }

  const trackers: Tracker[] = [
    {
      id: 'trk-steps',
      kind: 'fitness',
      title: 'Daily Steps',
      subtitle: 'Keep moving through the day',
      icon: 'footprints',
      color: 'coral',
      pinned: true,
      createdAt: new Date().toISOString(),
      unit: 'steps',
      target: 10000,
      quickSteps: [1000, 2500],
      period: 'daily',
      dailyValues: {
        [yesterday]: 9200,
        [today]: 6850,
      },
    },
    {
      id: 'trk-hydration',
      kind: 'fitness',
      title: 'Hydration',
      subtitle: 'Daily water intake',
      icon: 'droplets',
      color: 'cyan',
      pinned: true,
      createdAt: new Date().toISOString(),
      unit: 'ml',
      target: 3000,
      quickSteps: [250, 500],
      period: 'daily',
      dailyValues: {
        [yesterday]: 2750,
        [today]: 2000,
      },
    },
    {
      id: 'trk-training',
      kind: 'training',
      title: 'Strength & Conditioning',
      subtitle: '4 sessions every week',
      icon: 'dumbbell',
      color: 'lime',
      pinned: true,
      createdAt: new Date().toISOString(),
      weeklyGoal: 4,
      scheduledDays: [1, 3, 5, 6],
      trainingLogs,
    },
    {
      id: 'trk-half-marathon',
      kind: 'countdown',
      title: 'City Half Marathon',
      subtitle: 'Race morning at 6:30 AM',
      icon: 'flag',
      color: 'orange',
      pinned: true,
      createdAt: new Date().toISOString(),
      targetDate: eventTarget,
      startDate: eventStart,
      milestones: [
        { id: 'ms-1', title: 'Complete 15 km tempo run', done: true },
        { id: 'ms-2', title: 'Pick up race bib & gear', done: false },
        { id: 'ms-3', title: 'Begin 7-day taper week', done: false },
      ],
    },
    {
      id: 'trk-trip',
      kind: 'countdown',
      title: 'Mountain Retreat',
      subtitle: 'Weekend cabin getaway',
      icon: 'calendar',
      color: 'blue',
      pinned: false,
      createdAt: new Date().toISOString(),
      targetDate: tripTarget,
      startDate: tripStart,
      milestones: [
        { id: 'ms-4', title: 'Confirm cabin check-in time', done: true },
        { id: 'ms-5', title: 'Pack trail shoes & jacket', done: false },
      ],
    },
    {
      id: 'trk-clean-streak',
      kind: 'habit',
      title: 'No Added Sugar',
      subtitle: 'Clean nutrition streak',
      icon: 'sparkles',
      color: 'purple',
      pinned: false,
      createdAt: new Date().toISOString(),
      habitMode: 'days-since',
      streakStartDate: addLocalDaysIso(today, -11),
      bestStreak: 19,
    },
  ];

  const dailyEntries: Record<string, DailyEntry> = {
    [yesterday]: {
      date: yesterday,
      tasks: [
        {
          id: 'task-y1',
          text: 'Finish 45-min mobility & core session',
          done: true,
          priority: 'normal',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'task-y2',
          text: 'Order running socks for race prep',
          done: false,
          priority: 'normal',
          createdAt: new Date().toISOString(),
        },
      ],
      note: 'Felt energized after yesterday’s run. Keep hydration steady before evening sessions.',
      pinnedNote: false,
      mood: 'good',
      updatedAt: new Date().toISOString(),
    },
    [today]: {
      date: today,
      tasks: [
        {
          id: 'task-t1',
          text: 'Hit 10,000 steps before dinner',
          done: false,
          priority: 'high',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'task-t2',
          text: 'Log today’s training session',
          done: false,
          priority: 'normal',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'task-t3',
          text: 'Drink 3,000 ml of water',
          done: false,
          priority: 'normal',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'task-t4',
          text: 'Prep gym bag & bottle for tomorrow',
          done: true,
          priority: 'normal',
          createdAt: new Date().toISOString(),
        },
      ],
      note: 'Focus on clean form and steady breathing today. Keep dinner high in protein.',
      pinnedNote: true,
      mood: 'great',
      updatedAt: new Date().toISOString(),
    },
  };

  const widgets: WidgetConfig[] = [
    {
      id: 'wgt-countdown-sm',
      size: 'small',
      kind: 'countdown',
      trackerId: 'trk-half-marathon',
      glassStyle: 'auto',
      alwaysOnTop: false,
      locked: false,
      visible: false,
    },
    {
      id: 'wgt-rings-md',
      size: 'medium',
      kind: 'fitness',
      title: 'Daily Rings',
      secondaryTrackerIds: ['trk-steps', 'trk-hydration', 'trk-training'],
      glassStyle: 'auto',
      alwaysOnTop: false,
      locked: false,
      visible: false,
    },
    {
      id: 'wgt-today-lg',
      size: 'large',
      kind: 'daily-tasks',
      title: 'Today Hub',
      trackerId: 'trk-half-marathon',
      secondaryTrackerIds: ['trk-steps', 'trk-hydration', 'trk-training'],
      glassStyle: 'auto',
      alwaysOnTop: false,
      locked: false,
      visible: false,
    },
  ];

  return {
    version: 1,
    trackers,
    dailyEntries,
    widgets,
    settings: {
      theme: 'system',
      userName: '',
      ringTrackerIds: ['trk-steps', 'trk-hydration', 'trk-training'],
      launchWidgetsOnStart: true,
      defaultGlassStyle: 'auto',
    },
  };
}
