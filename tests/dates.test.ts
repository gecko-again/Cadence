import { describe, expect, it } from 'vitest';
import type { Tracker } from '../shared/cadence';
import { createStarterState } from '../shared/starterState';
import {
  formatHumanDate,
  getCountdownMetrics,
  getDaysSince,
  getMonthGrid,
  getTrackerProgress,
  getTrainingMetrics,
  shiftIsoDate,
} from '../src/utils/dates';

describe('Cadence date & tracker math', () => {
  it('computes exact event countdown days and elapsed percentage without timezone drift', () => {
    const metrics = getCountdownMetrics('2026-12-30', '2026-12-10', false, '2026-12-20');
    expect(metrics.daysLeft).toBe(10);
    expect(metrics.totalDays).toBe(20);
    expect(metrics.elapsedPct).toBe(50);
    expect(metrics.status).toBe('upcoming');
    expect(metrics.headline).toBe('10 days left');

    const todayMetrics = getCountdownMetrics('2026-12-20', '2026-12-01', false, '2026-12-20');
    expect(todayMetrics.status).toBe('today');
    expect(todayMetrics.headline).toBe('Today is the day');

    const pastMetrics = getCountdownMetrics('2026-12-15', undefined, false, '2026-12-20');
    expect(pastMetrics.status).toBe('past');
    expect(pastMetrics.daysLeft).toBe(-5);
    expect(pastMetrics.headline).toBe('5 days ago');
  });

  it('rolls annual countdowns forward to next year once passed', () => {
    const wrapped = getCountdownMetrics('2024-03-10', undefined, true, '2026-12-16');
    expect(wrapped.resolvedTargetDate).toBe('2027-03-10');
    expect(wrapped.daysLeft).toBe(84);
  });

  it('preserves training streaks across rest days and unscheduled weekdays', () => {
    const tracker: Tracker = {
      id: 'trk-train',
      kind: 'training',
      title: 'Strength',
      icon: 'dumbbell',
      color: 'lime',
      createdAt: '2026-12-01T00:00:00Z',
      weeklyGoal: 4,
      // Scheduled Mon (1), Wed (3), Fri (5), Sat (6)
      scheduledDays: [1, 3, 5, 6],
      trainingLogs: {
        // 2026-12-16 is Wednesday
        '2026-12-16': { status: 'trained', intensity: 'moderate' }, // Wed
        '2026-12-15': { status: 'rest' }, // Tue (rest)
        '2026-12-14': { status: 'trained', intensity: 'intense' }, // Mon
        // Sun Dec 13 is unscheduled -> preserved
        '2026-12-12': { status: 'trained', intensity: 'moderate' }, // Sat
      },
    };

    const tm = getTrainingMetrics(tracker, '2026-12-16');
    expect(tm.thisWeekDone).toBe(2); // Mon + Wed of current week
    expect(tm.currentStreak).toBe(3); // Sat + Mon + Wed
  });

  it('breaks training streak when a scheduled past workout day was missed', () => {
    const tracker: Tracker = {
      id: 'trk-train-2',
      kind: 'training',
      title: 'Run',
      icon: 'flame',
      color: 'orange',
      createdAt: '2026-12-01T00:00:00Z',
      weeklyGoal: 3,
      scheduledDays: [1, 3, 5],
      trainingLogs: {
        '2026-12-16': { status: 'trained' }, // Wed
        // Mon Dec 14 missed (no log, no rest)
        '2026-12-11': { status: 'trained' }, // Fri prior week
      },
    };

    const tm = getTrainingMetrics(tracker, '2026-12-16');
    expect(tm.currentStreak).toBe(1);
  });

  it('computes daily fitness progress and days-since habits', () => {
    const steps: Tracker = {
      id: 'trk-steps',
      kind: 'fitness',
      title: 'Steps',
      icon: 'footprints',
      color: 'coral',
      createdAt: '2026-12-01T00:00:00Z',
      unit: 'steps',
      target: 10000,
      period: 'daily',
      dailyValues: { '2026-12-16': 7500 },
    };
    const prog = getTrackerProgress(steps, '2026-12-16');
    expect(prog.current).toBe(7500);
    expect(prog.pct).toBe(75);

    expect(getDaysSince('2026-12-06', '2026-12-16')).toBe(10);
  });

  it('builds valid month grids and human date labels', () => {
    const grid = getMonthGrid('2026-12-16');
    expect(grid.cells.length % 7).toBe(0);
    expect(grid.cells.filter((c) => c.inMonth)).toHaveLength(31);

    expect(formatHumanDate('2026-12-16', '2026-12-16')).toBe('Today');
    expect(formatHumanDate(shiftIsoDate('2026-12-16', -1), '2026-12-16')).toBe('Yesterday');
    expect(formatHumanDate(shiftIsoDate('2026-12-16', 1), '2026-12-16')).toBe('Tomorrow');
  });

  it('creates valid starter state with fitness, countdown, training, notes, and all 3 widget sizes', () => {
    const starter = createStarterState();
    expect(starter.version).toBe(1);
    expect(starter.trackers.some((t) => t.kind === 'fitness')).toBe(true);
    expect(starter.trackers.some((t) => t.kind === 'countdown')).toBe(true);
    expect(starter.trackers.some((t) => t.kind === 'training')).toBe(true);
    expect(Object.keys(starter.dailyEntries).length).toBeGreaterThanOrEqual(2);
    const sizes = new Set(starter.widgets.map((w) => w.size));
    expect(sizes.has('small')).toBe(true);
    expect(sizes.has('medium')).toBe(true);
    expect(sizes.has('large')).toBe(true);
  });
});
