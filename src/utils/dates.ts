import { Temporal as TemporalPolyfill } from 'temporal-polyfill';
import type { Tracker, TrainingLog } from '../../shared/cadence';

// Use native Temporal when available, otherwise use the standard-compliant polyfill.
const T: typeof TemporalPolyfill =
  typeof (globalThis as unknown as { Temporal?: typeof TemporalPolyfill }).Temporal !== 'undefined'
    ? (globalThis as unknown as { Temporal: typeof TemporalPolyfill }).Temporal
    : TemporalPolyfill;

export function getTodayIso(): string {
  return T.Now.plainDateISO().toString();
}

export function shiftIsoDate(isoDate: string, days: number): string {
  return T.PlainDate.from(isoDate).add({ days }).toString();
}

export function getWeekdayIndex(isoDate: string): number {
  // Temporal dayOfWeek: 1 (Mon) .. 7 (Sun). Convert to JS standard 0 (Sun) .. 6 (Sat).
  const dow = T.PlainDate.from(isoDate).dayOfWeek;
  return dow === 7 ? 0 : dow;
}

export interface CountdownMetrics {
  daysLeft: number;
  totalDays: number | null;
  elapsedPct: number;
  status: 'upcoming' | 'today' | 'past';
  resolvedTargetDate: string;
  headline: string;
  sublabel: string;
}

/**
 * Resolves exact location-agnostic calendar day differentials using Temporal.PlainDate
 * so countdowns never shift across daylight saving time or time zone boundaries.
 */
export function getCountdownMetrics(
  targetDateStr: string,
  startDateStr?: string,
  repeatAnnually?: boolean,
  referenceIso: string = getTodayIso(),
): CountdownMetrics {
  const today = T.PlainDate.from(referenceIso);
  let target = T.PlainDate.from(targetDateStr);

  if (repeatAnnually) {
    const md = target.toPlainMonthDay();
    target = md.toPlainDate({ year: today.year });
    if (T.PlainDate.compare(target, today) < 0) {
      target = md.toPlainDate({ year: today.year + 1 });
    }
  }

  const diff = today.until(target, { largestUnit: 'day' });
  const daysLeft = diff.days;

  let status: CountdownMetrics['status'] = 'upcoming';
  if (daysLeft === 0) status = 'today';
  else if (daysLeft < 0) status = 'past';

  let totalDays: number | null = null;
  let elapsedPct = 0;

  if (startDateStr && !repeatAnnually) {
    const start = T.PlainDate.from(startDateStr);
    const span = start.until(target, { largestUnit: 'day' }).days;
    if (span > 0) {
      totalDays = span;
      const done = start.until(today, { largestUnit: 'day' }).days;
      elapsedPct = Math.max(0, Math.min(100, Math.round((done / span) * 100)));
    }
  }

  const absDays = Math.abs(daysLeft);
  const unit = absDays === 1 ? 'day' : 'days';
  let headline = `${daysLeft} ${unit} left`;
  if (status === 'today') headline = 'Today is the day';
  else if (status === 'past') headline = `${absDays} ${unit} ago`;

  const sublabel = formatCalendarDate(target.toString());

  return {
    daysLeft,
    totalDays,
    elapsedPct,
    status,
    resolvedTargetDate: target.toString(),
    headline,
    sublabel,
  };
}

export function getDaysSince(startDateStr: string, referenceIso: string = getTodayIso()): number {
  const start = T.PlainDate.from(startDateStr);
  const today = T.PlainDate.from(referenceIso);
  return Math.max(0, start.until(today, { largestUnit: 'day' }).days);
}

export interface TrainingMetrics {
  thisWeekDone: number;
  weeklyGoal: number;
  currentStreak: number;
  totalTrained: number;
  isTodayScheduled: boolean;
  todayStatus: TrainingLog['status'] | 'none';
  weekStrip: { iso: string; label: string; status: 'trained' | 'rest' | 'scheduled' | 'idle'; isToday: boolean }[];
}

const SHORT_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * Computes weekly progress and streak for a Training Days tracker.
 * Rest days (explicitly logged or unscheduled weekdays) preserve the streak rather than resetting it.
 */
export function getTrainingMetrics(
  tracker: Tracker,
  referenceIso: string = getTodayIso(),
): TrainingMetrics {
  const logs = tracker.trainingLogs ?? {};
  const weeklyGoal = Math.max(1, tracker.weeklyGoal ?? 4);
  const scheduled = new Set(tracker.scheduledDays ?? [1, 3, 5, 6]);
  const today = T.PlainDate.from(referenceIso);

  // Monday-based current week (Monday = 1 .. Sunday = 7)
  const mondayOffset = -(today.dayOfWeek - 1);
  const weekStart = today.add({ days: mondayOffset });

  let thisWeekDone = 0;
  const weekStrip: TrainingMetrics['weekStrip'] = [];

  for (let i = 0; i < 7; i++) {
    const day = weekStart.add({ days: i });
    const iso = day.toString();
    const dow = getWeekdayIndex(iso);
    const log = logs[iso];

    let status: TrainingMetrics['weekStrip'][number]['status'] = 'idle';
    if (log?.status === 'trained') {
      status = 'trained';
      thisWeekDone += 1;
    } else if (log?.status === 'rest') {
      status = 'rest';
    } else if (scheduled.has(dow)) {
      status = 'scheduled';
    }

    weekStrip.push({
      iso,
      label: SHORT_WEEKDAYS[dow],
      status,
      isToday: iso === referenceIso,
    });
  }

  // Count consecutive training streak looking backwards up to 365 days.
  // Rest days and non-scheduled days keep the streak intact; missed scheduled past days break it.
  let currentStreak = 0;
  for (let back = 0; back < 365; back++) {
    const dayIso = today.subtract({ days: back }).toString();
    const log = logs[dayIso];
    const dow = getWeekdayIndex(dayIso);

    if (log?.status === 'trained') {
      currentStreak += 1;
    } else if (log?.status === 'rest') {
      continue;
    } else if (back === 0) {
      // Today isn't logged yet — do not break an ongoing streak mid-day.
      continue;
    } else if (!scheduled.has(dow)) {
      continue;
    } else {
      break;
    }
  }

  const totalTrained = Object.values(logs).filter((l) => l.status === 'trained').length;
  const todayDow = getWeekdayIndex(referenceIso);
  const todayLog = logs[referenceIso];

  return {
    thisWeekDone,
    weeklyGoal,
    currentStreak,
    totalTrained,
    isTodayScheduled: scheduled.has(todayDow),
    todayStatus: todayLog?.status ?? 'none',
    weekStrip,
  };
}

