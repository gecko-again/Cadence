import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import type { Tracker } from '../../shared/cadence';
import { getTodayIso, getTrackerProgress } from '../utils/dates';
import { IconBadge } from './IconBadge';

export interface SpotlightModalProps {
  open: boolean;
  trackers: Tracker[];
  onClose: () => void;
  onQuickAddTask: (text: string) => void;
  onAdjustTracker: (trackerId: string, delta: number) => void;
  onLogTraining: (trackerId: string) => void;
  onNavigate: (section: string) => void;
}

export function SpotlightModal({
  open,
  trackers,
  onClose,
  onQuickAddTask,
  onAdjustTracker,
  onLogTraining,
  onNavigate,
}: SpotlightModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const today = getTodayIso();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setQuery('');
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const filteredTrackers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return trackers.slice(0, 6);
    return trackers.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.kind.toLowerCase().includes(q) ||
        (t.subtitle ?? '').toLowerCase().includes(q),
    );
  }, [query, trackers]);

  const handleQuickTask = () => {
    if (!query.trim()) return;
    onQuickAddTask(query.trim());
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="apple-dialog"
      closedby="any"
      aria-label="Spotlight quick capture"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '14px 18px',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <Search size={18} color="var(--text-secondary)" aria-hidden="true" />
        <label htmlFor="spotlight-input" className="visually-hidden">
          Search trackers or add a quick task
        </label>
        <input
          id="spotlight-input"
          type="text"
          autoFocus
          placeholder="Search trackers, or type a task to add to Today..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && query.trim()) {
              e.preventDefault();
              handleQuickTask();
            }
          }}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: 15,
          }}
        />
        <button type="button" className="icon-btn" aria-label="Close quick capture" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className="dialog-body" style={{ padding: 12, gap: 6 }}>
        {query.trim() && (
          <button
            type="button"
            onClick={handleQuickTask}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(10, 132, 255, 0.14)',
              color: 'var(--accent-blue)',
              fontWeight: 600,
              textAlign: 'left',
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add “{query.trim()}” to Today’s Checklist</span>
            <span style={{ marginInlineStart: 'auto', fontSize: 11.5, opacity: 0.8 }}>Enter</span>
          </button>
        )}

        {filteredTrackers.map((t) => {
          const prog = getTrackerProgress(t, today);
          const step = t.quickSteps?.[0];
          return (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '8px 10px',
                borderRadius: 12,
                background: 'var(--bg-subtle)',
              }}
            >
              <IconBadge icon={t.icon} color={t.color} size={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t.title}</div>
                <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {prog.displayValue}
                </div>
              </div>
              {t.kind === 'training' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => {
                    onLogTraining(t.id);
                    onClose();
                  }}
                >
                  <Check size={13} />
                  Log Workout
                </button>
              )}
              {(t.kind === 'fitness' || t.kind === 'focus') && step && (
                <button
                  type="button"
                  className="btn btn-secondary tabular"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => {
                    onAdjustTracker(t.id, step);
                    onClose();
                  }}
                >
                  +{step} {t.unit}
                </button>
              )}
              {t.kind === 'countdown' && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => {
                    onNavigate('countdowns');
                    onClose();
                  }}
                >
                  View
                </button>
              )}
            </div>
          );
        })}
      </div>
    </dialog>
  );
}
