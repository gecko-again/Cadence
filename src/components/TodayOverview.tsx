import { useState } from 'react';
import { ArrowUpRight, Check, Flame, Plus } from 'lucide-react';
import type { CadenceState, TrainingIntensity, TrainingLog } from '../../shared/cadence';
import {
  getCountdownMetrics,
  getTodayIso,
  getTrackerProgress,
  getTrainingMetrics,
} from '../utils/dates';
import { ACCENT_COLORS } from '../utils/presets';
import { ActivityRings, type RingDatum } from './ActivityRings';
import { IconBadge } from './IconBadge';
import { TrainingHeatmap } from './TrainingHeatmap';

export interface TodayOverviewProps {
  state: CadenceState;
  onAdjustValue: (trackerId: string, delta: number) => void;
  onQuickLogTraining: (
    trackerId: string,
    status: 'trained' | 'rest',
    intensity?: TrainingIntensity,
  ) => void;
  onSetTrainingLog: (trackerId: string, dateIso: string, log: TrainingLog | null) => void;
  onToggleDailyTask: (dateIso: string, taskId: string) => void;
  onAddDailyTask: (dateIso: string, text: string) => void;
  onNavigate: (section: string) => void;
}

export function TodayOverview({
  state,
  onAdjustValue,
  onQuickLogTraining,
  onSetTrainingLog,
  onToggleDailyTask,
  onAddDailyTask,
  onNavigate,
}: TodayOverviewProps) {
  const today = getTodayIso();
  const [quickTask, setQuickTask] = useState('');

  const ringTrackers = state.settings.ringTrackerIds
    .map((id) => state.trackers.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const ringData: RingDatum[] = ringTrackers.map((t) => {
    const p = getTrackerProgress(t, today);
    return {
      id: t.id,
      label: t.title,
      pct: p.pct,
      color: t.color,
      valueLabel: p.displayValue,
    };
  });

  const allRingsClosed = ringData.length > 0 && ringData.every((r) => r.pct >= 100);

  const countdowns = state.trackers
    .filter((t) => t.kind === 'countdown')
    .sort((a, b) => {
      const da = getCountdownMetrics(a.targetDate ?? today, a.startDate, a.repeatAnnually, today).daysLeft;
      const db = getCountdownMetrics(b.targetDate ?? today, b.startDate, b.repeatAnnually, today).daysLeft;
      return da - db;
    });

  const primaryTraining = state.trackers.find((t) => t.kind === 'training');
  const trainingMetrics = primaryTraining ? getTrainingMetrics(primaryTraining, today) : null;

  const todayEntry = state.dailyEntries[today] ?? {
    date: today,
    tasks: [],
    note: '',
    updatedAt: '',
  };

  const handleQuickTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    onAddDailyTask(today, quickTask);
    setQuickTask('');
  };

  return (
    <div className="summary-grid">
      {/* Activity Rings Hero */}
      <section className="card" style={{ gridColumn: 'span 7', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Activity Rings
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {allRingsClosed ? 'All rings closed for today.' : 'Close your daily goals one step at a time.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('trackers')}
          >
            All Trackers
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
          <ActivityRings rings={ringData} size={144} strokeWidth={13} gap={5} />

          <div style={{ flex: 1, minWidth: 210, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ringTrackers.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Pick up to 3 trackers in Settings to display as rings.
              </p>
            ) : (
              ringTrackers.map((t, i) => {
                const datum = ringData[i];
                const accent = ACCENT_COLORS[t.color] ?? ACCENT_COLORS.blue;
                const firstStep = t.quickSteps?.[0];
                return (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: accent.hex,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t.title}</div>
                        <div className="tabular" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {datum.valueLabel} • {datum.pct}%
                        </div>
                      </div>
                    </div>

                    {t.kind === 'training' ? (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ minHeight: 30, paddingInline: 10, fontSize: 12 }}
                        onClick={() => onQuickLogTraining(t.id, 'trained', 'moderate')}
                      >
                        <Check size={13} />
                        Log
                      </button>
                    ) : firstStep ? (
                      <button
                        type="button"
                        className="btn btn-secondary tabular"
                        style={{ minHeight: 30, paddingInline: 10, fontSize: 12 }}
                        onClick={() => onAdjustValue(t.id, firstStep)}
                      >
                        +{firstStep}
                      </button>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Upcoming Event Countdowns */}
      <section className="card" style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
            Upcoming Events
          </h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('countdowns')}
          >
            Manage
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>

        {countdowns.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Add an event date to see days remaining at a glance.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {countdowns.slice(0, 3).map((ev) => {
              const cm = getCountdownMetrics(ev.targetDate ?? today, ev.startDate, ev.repeatAnnually, today);
              const accent = ACCENT_COLORS[ev.color] ?? ACCENT_COLORS.orange;
              return (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 14,
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <IconBadge icon={ev.icon} color={ev.color} size={34} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{ev.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {cm.sublabel}
                    </div>
                  </div>
                  <div className="tabular" style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: accent.hex }}>
                      {cm.daysLeft === 0 ? 'Today' : `${Math.abs(cm.daysLeft)}d`}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                      {cm.daysLeft > 0 ? 'left' : cm.daysLeft === 0 ? 'now' : 'ago'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Today's Tasks & Note Card */}
      <section className="card" style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Today’s Checklist & Note
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Synced directly with your desktop widgets
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('notes')}
          >
            Open Notes
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleQuickTaskSubmit} style={{ display: 'flex', gap: 8 }}>
          <label htmlFor="overview-quick-task" className="visually-hidden">
            Quick add task for today
          </label>
          <input
            id="overview-quick-task"
            type="text"
            className="input"
            placeholder="Quick add to today..."
            value={quickTask}
            onChange={(e) => setQuickTask(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!quickTask.trim()}>
            <Plus size={15} aria-hidden="true" />
            Add
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {todayEntry.tasks.slice(0, 5).map((task) => (
            <label key={task.id} className="apple-check-label" style={{ minBlockSize: 36 }}>
              <input
                type="checkbox"
                className="apple-checkbox"
                checked={task.done}
                onChange={() => onToggleDailyTask(today, task.id)}
              />
              <span
                style={{
                  fontSize: 13.5,
                  color: task.done ? 'var(--text-tertiary)' : 'var(--text-primary)',
                  textDecoration: task.done ? 'line-through' : 'none',
                }}
              >
                {task.text}
              </span>
            </label>
          ))}
        </div>

        {todayEntry.note.trim() && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(255, 214, 10, 0.08)',
              border: '1px solid rgba(255, 214, 10, 0.22)',
              fontSize: 13,
              color: 'var(--text-primary)',
            }}
          >
            {todayEntry.note}
          </div>
        )}
      </section>

      {/* Training Consistency Heatmap */}
      <section className="card" style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Training Consistency
            </h2>
            {trainingMetrics && (
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Flame size={13} color={ACCENT_COLORS.orange.hex} aria-hidden="true" />
                <span className="tabular">
                  {trainingMetrics.currentStreak} day streak • {trainingMetrics.thisWeekDone}/{trainingMetrics.weeklyGoal} this week
                </span>
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onNavigate('training')}
          >
            Details
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>

        {primaryTraining ? (
          <>
            <TrainingHeatmap
              tracker={primaryTraining}
              weeks={12}
              onSetLog={(iso, log) => onSetTrainingLog(primaryTraining.id, iso, log)}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: ACCENT_COLORS[primaryTraining.color].hex }}
                onClick={() => onQuickLogTraining(primaryTraining.id, 'trained', 'moderate')}
              >
                <Check size={15} aria-hidden="true" />
                {trainingMetrics?.todayStatus === 'trained' ? 'Trained today' : 'Mark today trained'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onQuickLogTraining(primaryTraining.id, 'rest')}
              >
                {trainingMetrics?.todayStatus === 'rest' ? 'Rest day saved' : 'Take rest day'}
              </button>
            </div>
          </>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Create a Training Days tracker to see your weekly streaks and heatmap.
          </p>
        )}
      </section>
    </div>
  );
}
