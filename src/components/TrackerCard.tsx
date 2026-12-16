import { useEffect, useState } from 'react';
import {
  Check,
  Flame,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { Tracker, TrainingIntensity } from '../../shared/cadence';
import {
  getCountdownMetrics,
  getDaysSince,
  getTodayIso,
  getTrackerProgress,
  getTrainingMetrics,
} from '../utils/dates';
import { ACCENT_COLORS } from '../utils/presets';
import { ActivityRings } from './ActivityRings';
import { IconBadge } from './IconBadge';

export interface TrackerCardProps {
  tracker: Tracker;
  onAdjustValue: (id: string, delta: number) => void;
  onToggleMilestone: (trackerId: string, milestoneId: string) => void;
  onQuickLogTraining: (
    trackerId: string,
    status: 'trained' | 'rest',
    intensity?: TrainingIntensity,
  ) => void;
  onResetHabit: (trackerId: string) => void;
  onTogglePin: (tracker: Tracker) => void;
  onEdit: (tracker: Tracker) => void;
  onDelete: (trackerId: string) => void;
}

export function TrackerCard({
  tracker,
  onAdjustValue,
  onToggleMilestone,
  onQuickLogTraining,
  onResetHabit,
  onTogglePin,
  onEdit,
  onDelete,
}: TrackerCardProps) {
  const today = getTodayIso();
  const accent = ACCENT_COLORS[tracker.color] ?? ACCENT_COLORS.blue;

  // Built-in focus timer state for 'focus' trackers
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const stopAndLogFocus = () => {
    setTimerRunning(false);
    const mins = Math.max(1, Math.round(secondsElapsed / 60));
    if (secondsElapsed >= 10) {
      onAdjustValue(tracker.id, mins);
    }
    setSecondsElapsed(0);
  };

  const renderHeader = () => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <IconBadge icon={tracker.icon} color={tracker.color} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 15, letterSpacing: '-0.015em' }}>
          {tracker.title}
        </div>
        {tracker.subtitle && (
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 1 }}>
            {tracker.subtitle}
          </div>
        )}
      </div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onTogglePin(tracker)}
          aria-pressed={Boolean(tracker.pinned)}
          aria-label={tracker.pinned ? `Unpin ${tracker.title}` : `Pin ${tracker.title}`}
          style={tracker.pinned ? { color: accent.hex } : undefined}
        >
          <Pin size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(tracker)}
          aria-label={`Edit ${tracker.title}`}
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onDelete(tracker.id)}
          aria-label={`Delete ${tracker.title}`}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );

  if (tracker.kind === 'countdown') {
    const cm = getCountdownMetrics(
      tracker.targetDate ?? today,
      tracker.startDate,
      tracker.repeatAnnually,
      today,
    );

    return (
      <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {renderHeader()}

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div className="tabular" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: accent.hex }}>
              {cm.headline}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {cm.sublabel}
              {tracker.repeatAnnually ? ' • Repeats yearly' : ''}
            </div>
          </div>
          {cm.totalDays !== null && (
            <span
              className="tabular"
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: 999,
                background: accent.soft,
                color: accent.hex,
              }}
            >
              {cm.elapsedPct}% elapsed
            </span>
          )}
        </div>

        {cm.totalDays !== null && (
          <div
            style={{
              height: 7,
              borderRadius: 999,
              background: 'var(--bg-subtle)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${cm.elapsedPct}%`,
                borderRadius: 999,
                background: accent.hex,
                transition: 'width 400ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        )}

        {tracker.milestones && tracker.milestones.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 4 }}>
            {tracker.milestones.map((ms) => (
              <label key={ms.id} className="apple-check-label" style={{ minBlockSize: 32 }}>
                <input
                  type="checkbox"
                  className="apple-checkbox"
                  checked={ms.done}
                  onChange={() => onToggleMilestone(tracker.id, ms.id)}
                  style={ms.done ? { background: accent.hex, borderColor: accent.hex } : undefined}
                />
                <span
                  style={{
                    fontSize: 13,
                    color: ms.done ? 'var(--text-tertiary)' : 'var(--text-primary)',
                    textDecoration: ms.done ? 'line-through' : 'none',
                  }}
                >
                  {ms.title}
                </span>
              </label>
            ))}
          </div>
        )}
      </article>
    );
  }

  if (tracker.kind === 'training') {
    const tm = getTrainingMetrics(tracker, today);
    const pct = Math.min(100, Math.round((tm.thisWeekDone / tm.weeklyGoal) * 100));

    return (
      <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {renderHeader()}

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <ActivityRings
            size={76}
            strokeWidth={9}
            rings={[
              {
                id: tracker.id,
                label: tracker.title,
                pct,
                color: tracker.color,
                valueLabel: `${tm.thisWeekDone}/${tm.weeklyGoal}`,
              },
            ]}
          />
          <div style={{ flex: 1 }}>
            <div className="tabular" style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {tm.thisWeekDone} of {tm.weeklyGoal} this week
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: 'var(--text-secondary)',
                marginTop: 4,
              }}
            >
              <Flame size={14} color={ACCENT_COLORS.orange.hex} aria-hidden="true" />
              <span className="tabular">{tm.currentStreak} day streak</span>
              <span>•</span>
              <span className="tabular">{tm.totalTrained} total</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {tm.weekStrip.map((d) => {
            const isTrained = d.status === 'trained';
            const isRest = d.status === 'rest';
            const isScheduled = d.status === 'scheduled';
            return (
              <div
                key={d.iso}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 0',
                  borderRadius: 10,
                  background: isTrained
                    ? accent.soft
                    : isRest
                      ? 'rgba(10, 132, 255, 0.12)'
                      : 'var(--bg-subtle)',
                  border: d.isToday ? `1.5px solid ${accent.hex}` : '1px solid transparent',
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {d.label}
                </span>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: isTrained
                      ? accent.hex
                      : isRest
                        ? ACCENT_COLORS.blue.hex
                        : 'transparent',
                    border: isScheduled ? `1.5px solid ${accent.hex}` : 'none',
                  }}
                />
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={tm.todayStatus === 'trained' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{
              flex: 1,
              background: tm.todayStatus === 'trained' ? accent.hex : undefined,
            }}
            onClick={() => onQuickLogTraining(tracker.id, 'trained', 'moderate')}
          >
            <Check size={15} aria-hidden="true" />
            {tm.todayStatus === 'trained' ? 'Trained today' : 'Log workout'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onQuickLogTraining(tracker.id, 'rest')}
            style={
              tm.todayStatus === 'rest'
                ? { borderColor: ACCENT_COLORS.blue.hex, color: ACCENT_COLORS.blue.hex }
                : undefined
            }
          >
            {tm.todayStatus === 'rest' ? 'Rest logged' : 'Rest day'}
          </button>
        </div>
      </article>
    );
  }

  if (tracker.kind === 'habit' && tracker.habitMode === 'days-since') {
    const days = getDaysSince(tracker.streakStartDate ?? today, today);
    const best = Math.max(days, tracker.bestStreak ?? 0);

    return (
      <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {renderHeader()}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div>
            <span className="tabular" style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: accent.hex }}>
              {days}
            </span>
            <span style={{ fontSize: 15, fontWeight: 600, marginInlineStart: 6 }}>
              {days === 1 ? 'day' : 'days'}
            </span>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }} className="tabular">
            Best: {best} days
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onResetHabit(tracker.id)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset to today
          </button>
        </div>
      </article>
    );
  }

  // Fitness / Focus / Check-in numeric goals
  const prog = getTrackerProgress(tracker, today);
  const steps = tracker.quickSteps && tracker.quickSteps.length > 0 ? tracker.quickSteps : [1];

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {renderHeader()}

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <ActivityRings
          size={76}
          strokeWidth={9}
          rings={[
            {
              id: tracker.id,
              label: tracker.title,
              pct: prog.pct,
              color: tracker.color,
              valueLabel: prog.displayValue,
            },
          ]}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {prog.current.toLocaleString()}
            <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-secondary)', marginInlineStart: 5 }}>
              / {prog.target.toLocaleString()} {tracker.unit ?? ''}
            </span>
          </div>
          <div className="tabular" style={{ fontSize: 12.5, color: accent.hex, fontWeight: 600, marginTop: 3 }}>
            {prog.pct >= 100 ? 'Goal completed' : `${prog.pct}% of ${tracker.period === 'weekly' ? 'weekly' : 'daily'} goal`}
          </div>
        </div>
      </div>

      {tracker.kind === 'focus' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            borderRadius: 12,
            background: 'var(--bg-subtle)',
          }}
        >
          <span className="tabular" style={{ fontWeight: 600, fontSize: 14 }}>
            {String(Math.floor(secondsElapsed / 60)).padStart(2, '0')}:
            {String(secondsElapsed % 60).padStart(2, '0')}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 30, paddingInline: 10 }}
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            {secondsElapsed > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: 30, paddingInline: 10 }}
                onClick={stopAndLogFocus}
              >
                Save
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {steps.map((step) => (
          <button
            key={step}
            type="button"
            className="btn btn-secondary tabular"
            style={{ flex: 1 }}
            onClick={() => onAdjustValue(tracker.id, step)}
          >
            <Plus size={14} aria-hidden="true" />
            {step.toLocaleString()} {tracker.unit ?? ''}
          </button>
        ))}
        {prog.current > 0 && (
          <button
            type="button"
            className="btn btn-ghost tabular"
            onClick={() => onAdjustValue(tracker.id, -steps[0])}
            aria-label={`Subtract ${steps[0]} from ${tracker.title}`}
          >
            -{steps[0].toLocaleString()}
          </button>
        )}
      </div>
    </article>
  );
}
