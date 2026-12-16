import type { AccentColor, Tracker, TrainingLog } from '../../shared/cadence';
import { formatCalendarDate, getLastNDays, getTodayIso } from '../utils/dates';
import { ACCENT_COLORS } from '../utils/presets';

const INTENSITY_OPACITY = {
  light: 0.45,
  moderate: 0.72,
  intense: 1,
};

/**
 * Interactive 12-week training consistency heatmap.
 * Clicking a day cycles: unlogged -> trained -> rest -> clear.
 */
export function TrainingHeatmap({
  tracker,
  weeks = 12,
  compact = false,
  onSetLog,
}: {
  tracker: Tracker;
  weeks?: number;
  compact?: boolean;
  onSetLog?: (dateIso: string, log: TrainingLog | null) => void;
}) {
  const today = getTodayIso();
  const totalDays = weeks * 7;
  const days = getLastNDays(totalDays, today);
  const logs = tracker.trainingLogs ?? {};
  const hex = ACCENT_COLORS[tracker.color as AccentColor]?.hex ?? ACCENT_COLORS.lime.hex;

  const columns: string[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    columns.push(days.slice(i, i + 7));
  }

  const cycleDay = (iso: string) => {
    if (!onSetLog) return;
    const current = logs[iso];
    if (!current) {
      onSetLog(iso, { status: 'trained', intensity: 'moderate', label: 'Workout' });
    } else if (current.status === 'trained') {
      onSetLog(iso, { status: 'rest' });
    } else {
      onSetLog(iso, null);
    }
  };

  const cellSize = compact ? 11 : 16;
  const cellGap = compact ? 3 : 5;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          gap: cellGap,
          overflowX: 'auto',
          paddingBlock: 2,
        }}
      >
        {columns.map((week, wIdx) => (
          <div
            key={wIdx}
            style={{ display: 'flex', flexDirection: 'column', gap: cellGap }}
          >
            {week.map((iso) => {
              const log = logs[iso];
              const isToday = iso === today;
              let bg = 'var(--bg-subtle, rgba(128,128,140,0.16))';
              let border = isToday ? `1.5px solid ${hex}` : '1px solid transparent';

              if (log?.status === 'trained') {
                const alpha = INTENSITY_OPACITY[log.intensity ?? 'moderate'];
                bg = hex;
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={!onSetLog}
                    onClick={() => cycleDay(iso)}
                    title={`${formatCalendarDate(iso)} — Trained (${log.intensity ?? 'moderate'})`}
                    aria-label={`${formatCalendarDate(iso)}: Trained`}
                    style={{
                      width: cellSize,
                      height: cellSize,
                      borderRadius: compact ? 3 : 5,
                      background: bg,
                      opacity: alpha,
                      border,
                      padding: 0,
                      cursor: onSetLog ? 'pointer' : 'default',
                    }}
                  />
                );
              }

              if (log?.status === 'rest') {
                bg = 'rgba(10, 132, 255, 0.24)';
                border = '1px solid rgba(10, 132, 255, 0.42)';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!onSetLog}
                  onClick={() => cycleDay(iso)}
                  title={`${formatCalendarDate(iso)} — ${log?.status === 'rest' ? 'Rest day' : 'Not logged'}`}
                  aria-label={`${formatCalendarDate(iso)}: ${log?.status === 'rest' ? 'Rest day' : 'No workout'}`}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    borderRadius: compact ? 3 : 5,
                    background: bg,
                    border,
                    padding: 0,
                    cursor: onSetLog ? 'pointer' : 'default',
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>

      {!compact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginTop: 10,
            fontSize: 11.5,
            color: 'var(--text-secondary)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: hex }} />
            Trained
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: 'rgba(10, 132, 255, 0.24)',
                border: '1px solid rgba(10, 132, 255, 0.42)',
              }}
            />
            Rest day
          </span>
          <span style={{ marginInlineStart: 'auto', color: 'var(--text-tertiary)' }}>
            Click any day to toggle
          </span>
        </div>
      )}
    </div>
  );
}
