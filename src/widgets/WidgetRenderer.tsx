import { useState } from 'react';
import { Check, Flame, NotebookPen, Plus } from 'lucide-react';
import type { CadenceState, Tracker, WidgetConfig } from '../../shared/cadence';
import {
  getCountdownMetrics,
  getMonthGrid,
  getTodayIso,
  getTrackerProgress,
  getTrainingMetrics,
} from '../utils/dates';
import { ACCENT_COLORS } from '../utils/presets';
import { ActivityRings, type RingDatum } from '../components/ActivityRings';
import { IconBadge } from '../components/IconBadge';

export interface WidgetActionHandlers {
  onAdjustValue: (trackerId: string, delta: number) => void;
  onQuickLogTraining: (trackerId: string, status: 'trained' | 'rest') => void;
  onSetTrainingDay: (trackerId: string, iso: string) => void;
  onToggleMilestone: (trackerId: string, milestoneId: string) => void;
  onToggleDailyTask: (dateIso: string, taskId: string) => void;
  onAddDailyTask: (dateIso: string, text: string) => void;
  onUpdateDailyNote: (dateIso: string, note: string) => void;
  onOpenAppSection: (section: string) => void;
}

function resolveTracker(
  state: CadenceState,
  widget: WidgetConfig,
  preferredKind?: Tracker['kind'],
): Tracker | undefined {
  if (widget.trackerId) {
    const exact = state.trackers.find((t) => t.id === widget.trackerId);
    if (exact) return exact;
  }
  if (preferredKind) {
    return state.trackers.find((t) => t.kind === preferredKind);
  }
  return state.trackers[0];
}

function resolveRingData(state: CadenceState, widget: WidgetConfig, today: string): {
  trackers: Tracker[];
  rings: RingDatum[];
} {
  const ids =
    widget.secondaryTrackerIds && widget.secondaryTrackerIds.length > 0
      ? widget.secondaryTrackerIds
      : state.settings.ringTrackerIds;

  const trackers = ids
    .map((id) => state.trackers.find((t) => t.id === id))
    .filter((t): t is Tracker => Boolean(t))
    .slice(0, 3);

  const rings: RingDatum[] = trackers.map((t) => {
    const p = getTrackerProgress(t, today);
    return {
      id: t.id,
      label: t.title,
      pct: p.pct,
      color: t.color,
      valueLabel: p.displayValue,
    };
  });

  return { trackers, rings };
}

