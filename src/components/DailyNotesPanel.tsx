import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flag,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { DailyEntry, DailyMood } from '../../shared/cadence';
import {
  formatCalendarDate,
  formatHumanDate,
  getTodayIso,
  shiftIsoDate,
} from '../utils/dates';
import { ACCENT_COLORS } from '../utils/presets';

const MOODS: { value: DailyMood; label: string }[] = [
  { value: 'great', label: 'Great' },
  { value: 'good', label: 'Good' },
  { value: 'okay', label: 'Okay' },
  { value: 'tired', label: 'Tired' },
];

export interface DailyNotesPanelProps {
  dailyEntries: Record<string, DailyEntry>;
  onAddTask: (dateIso: string, text: string, priority: 'normal' | 'high') => void;
  onToggleTask: (dateIso: string, taskId: string) => void;
  onDeleteTask: (dateIso: string, taskId: string) => void;
  onCarryOver: (fromDateIso: string, toDateIso: string) => void;
  onUpdateNote: (dateIso: string, note: string) => void;
  onTogglePinNote: (dateIso: string) => void;
  onSetMood: (dateIso: string, mood: DailyMood | null) => void;
}

export function DailyNotesPanel({
  dailyEntries,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onCarryOver,
  onUpdateNote,
  onTogglePinNote,
  onSetMood,
}: DailyNotesPanelProps) {
  const today = getTodayIso();
  const yesterday = shiftIsoDate(today, -1);

  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [newTaskText, setNewTaskText] = useState('');
  const [highPriority, setHighPriority] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const entry: DailyEntry = dailyEntries[selectedDate] ?? {
    date: selectedDate,
    tasks: [],
    note: '',
    pinnedNote: false,
    mood: null,
    updatedAt: '',
  };

  // Build 7-day strip centered around selectedDate (or anchored cleanly)
  const stripDates = useMemo(() => {
    const list: string[] = [];
    for (let offset = -3; offset <= 3; offset++) {
      list.push(shiftIsoDate(selectedDate, offset));
    }
    return list;
  }, [selectedDate]);

  // Check if yesterday has unfinished tasks not already carried into Today
  const carryOverCount = useMemo(() => {
    if (selectedDate !== today) return 0;
    const yEntry = dailyEntries[yesterday];
    if (!yEntry) return 0;
    const todayTexts = new Set(entry.tasks.map((t) => t.text.toLowerCase()));
    return yEntry.tasks.filter((t) => !t.done && !todayTexts.has(t.text.toLowerCase())).length;
  }, [dailyEntries, entry.tasks, selectedDate, today, yesterday]);

  const pinnedNotes = useMemo(
    () =>
      Object.values(dailyEntries)
        .filter((e) => e.pinnedNote && e.note.trim().length > 0)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [dailyEntries],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(dailyEntries)
      .filter(
        (e) =>
          e.note.toLowerCase().includes(q) ||
          e.tasks.some((t) => t.text.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [dailyEntries, searchQuery]);

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    onAddTask(selectedDate, newTaskText, highPriority ? 'high' : 'normal');
    setNewTaskText('');
    setHighPriority(false);
  };

  const doneCount = entry.tasks.filter((t) => t.done).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Date Strip Header */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '14px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous day"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
          >
            <ChevronLeft size={18} />
          </button>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {stripDates.map((iso) => {
              const isSelected = iso === selectedDate;
              const hasContent =
                Boolean(dailyEntries[iso]?.tasks.length) ||
                Boolean(dailyEntries[iso]?.note.trim());
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  aria-pressed={isSelected}
                  style={{
                    minWidth: 74,
                    padding: '6px 10px',
                    borderRadius: 12,
                    background: isSelected ? 'var(--accent-blue)' : 'var(--bg-subtle)',
                    color: isSelected ? '#ffffff' : 'var(--text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                    transition: 'background-color 140ms ease',
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600 }}>
                    {formatHumanDate(iso, today)}
                  </span>
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: 999,
                      background: hasContent
                        ? isSelected
                          ? '#ffffff'
                          : 'var(--accent-blue)'
                        : 'transparent',
                    }}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label="Next day"
            onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {selectedDate !== today && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 32 }}
              onClick={() => setSelectedDate(today)}
            >
              Jump to Today
            </button>
          )}
          <label className="visually-hidden" htmlFor="notes-date-picker">
            Select calendar date
          </label>
          <input
            id="notes-date-picker"
            type="date"
            className="input"
            style={{ width: 152, paddingBlock: 6 }}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
          />
        </div>
      </div>

      {/* Yesterday Carry-Over Banner */}
      {carryOverCount > 0 && (
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 18px',
            background: 'rgba(255, 159, 10, 0.12)',
            borderColor: 'rgba(255, 159, 10, 0.32)',
          }}
        >
          <span style={{ fontSize: 13.5, fontWeight: 500 }}>
            You have <strong className="tabular">{carryOverCount}</strong> unfinished{' '}
            {carryOverCount === 1 ? 'item' : 'items'} from yesterday.
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 32 }}
            onClick={() => onCarryOver(yesterday, today)}
          >
            Move to Today
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Two-Column Daily Sheet: To-Dos + Daily Note */}
      <div className="summary-grid">
        {/* To-Do Checklist */}
        <section className="card" style={{ gridColumn: 'span 7', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em' }}>
                Things to Get Done
              </h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {formatCalendarDate(selectedDate)}
              </p>
            </div>
            <span
              className="tabular"
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {doneCount}/{entry.tasks.length} done
            </span>
          </div>

          <form onSubmit={handleSubmitTask} style={{ display: 'flex', gap: 8 }}>
            <label htmlFor="new-daily-task" className="visually-hidden">
              Add a task for {selectedDate}
            </label>
            <input
              id="new-daily-task"
              type="text"
              className="input"
              placeholder="Add something to get done..."
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setHighPriority((p) => !p)}
              aria-pressed={highPriority}
              aria-label="Toggle high priority"
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: highPriority ? ACCENT_COLORS.orange.soft : 'var(--bg-subtle)',
                color: highPriority ? ACCENT_COLORS.orange.hex : 'var(--text-secondary)',
              }}
            >
              <Flag size={16} />
            </button>
            <button type="submit" className="btn btn-primary" disabled={!newTaskText.trim()}>
              <Plus size={16} aria-hidden="true" />
              Add
            </button>
          </form>

          {entry.tasks.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                borderRadius: 16,
                background: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                fontSize: 13.5,
              }}
            >
              Nothing listed for {formatHumanDate(selectedDate, today).toLowerCase()} yet. Add your first priority above.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {entry.tasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    paddingInline: 8,
                    borderRadius: 12,
                  }}
                >
                  <label className="apple-check-label">
                    <input
                      type="checkbox"
                      className="apple-checkbox"
                      checked={task.done}
                      onChange={() => onToggleTask(selectedDate, task.id)}
                    />
                    <span
                      style={{
                        fontSize: 14,
                        color: task.done ? 'var(--text-tertiary)' : 'var(--text-primary)',
                        textDecoration: task.done ? 'line-through' : 'none',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {task.text}
                    </span>
                  </label>
                  {task.priority === 'high' && !task.done && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: ACCENT_COLORS.orange.soft,
                        color: ACCENT_COLORS.orange.hex,
                      }}
                    >
                      Priority
                    </span>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete task ${task.text}`}
                    onClick={() => onDeleteTask(selectedDate, task.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Daily Note & Mood */}
        <section className="card" style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em' }}>
                Daily Note
              </h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                Keep thoughts, reminders, and workout notes
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{
                minHeight: 32,
                paddingInline: 11,
                color: entry.pinnedNote ? ACCENT_COLORS.amber.hex : undefined,
                borderColor: entry.pinnedNote ? 'rgba(255, 214, 10, 0.4)' : undefined,
              }}
              aria-pressed={Boolean(entry.pinnedNote)}
              onClick={() => onTogglePinNote(selectedDate)}
            >
              <Pin size={14} aria-hidden="true" />
              {entry.pinnedNote ? 'Pinned' : 'Pin'}
            </button>
          </div>

          <label htmlFor="daily-note-textarea" className="visually-hidden">
            Daily note for {selectedDate}
          </label>
          <textarea
            id="daily-note-textarea"
            className="textarea"
            style={{
              minHeight: 168,
              background: 'rgba(255, 214, 10, 0.06)',
              borderColor: 'rgba(255, 214, 10, 0.2)',
            }}
            placeholder="Write down anything to remember for today..."
            value={entry.note}
            onChange={(e) => onUpdateNote(selectedDate, e.target.value)}
          />

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              How did today feel?
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {MOODS.map((m) => {
                const active = entry.mood === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      minHeight: 30,
                      paddingInline: 12,
                      fontSize: 12.5,
                      background: active ? 'var(--accent-blue)' : undefined,
                      color: active ? '#ffffff' : undefined,
                    }}
                    aria-pressed={active}
                    onClick={() => onSetMood(selectedDate, active ? null : m.value)}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Pinned Notes & History Search */}
      <div className="summary-grid">
        <section className="card" style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.015em' }}>
            Pinned Notes
          </h3>
          {pinnedNotes.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Pin any daily note to keep it handy across days.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pinnedNotes.map((pn) => (
                <button
                  key={pn.date}
                  type="button"
                  onClick={() => setSelectedDate(pn.date)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(255, 214, 10, 0.08)',
                    border: '1px solid rgba(255, 214, 10, 0.22)',
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: ACCENT_COLORS.amber.hex }}>
                    {formatHumanDate(pn.date, today)} • {formatCalendarDate(pn.date)}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4, color: 'var(--text-primary)' }}>
                    {pn.note}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="card" style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.015em' }}>
            Search Saved Days
          </h3>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-tertiary)',
              }}
            />
            <label htmlFor="notes-search" className="visually-hidden">
              Search saved notes and tasks
            </label>
            <input
              id="notes-search"
              type="search"
              className="input"
              style={{ paddingInlineStart: 34 }}
              placeholder="Search past notes or tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {searchQuery.trim() ? (
            searchResults.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                No matching notes or tasks found.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 170, overflowY: 'auto' }}>
                {searchResults.map((res) => (
                  <button
                    key={res.date}
                    type="button"
                    onClick={() => setSelectedDate(res.date)}
                    style={{
                      textAlign: 'left',
                      padding: '9px 12px',
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-blue)' }}>
                      {formatCalendarDate(res.date)}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {res.note || `${res.tasks.length} tasks`}
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Every day’s checklist and notes are saved locally by date.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
