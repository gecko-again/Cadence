import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { AccentColor, CountdownMilestone, Tracker, TrackerKind } from '../../shared/cadence';
import { getTodayIso, shiftIsoDate } from '../utils/dates';
import { ACCENT_COLORS, TRACKER_TEMPLATES } from '../utils/presets';
import { TRACKER_ICON_OPTIONS, TrackerIcon } from './IconBadge';

const WEEKDAY_NAMES = [
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
  { idx: 0, label: 'Sun' },
];

export interface TrackerModalProps {
  open: boolean;
  editingTracker: Tracker | null;
  onClose: () => void;
  onSave: (data: Omit<Tracker, 'id' | 'createdAt'>, existingId?: string) => void;
}

export function TrackerModal({ open, editingTracker, onClose, onSave }: TrackerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const today = getTodayIso();

  const [kind, setKind] = useState<TrackerKind>('fitness');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('footprints');
  const [color, setColor] = useState<AccentColor>('coral');

  // Fitness / Focus
  const [unit, setUnit] = useState('steps');
  const [target, setTarget] = useState(10000);
  const [stepText, setStepText] = useState('1000, 2500');
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');

  // Countdown
  const [targetDate, setTargetDate] = useState(shiftIsoDate(today, 30));
  const [startDate, setStartDate] = useState(today);
  const [repeatAnnually, setRepeatAnnually] = useState(false);
  const [milestones, setMilestones] = useState<CountdownMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');

  // Training
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [scheduledDays, setScheduledDays] = useState<number[]>([1, 3, 5, 6]);

  // Habit
  const [streakStartDate, setStreakStartDate] = useState(today);
  const [bestStreak, setBestStreak] = useState(30);

  useEffect(() => {
    if (editingTracker) {
      setKind(editingTracker.kind);
      setTitle(editingTracker.title);
      setSubtitle(editingTracker.subtitle ?? '');
      setIcon(editingTracker.icon);
      setColor(editingTracker.color);
      setUnit(editingTracker.unit ?? 'units');
      setTarget(editingTracker.target ?? 10);
      setStepText((editingTracker.quickSteps ?? [1]).join(', '));
      setPeriod(editingTracker.period ?? 'daily');
      setTargetDate(editingTracker.targetDate ?? shiftIsoDate(today, 30));
      setStartDate(editingTracker.startDate ?? today);
      setRepeatAnnually(Boolean(editingTracker.repeatAnnually));
      setMilestones(editingTracker.milestones ?? []);
      setWeeklyGoal(editingTracker.weeklyGoal ?? 4);
      setScheduledDays(editingTracker.scheduledDays ?? [1, 3, 5, 6]);
      setStreakStartDate(editingTracker.streakStartDate ?? today);
      setBestStreak(editingTracker.bestStreak ?? 30);
    } else {
      setKind('fitness');
      setTitle('');
      setSubtitle('');
      setIcon('footprints');
      setColor('coral');
      setUnit('steps');
      setTarget(10000);
      setStepText('1000, 2500');
      setPeriod('daily');
      setTargetDate(shiftIsoDate(today, 30));
      setStartDate(today);
      setRepeatAnnually(false);
      setMilestones([]);
      setWeeklyGoal(4);
      setScheduledDays([1, 3, 5, 6]);
      setStreakStartDate(today);
      setBestStreak(30);
    }
  }, [editingTracker, open, today]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  // Fallback light-dismiss for runtimes without <dialog closedby="any">
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };

    dlg.addEventListener('pointerdown', onDown);
    dlg.addEventListener('pointerup', onUp);
    return () => {
      dlg.removeEventListener('pointerdown', onDown);
      dlg.removeEventListener('pointerup', onUp);
    };
  }, []);

  const applyTemplate = (tplId: string) => {
    const tpl = TRACKER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setKind(tpl.kind);
    setIcon(tpl.icon);
    setColor(tpl.color);
    setTitle(tpl.defaults.title ?? tpl.name);
    setSubtitle(tpl.defaults.subtitle ?? '');
    if (tpl.defaults.unit) setUnit(tpl.defaults.unit);
    if (tpl.defaults.target) setTarget(tpl.defaults.target);
    if (tpl.defaults.quickSteps) setStepText(tpl.defaults.quickSteps.join(', '));
    if (tpl.defaults.period) setPeriod(tpl.defaults.period);
    if (tpl.defaults.weeklyGoal) setWeeklyGoal(tpl.defaults.weeklyGoal);
    if (tpl.defaults.scheduledDays) setScheduledDays(tpl.defaults.scheduledDays);
  };

  const toggleWeekday = (dayIdx: number) => {
    setScheduledDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx],
    );
  };

  const addMilestoneItem = () => {
    if (!newMilestone.trim()) return;
    setMilestones((prev) => [
      ...prev,
      { id: `ms-${Date.now()}`, title: newMilestone.trim(), done: false },
    ]);
    setNewMilestone('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedSteps = stepText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);

    const payload: Omit<Tracker, 'id' | 'createdAt'> = {
      kind,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      icon,
      color,
      pinned: editingTracker?.pinned ?? true,
      dailyValues: editingTracker?.dailyValues,
      trainingLogs: editingTracker?.trainingLogs,
      ...(kind === 'fitness' || kind === 'focus'
        ? {
            unit: unit.trim() || 'units',
            target: Math.max(1, Number(target) || 1),
            quickSteps: parsedSteps.length > 0 ? parsedSteps : [1],
            period,
          }
        : {}),
      ...(kind === 'countdown'
        ? {
            targetDate,
            startDate: startDate || undefined,
            repeatAnnually,
            milestones,
          }
        : {}),
      ...(kind === 'training'
        ? {
            weeklyGoal: Math.max(1, Number(weeklyGoal) || 4),
            scheduledDays,
          }
        : {}),
      ...(kind === 'habit'
        ? {
            habitMode: 'days-since' as const,
            streakStartDate,
            bestStreak: Math.max(1, Number(bestStreak) || 30),
          }
        : {}),
    };

    onSave(payload, editingTracker?.id);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="apple-dialog"
      closedby="any"
      aria-labelledby="tracker-modal-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div className="dialog-header">
        <h1 id="tracker-modal-title" className="dialog-title">
          {editingTracker ? 'Edit Tracker' : 'New Tracker'}
        </h1>
        <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="dialog-body">
        {!editingTracker && (
          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>
              Quick Templates
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {TRACKER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 30, fontSize: 12, paddingInline: 11 }}
                  onClick={() => applyTemplate(tpl.id)}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field">
          <span className="field-label">Tracker Type</span>
          <div className="segmented" style={{ flexWrap: 'wrap' }}>
            {(
              [
                ['fitness', 'Fitness Goal'],
                ['countdown', 'Event Date'],
                ['training', 'Training Days'],
                ['habit', 'Days Since'],
                ['focus', 'Focus Timer'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="segmented-btn"
                aria-pressed={kind === val}
                onClick={() => setKind(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label htmlFor="trk-title" className="field-label">
              Name
            </label>
            <input
              id="trk-title"
              type="text"
              className="input"
              required
              autoFocus
              placeholder="e.g., Half Marathon, Water, Gym"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="trk-sub" className="field-label">
              Subtitle (optional)
            </label>
            <input
              id="trk-sub"
              type="text"
              className="input"
              placeholder="Short motivation or note"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
        </div>

        {(kind === 'fitness' || kind === 'focus') && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="trk-target" className="field-label">
                Goal Target
              </label>
              <input
                id="trk-target"
                type="number"
                min={1}
                className="input"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="trk-unit" className="field-label">
                Unit
              </label>
              <input
                id="trk-unit"
                type="text"
                className="input"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="trk-period" className="field-label">
                Reset Period
              </label>
              <select
                id="trk-period"
                className="select"
                value={period}
                onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly')}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="trk-steps" className="field-label">
                Quick-Add Buttons (comma separated)
              </label>
              <input
                id="trk-steps"
                type="text"
                className="input"
                placeholder="e.g., 250, 500"
                value={stepText}
                onChange={(e) => setStepText(e.target.value)}
              />
            </div>
          </div>
        )}

        {kind === 'countdown' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="trk-target-date" className="field-label">
                  Event Date
                </label>
                <input
                  id="trk-target-date"
                  type="date"
                  className="input"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="trk-start-date" className="field-label">
                  Start Date (for progress bar)
                </label>
                <input
                  id="trk-start-date"
                  type="date"
                  className="input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
            </div>

            <label className="apple-check-label" style={{ minBlockSize: 32 }}>
              <input
                type="checkbox"
                className="apple-checkbox"
                checked={repeatAnnually}
                onChange={(e) => setRepeatAnnually(e.target.checked)}
              />
              <span style={{ fontSize: 13 }}>Repeat every year (birthdays, anniversaries)</span>
            </label>

            <div className="field">
              <span className="field-label">Event Checkpoints (optional)</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Add preparation milestone..."
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addMilestoneItem();
                    }
                  }}
                />
                <button type="button" className="btn btn-secondary" onClick={addMilestoneItem}>
                  <Plus size={15} />
                </button>
              </div>
              {milestones.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 10px',
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    fontSize: 13,
                  }}
                >
                  <span>{m.title}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove milestone"
                    onClick={() => setMilestones((prev) => prev.filter((x) => x.id !== m.id))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {kind === 'training' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label htmlFor="trk-weekly-goal" className="field-label">
                Workouts per Week
              </label>
              <input
                id="trk-weekly-goal"
                type="number"
                min={1}
                max={7}
                className="input"
                value={weeklyGoal}
                onChange={(e) => setWeeklyGoal(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <span className="field-label">Scheduled Training Days (other days count as smart rest days)</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {WEEKDAY_NAMES.map((day) => {
                  const active = scheduledDays.includes(day.idx);
                  return (
                    <button
                      key={day.idx}
                      type="button"
                      className="btn btn-secondary"
                      style={{
                        minHeight: 32,
                        paddingInline: 11,
                        background: active ? 'var(--accent-blue)' : undefined,
                        color: active ? '#ffffff' : undefined,
                      }}
                      aria-pressed={active}
                      onClick={() => toggleWeekday(day.idx)}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {kind === 'habit' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="trk-streak-start" className="field-label">
                Streak Started On
              </label>
              <input
                id="trk-streak-start"
                type="date"
                className="input"
                value={streakStartDate}
                onChange={(e) => setStreakStartDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="trk-best-streak" className="field-label">
                Target / Best Days
              </label>
              <input
                id="trk-best-streak"
                type="number"
                min={1}
                className="input"
                value={bestStreak}
                onChange={(e) => setBestStreak(Number(e.target.value))}
              />
            </div>
          </div>
        )}

        {/* Icon & Color Pickers */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <span className="field-label">Icon</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {TRACKER_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className="icon-btn"
                  aria-label={`Select ${opt} icon`}
                  aria-pressed={icon === opt}
                  onClick={() => setIcon(opt)}
                  style={{
                    background: icon === opt ? ACCENT_COLORS[color].soft : 'var(--bg-subtle)',
                    color: icon === opt ? ACCENT_COLORS[color].hex : 'var(--text-secondary)',
                  }}
                >
                  <TrackerIcon name={opt} size={16} />
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Accent Color</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
              {(Object.keys(ACCENT_COLORS) as AccentColor[]).map((cKey) => {
                const token = ACCENT_COLORS[cKey];
                const selected = color === cKey;
                return (
                  <button
                    key={cKey}
                    type="button"
                    aria-label={token.label}
                    aria-pressed={selected}
                    onClick={() => setColor(cKey)}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: token.hex,
                      border: selected ? '3px solid var(--text-primary)' : '2px solid transparent',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="dialog-footer" style={{ paddingInline: 0, paddingBottom: 0 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
            {editingTracker ? 'Save Changes' : 'Create Tracker'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