export function WidgetRenderer({
  widget,
  state,
  actions,
}: {
  widget: WidgetConfig;
  state: CadenceState;
  actions: WidgetActionHandlers;
}) {
  const today = getTodayIso();
  const [quickTask, setQuickTask] = useState('');

  const todayEntry = state.dailyEntries[today] ?? {
    date: today,
    tasks: [],
    note: '',
    updatedAt: '',
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    actions.onAddDailyTask(today, quickTask);
    setQuickTask('');
  };

  // ---------------- SMALL (1x1) ----------------
  if (widget.size === 'small') {
    if (widget.kind === 'countdown') {
      const trk = resolveTracker(state, widget, 'countdown');
      if (!trk) {
        return <EmptyWidget label="No countdown selected" />;
      }
      const cm = getCountdownMetrics(trk.targetDate ?? today, trk.startDate, trk.repeatAnnually, today);
      const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.orange;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <IconBadge icon={trk.icon} color={trk.color} size={30} />
            {cm.totalDays !== null && (
              <ActivityRings
                size={32}
                strokeWidth={4}
                rings={[{ id: trk.id, label: trk.title, pct: cm.elapsedPct, color: trk.color, valueLabel: `${cm.elapsedPct}%` }]}
              />
            )}
          </div>
          <div>
            <div className="tabular" style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, color: accent.hex }}>
              {cm.daysLeft === 0 ? 'Today' : Math.abs(cm.daysLeft)}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--w-muted)', marginTop: 2 }}>
              {cm.daysLeft === 0 ? 'Event day' : cm.daysLeft > 0 ? 'days left' : 'days ago'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {trk.title}
            </div>
            <div style={{ fontSize: 11, color: 'var(--w-muted)' }}>{cm.sublabel}</div>
          </div>
        </div>
      );
    }

    if (widget.kind === 'fitness') {
      const trk = resolveTracker(state, widget, 'fitness');
      if (!trk) return <EmptyWidget label="No fitness goal selected" />;
      const prog = getTrackerProgress(trk, today);
      const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.coral;
      const step = trk.quickSteps?.[0] ?? 1;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <ActivityRings
              size={58}
              strokeWidth={7}
              rings={[{ id: trk.id, label: trk.title, pct: prog.pct, color: trk.color, valueLabel: prog.displayValue }]}
            />
            <button
              type="button"
              className="widget-no-drag tabular"
              onClick={() => actions.onAdjustValue(trk.id, step)}
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: accent.soft,
                color: accent.hex,
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              +{step}
            </button>
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{trk.title}</div>
            <div className="tabular" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
              {prog.current.toLocaleString()}
              <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--w-muted)', marginInlineStart: 4 }}>
                / {prog.target.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (widget.kind === 'training') {
      const trk = resolveTracker(state, widget, 'training');
      if (!trk) return <EmptyWidget label="No training tracker" />;
      const tm = getTrainingMetrics(trk, today);
      const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.lime;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: ACCENT_COLORS.orange.hex }}>
              <Flame size={15} />
              <span className="tabular">{tm.currentStreak}d</span>
            </span>
            <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: 'var(--w-muted)' }}>
              {tm.thisWeekDone}/{tm.weeklyGoal} wk
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {tm.weekStrip.map((d) => (
              <div
                key={d.iso}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <span style={{ fontSize: 9.5, color: 'var(--w-muted)', fontWeight: 600 }}>{d.label}</span>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 999,
                    background:
                      d.status === 'trained'
                        ? accent.hex
                        : d.status === 'rest'
                          ? ACCENT_COLORS.blue.hex
                          : 'var(--w-subtle)',
                    border: d.isToday ? `1.5px solid ${accent.hex}` : 'none',
                  }}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            className="widget-no-drag"
            onClick={() => actions.onQuickLogTraining(trk.id, 'trained')}
            style={{
              height: 32,
              borderRadius: 12,
              background: tm.todayStatus === 'trained' ? accent.hex : 'var(--w-subtle)',
              color: tm.todayStatus === 'trained' ? '#0b0b0e' : 'inherit',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <Check size={14} />
            {tm.todayStatus === 'trained' ? 'Trained' : 'Log Workout'}
          </button>
        </div>
      );
    }

    // Small: daily-tasks
    const done = todayEntry.tasks.filter((t) => t.done).length;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            className="widget-no-drag"
            onClick={() => actions.onOpenAppSection('notes')}
            style={{ fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <NotebookPen size={14} color={ACCENT_COLORS.amber.hex} />
            Today
          </button>
          <span className="tabular" style={{ fontSize: 11.5, color: 'var(--w-muted)', fontWeight: 600 }}>
            {done}/{todayEntry.tasks.length}
          </span>
        </div>

        <div className="widget-no-drag" style={{ display: 'flex', flexDirection: 'column', gap: 2, overflow: 'hidden' }}>
          {todayEntry.tasks.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--w-muted)' }}>
              {todayEntry.note || 'No tasks yet today.'}
            </span>
          ) : (
            todayEntry.tasks.slice(0, 3).map((t) => (
              <label key={t.id} className="apple-check-label" style={{ minBlockSize: 28, gap: 8 }}>
                <input
                  type="checkbox"
                  className="apple-checkbox"
                  style={{ '--cb-size': '16px', '--cb-icon': '10px' } as React.CSSProperties}
                  checked={t.done}
                  onChange={() => actions.onToggleDailyTask(today, t.id)}
                />
                <span
                  style={{
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    opacity: t.done ? 0.55 : 1,
                    textDecoration: t.done ? 'line-through' : 'none',
                  }}
                >
                  {t.text}
                </span>
              </label>
            ))
          )}
        </div>
      </div>
    );
  }

  // ---------------- MEDIUM (2x1) ----------------
  if (widget.size === 'medium') {
    if (widget.kind === 'fitness') {
      const { trackers, rings } = resolveRingData(state, widget, today);
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, height: '100%' }}>
          <ActivityRings rings={rings} size={116} strokeWidth={11} gap={4} />
          <div className="widget-no-drag" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {trackers.map((t, idx) => {
              const r = rings[idx];
              const accent = ACCENT_COLORS[t.color] ?? ACCENT_COLORS.blue;
              const step = t.quickSteps?.[0];
              return (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.title}
                    </div>
                    <div className="tabular" style={{ fontSize: 11.5, color: accent.hex, fontWeight: 600 }}>
                      {r.valueLabel} • {r.pct}%
                    </div>
                  </div>
                  {t.kind === 'training' ? (
                    <button
                      type="button"
                      onClick={() => actions.onQuickLogTraining(t.id, 'trained')}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: 'var(--w-subtle)',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      Log
                    </button>
                  ) : step ? (
                    <button
                      type="button"
                      className="tabular"
                      onClick={() => actions.onAdjustValue(t.id, step)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: 'var(--w-subtle)',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      +{step}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (widget.kind === 'countdown') {
      const trk = resolveTracker(state, widget, 'countdown');
      if (!trk) return <EmptyWidget label="No countdown selected" />;
      const cm = getCountdownMetrics(trk.targetDate ?? today, trk.startDate, trk.repeatAnnually, today);
      const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.orange;
      const milestones = trk.milestones ?? [];

      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 16, height: '100%', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <IconBadge icon={trk.icon} color={trk.color} size={30} />
            <div className="tabular" style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: accent.hex, lineHeight: 1 }}>
              {cm.daysLeft === 0 ? 'Today' : `${Math.abs(cm.daysLeft)}d`}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{trk.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--w-muted)' }}>{cm.sublabel}</div>
          </div>

          <div className="widget-no-drag" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--w-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Checkpoints
            </div>
            {milestones.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--w-muted)' }}>
                {cm.totalDays !== null ? `${cm.elapsedPct}% of prep window elapsed.` : 'Counting down smoothly.'}
              </div>
            ) : (
              milestones.slice(0, 3).map((ms) => (
                <label key={ms.id} className="apple-check-label" style={{ minBlockSize: 28, gap: 7 }}>
                  <input
                    type="checkbox"
                    className="apple-checkbox"
                    style={{ '--cb-size': '15px', '--cb-icon': '9px' } as React.CSSProperties}
                    checked={ms.done}
                    onChange={() => actions.onToggleMilestone(trk.id, ms.id)}
                  />
                  <span
                    style={{
                      fontSize: 12,
                      opacity: ms.done ? 0.55 : 1,
                      textDecoration: ms.done ? 'line-through' : 'none',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {ms.title}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>
      );
    }

    if (widget.kind === 'training') {
      const trk = resolveTracker(state, widget, 'training');
      if (!trk) return <EmptyWidget label="No training tracker" />;
      const tm = getTrainingMetrics(trk, today);
      const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.lime;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{trk.title}</div>
              <div className="tabular" style={{ fontSize: 12, color: 'var(--w-muted)' }}>
                {tm.thisWeekDone}/{tm.weeklyGoal} this week • {tm.currentStreak} day streak
              </div>
            </div>
            <div className="widget-no-drag" style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => actions.onQuickLogTraining(trk.id, 'trained')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: tm.todayStatus === 'trained' ? accent.hex : 'var(--w-subtle)',
                  color: tm.todayStatus === 'trained' ? '#0b0b0e' : 'inherit',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {tm.todayStatus === 'trained' ? 'Trained' : 'Log Today'}
              </button>
              <button
                type="button"
                onClick={() => actions.onQuickLogTraining(trk.id, 'rest')}
                style={{
                  padding: '6px 10px',
                  borderRadius: 999,
                  background: 'var(--w-subtle)',
                  color: tm.todayStatus === 'rest' ? ACCENT_COLORS.blue.hex : 'var(--w-muted)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Rest
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
            {tm.weekStrip.map((d) => (
              <div
                key={d.iso}
                style={{
                  padding: '8px 0',
                  borderRadius: 12,
                  background:
                    d.status === 'trained'
                      ? accent.soft
                      : d.status === 'rest'
                        ? 'rgba(10, 132, 255, 0.16)'
                        : 'var(--w-subtle)',
                  border: d.isToday ? `1.5px solid ${accent.hex}` : '1px solid transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--w-muted)' }}>{d.label}</span>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 999,
                    background:
                      d.status === 'trained'
                        ? accent.hex
                        : d.status === 'rest'
                          ? ACCENT_COLORS.blue.hex
                          : 'transparent',
                    border: d.status === 'scheduled' ? `1.5px solid ${accent.hex}` : 'none',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Medium: daily-tasks (Checklist + Note preview)
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 14, height: '100%' }}>
        <div className="widget-no-drag" style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>Today’s Checklist</span>
            <span className="tabular" style={{ fontSize: 11.5, color: 'var(--w-muted)' }}>
              {todayEntry.tasks.filter((t) => t.done).length}/{todayEntry.tasks.length}
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
            {todayEntry.tasks.slice(0, 4).map((t) => (
              <label key={t.id} className="apple-check-label" style={{ minBlockSize: 26, gap: 7 }}>
                <input
                  type="checkbox"
                  className="apple-checkbox"
                  style={{ '--cb-size': '15px', '--cb-icon': '9px' } as React.CSSProperties}
                  checked={t.done}
                  onChange={() => actions.onToggleDailyTask(today, t.id)}
                />
                <span
                  style={{
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    opacity: t.done ? 0.55 : 1,
                    textDecoration: t.done ? 'line-through' : 'none',
                  }}
                >
                  {t.text}
                </span>
              </label>
            ))}
          </div>

          <form onSubmit={handleTaskSubmit} style={{ display: 'flex', gap: 5 }}>
            <input
              type="text"
              placeholder="Quick add..."
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '5px 9px',
                borderRadius: 9,
                border: '1px solid var(--w-hairline)',
                background: 'var(--w-subtle)',
                fontSize: 12,
              }}
            />
            <button
              type="submit"
              aria-label="Add quick task"
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: ACCENT_COLORS.blue.hex,
                color: '#ffffff',
                display: 'inline-grid',
                placeItems: 'center',
              }}
            >
              <Plus size={13} />
            </button>
          </form>
        </div>

        <div
          className="widget-no-drag"
          style={{
            borderRadius: 14,
            padding: 10,
            background: 'rgba(255, 214, 10, 0.1)',
            border: '1px solid rgba(255, 214, 10, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: ACCENT_COLORS.amber.hex }}>
            Daily Note
          </span>
          <textarea
            aria-label="Today's quick note"
            value={todayEntry.note}
            onChange={(e) => actions.onUpdateDailyNote(today, e.target.value)}
            placeholder="Jot down a note..."
            style={{
              flex: 1,
              width: '100%',
              resize: 'none',
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: 12,
              lineHeight: 1.4,
            }}
          />
        </div>
      </div>
    );
  }

  // ---------------- LARGE (2x2) ----------------
  if (widget.kind === 'training') {
    const trk = resolveTracker(state, widget, 'training');
    if (!trk) return <EmptyWidget label="No training tracker" />;
    const tm = getTrainingMetrics(trk, today);
    const { monthLabel, cells } = getMonthGrid(today);
    const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.lime;
    const logs = trk.trainingLogs ?? {};

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{monthLabel}</div>
            <div className="tabular" style={{ fontSize: 12, color: 'var(--w-muted)' }}>
              {trk.title} • {tm.currentStreak} day streak
            </div>
          </div>
          <button
            type="button"
            className="widget-no-drag"
            onClick={() => actions.onQuickLogTraining(trk.id, 'trained')}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              background: tm.todayStatus === 'trained' ? accent.hex : 'var(--w-subtle)',
              color: tm.todayStatus === 'trained' ? '#0b0b0e' : 'inherit',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {tm.todayStatus === 'trained' ? 'Trained' : 'Log Today'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, textAlign: 'center', fontSize: 10.5, color: 'var(--w-muted)', fontWeight: 600 }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, idx) => (
            <span key={idx}>{d}</span>
          ))}
        </div>

        <div className="widget-no-drag" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, flex: 1 }}>
          {cells.map((c) => {
            const log = logs[c.iso];
            const isToday = c.iso === today;
            const isTrained = log?.status === 'trained';
            const isRest = log?.status === 'rest';
            return (
              <button
                key={c.iso}
                type="button"
                onClick={() => actions.onSetTrainingDay(trk.id, c.iso)}
                style={{
                  borderRadius: 9,
                  fontSize: 11.5,
                  fontWeight: isToday ? 700 : 500,
                  opacity: c.inMonth ? 1 : 0.35,
                  background: isTrained
                    ? accent.hex
                    : isRest
                      ? 'rgba(10, 132, 255, 0.28)'
                      : 'var(--w-subtle)',
                  color: isTrained ? '#0b0b0e' : 'inherit',
                  border: isToday ? `1.5px solid ${accent.hex}` : '1px solid transparent',
                }}
              >
                {c.day}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (widget.kind === 'fitness') {
    const { rings } = resolveRingData(state, widget, today);
    const fitnessList = state.trackers.filter((t) => t.kind === 'fitness' || t.kind === 'focus').slice(0, 4);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <ActivityRings rings={rings} size={86} strokeWidth={9} gap={4} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{widget.title || 'Fitness Stack'}</div>
            <div style={{ fontSize: 12, color: 'var(--w-muted)', marginTop: 2 }}>
              Tap + to log directly from desktop
            </div>
          </div>
        </div>

        <div className="widget-no-drag" style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}>
          {fitnessList.map((t) => {
            const p = getTrackerProgress(t, today);
            const accent = ACCENT_COLORS[t.color] ?? ACCENT_COLORS.blue;
            const step = t.quickSteps?.[0] ?? 1;
            return (
              <div
                key={t.id}
                style={{
                  padding: '9px 11px',
                  borderRadius: 14,
                  background: 'var(--w-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{t.title}</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span className="tabular" style={{ fontSize: 12, color: accent.hex, fontWeight: 700 }}>
                      {p.current.toLocaleString()} / {p.target.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      className="tabular"
                      onClick={() => actions.onAdjustValue(t.id, step)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: accent.soft,
                        color: accent.hex,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      +{step}
                    </button>
                  </div>
                </div>
                <div style={{ height: 5, borderRadius: 999, background: 'rgba(128,128,140,0.2)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${p.pct}%`, borderRadius: 999, background: accent.hex }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (widget.kind === 'countdown') {
    const events = state.trackers.filter((t) => t.kind === 'countdown').slice(0, 4);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Upcoming Countdowns</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}>
          {events.map((ev) => {
            const cm = getCountdownMetrics(ev.targetDate ?? today, ev.startDate, ev.repeatAnnually, today);
            const accent = ACCENT_COLORS[ev.color] ?? ACCENT_COLORS.orange;
            return (
              <div
                key={ev.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: 'var(--w-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <IconBadge icon={ev.icon} color={ev.color} size={32} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{ev.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--w-muted)' }}>{cm.sublabel}</div>
                  </div>
                </div>
                <div className="tabular" style={{ fontSize: 18, fontWeight: 700, color: accent.hex }}>
                  {cm.daysLeft === 0 ? 'Today' : `${Math.abs(cm.daysLeft)}d`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Large: daily-tasks ("Today Hub" combining Rings + Event Countdown + Checklist + Editable Daily Note)
  const { rings } = resolveRingData(state, widget, today);
  const nextEvent = resolveTracker(state, widget, 'countdown');
  const cm = nextEvent
    ? getCountdownMetrics(nextEvent.targetDate ?? today, nextEvent.startDate, nextEvent.repeatAnnually, today)
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
      {/* Top: Rings + Next Countdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <ActivityRings rings={rings} size={62} strokeWidth={6} gap={3} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Today Hub</div>
          <div className="tabular" style={{ fontSize: 11.5, color: 'var(--w-muted)' }}>
            {todayEntry.tasks.filter((t) => t.done).length}/{todayEntry.tasks.length} tasks done
          </div>
        </div>
        {nextEvent && cm && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 12,
              background: 'var(--w-subtle)',
              textAlign: 'right',
            }}
          >
            <div className="tabular" style={{ fontSize: 14, fontWeight: 700, color: ACCENT_COLORS[nextEvent.color].hex }}>
              {cm.daysLeft === 0 ? 'Today' : `${Math.abs(cm.daysLeft)}d left`}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--w-muted)', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {nextEvent.title}
            </div>
          </div>
        )}
      </div>

      {/* Middle: Interactive Daily Checklist */}
      <div
        className="widget-no-drag"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          padding: '10px 12px',
          borderRadius: 16,
          background: 'var(--w-subtle)',
          overflow: 'hidden',
        }}
      >
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
          {todayEntry.tasks.slice(0, 5).map((t) => (
            <label key={t.id} className="apple-check-label" style={{ minBlockSize: 27, gap: 8 }}>
              <input
                type="checkbox"
                className="apple-checkbox"
                style={{ '--cb-size': '15px', '--cb-icon': '9px' } as React.CSSProperties}
                checked={t.done}
                onChange={() => actions.onToggleDailyTask(today, t.id)}
              />
              <span
                style={{
                  fontSize: 12.5,
                  opacity: t.done ? 0.55 : 1,
                  textDecoration: t.done ? 'line-through' : 'none',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {t.text}
              </span>
            </label>
          ))}
        </div>

        <form onSubmit={handleTaskSubmit} style={{ display: 'flex', gap: 6, marginTop: 4 }}>
          <input
            type="text"
            placeholder="Add something to get done..."
            value={quickTask}
            onChange={(e) => setQuickTask(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '6px 10px',
              borderRadius: 10,
              border: '1px solid var(--w-hairline)',
              background: 'rgba(0,0,0,0.12)',
              fontSize: 12,
            }}
          />
          <button
            type="submit"
            aria-label="Add task"
            style={{
              width: 28,
              height: 28,
              borderRadius: 9,
              background: ACCENT_COLORS.blue.hex,
              color: '#ffffff',
              display: 'inline-grid',
              placeItems: 'center',
            }}
          >
            <Plus size={14} />
          </button>
        </form>
      </div>

      {/* Bottom: Live Editable Daily Note */}
      <div
        className="widget-no-drag"
        style={{
          height: 86,
          padding: '8px 11px',
          borderRadius: 14,
          background: 'rgba(255, 214, 10, 0.1)',
          border: '1px solid rgba(255, 214, 10, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}
      >
        <span style={{ fontSize: 10.5, fontWeight: 700, color: ACCENT_COLORS.amber.hex }}>
          Daily Note
        </span>
        <textarea
          aria-label="Daily note"
          value={todayEntry.note}
          onChange={(e) => actions.onUpdateDailyNote(today, e.target.value)}
          placeholder="Keep a note for today..."
          style={{
            flex: 1,
            width: '100%',
            resize: 'none',
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: 12,
            lineHeight: 1.4,
          }}
        />
      </div>
    </div>
  );
}

function EmptyWidget({ label }: { label: string }) {
  return (
    <div
      style={{
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        fontSize: 12.5,
        color: 'var(--w-muted)',
        textAlign: 'center',
      }}
    >
      {label}
    </div>
  );
}