export function getTrackerProgress(
  tracker: Tracker,
  referenceIso: string = getTodayIso(),
): { current: number; target: number; pct: number; displayValue: string } {
  if (tracker.kind === 'training') {
    const tm = getTrainingMetrics(tracker, referenceIso);
    const pct = Math.min(100, Math.round((tm.thisWeekDone / tm.weeklyGoal) * 100));
    return {
      current: tm.thisWeekDone,
      target: tm.weeklyGoal,
      pct,
      displayValue: `${tm.thisWeekDone}/${tm.weeklyGoal} wk`,
    };
  }

  if (tracker.kind === 'countdown') {
    const cm = getCountdownMetrics(
      tracker.targetDate ?? referenceIso,
      tracker.startDate,
      tracker.repeatAnnually,
      referenceIso,
    );
    return {
      current: cm.elapsedPct,
      target: 100,
      pct: cm.elapsedPct,
      displayValue: cm.daysLeft === 0 ? 'Today' : `${Math.abs(cm.daysLeft)}d`,
    };
  }

  if (tracker.kind === 'habit' && tracker.habitMode === 'days-since') {
    const days = getDaysSince(tracker.streakStartDate ?? referenceIso, referenceIso);
    const goal = Math.max(1, tracker.bestStreak ?? 30);
    return {
      current: days,
      target: goal,
      pct: Math.min(100, Math.round((days / goal) * 100)),
      displayValue: `${days}d`,
    };
  }

  const target = Math.max(1, tracker.target ?? 1);
  let current = 0;

  if (tracker.period === 'weekly') {
    const today = T.PlainDate.from(referenceIso);
    const weekStart = today.subtract({ days: today.dayOfWeek - 1 });
    for (let i = 0; i < 7; i++) {
      const iso = weekStart.add({ days: i }).toString();
      current += tracker.dailyValues?.[iso] ?? 0;
    }
  } else {
    current = tracker.dailyValues?.[referenceIso] ?? 0;
  }

  const pct = Math.min(100, Math.round((current / target) * 100));
  const unit = tracker.unit ? ` ${tracker.unit}` : '';
  return {
    current,
    target,
    pct,
    displayValue: `${current.toLocaleString()}${unit}`,
  };
}

export function getLastNDays(count: number, endIso: string = getTodayIso()): string[] {
  const end = T.PlainDate.from(endIso);
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(end.subtract({ days: i }).toString());
  }
  return days;
}

export function getMonthGrid(referenceIso: string = getTodayIso()): {
  monthLabel: string;
  cells: { iso: string; day: number; inMonth: boolean }[];
} {
  const ref = T.PlainDate.from(referenceIso);
  const firstOfMonth = ref.with({ day: 1 });
  const daysInMonth = ref.daysInMonth;
  const leadingEmpty = firstOfMonth.dayOfWeek - 1; // Monday-first grid (0..6)

  const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(ref.year, ref.month - 1, ref.day));

  const cells: { iso: string; day: number; inMonth: boolean }[] = [];
  for (let i = leadingEmpty; i > 0; i--) {
    const d = firstOfMonth.subtract({ days: i });
    cells.push({ iso: d.toString(), day: d.day, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cur = firstOfMonth.with({ day: d });
    cells.push({ iso: cur.toString(), day: d, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = T.PlainDate.from(cells[cells.length - 1].iso).add({ days: 1 });
    cells.push({ iso: last.toString(), day: last.day, inMonth: false });
  }

  return { monthLabel, cells };
}

export function formatCalendarDate(isoDate: string): string {
  const d = T.PlainDate.from(isoDate);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(d.year, d.month - 1, d.day));
}

export function formatHumanDate(isoDate: string, referenceIso: string = getTodayIso()): string {
  if (isoDate === referenceIso) return 'Today';
  if (isoDate === shiftIsoDate(referenceIso, -1)) return 'Yesterday';
  if (isoDate === shiftIsoDate(referenceIso, 1)) return 'Tomorrow';
  const d = T.PlainDate.from(isoDate);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(d.year, d.month - 1, d.day));
}

export function formatFullHeaderDate(isoDate: string = getTodayIso()): string {
  const d = T.PlainDate.from(isoDate);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(d.year, d.month - 1, d.day));
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
