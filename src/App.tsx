import { useEffect, useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { Tracker } from '../shared/cadence';
import { DailyNotesPanel } from './components/DailyNotesPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar, type NavSection } from './components/Sidebar';
import { SpotlightModal } from './components/SpotlightModal';
import { TitleBar } from './components/TitleBar';
import { TodayOverview } from './components/TodayOverview';
import { TrackerCard } from './components/TrackerCard';
import { TrackerModal } from './components/TrackerModal';
import { TrainingHeatmap } from './components/TrainingHeatmap';
import { WidgetStudio } from './components/WidgetStudio';
import { useCadenceStore } from './hooks/useCadenceStore';
import { useTheme } from './hooks/useTheme';
import {
  formatFullHeaderDate,
  getCountdownMetrics,
  getGreeting,
  getTodayIso,
  getTrainingMetrics,
} from './utils/dates';
import { ACCENT_COLORS } from './utils/presets';
import { FloatingWidgetShell } from './widgets/FloatingWidgetShell';
import type { WidgetActionHandlers } from './widgets/WidgetRenderer';

export function App() {
  const widgetIdParam = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('widget');
  }, []);

  const {
    state,
    isElectron,
    api,
    addTracker,
    updateTracker,
    deleteTracker,
    adjustTrackerValue,
    toggleMilestone,
    setTrainingLog,
    quickLogTrainingToday,
    resetHabitStart,
    addDailyTask,
    toggleDailyTask,
    deleteDailyTask,
    carryOverUnfinishedTasks,
    updateDailyNote,
    togglePinDailyNote,
    setDailyMood,
    addWidget,
    updateWidget,
    deleteWidget,
    setWidgetVisible,
    toggleAllWidgets,
    updateSettings,
    replaceState,
    resetToStarter,
  } = useCadenceStore();

  useTheme(state.settings.theme);

  const [section, setSection] = useState<NavSection>('today');
  const [trackerFilter, setTrackerFilter] = useState<'all' | Tracker['kind']>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTracker, setEditingTracker] = useState<Tracker | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const today = getTodayIso();

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(''), 3200);
  };

  useEffect(() => {
    if (widgetIdParam) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [widgetIdParam]);

  useEffect(() => {
    if (!api || widgetIdParam) return;
    return api.onNavigateSection((target) => {
      if (target === 'spotlight') {
        setSpotlightOpen(true);
      } else {
        setSection(target as NavSection);
      }
    });
  }, [api, widgetIdParam]);

  const widgetActions: WidgetActionHandlers = {
    onAdjustValue: (id, delta) => adjustTrackerValue(id, delta, today),
    onQuickLogTraining: (id, status) => quickLogTrainingToday(id, status, 'moderate'),
    onSetTrainingDay: (id, iso) => {
      const trk = state.trackers.find((t) => t.id === id);
      const curr = trk?.trainingLogs?.[iso];
      if (!curr) setTrainingLog(id, iso, { status: 'trained', intensity: 'moderate' });
      else if (curr.status === 'trained') setTrainingLog(id, iso, { status: 'rest' });
      else setTrainingLog(id, iso, null);
    },
    onToggleMilestone: toggleMilestone,
    onToggleDailyTask: toggleDailyTask,
    onAddDailyTask: (dateIso, text) => addDailyTask(dateIso, text, 'normal'),
    onUpdateDailyNote: updateDailyNote,
    onOpenAppSection: (sec) => {
      if (isElectron && api) {
        void api.focusMainWindow(sec);
      } else {
        setSection(sec as NavSection);
      }
    },
  };

  // Floating Desktop Widget Window Mode
  if (widgetIdParam) {
    const widget = state.widgets.find((w) => w.id === widgetIdParam);
    if (!widget) {
      return (
        <div className="widget-viewport">
          <div className="widget-card glass-dark" style={{ justifyContent: 'center', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--w-muted)' }}>Widget removed</span>
          </div>
        </div>
      );
    }

    return (
      <FloatingWidgetShell
        widget={widget}
        state={state}
        actions={widgetActions}
        onUpdateWidget={(patch) => updateWidget(widget.id, patch)}
        onCloseWidget={() => {
          setWidgetVisible(widget.id, false);
          void api?.closeWidget(widget.id);
        }}
      />
    );
  }

  // Main Desktop Application Mode
  const pendingTodayTasks = (state.dailyEntries[today]?.tasks ?? []).filter((t) => !t.done).length;
  const countdownTrackers = state.trackers.filter((t) => t.kind === 'countdown');
  const trainingTrackers = state.trackers.filter((t) => t.kind === 'training');
  const filteredTrackers =
    trackerFilter === 'all'
      ? state.trackers
      : state.trackers.filter((t) => t.kind === trackerFilter);

  const openCreateModal = () => {
    setEditingTracker(null);
    setModalOpen(true);
  };

  const openEditModal = (trk: Tracker) => {
    setEditingTracker(trk);
    setModalOpen(true);
  };

  const renderTrackerCards = (list: Tracker[]) => (
    <div className="tracker-grid">
      {list.map((trk) => (
        <TrackerCard
          key={trk.id}
          tracker={trk}
          onAdjustValue={(id, delta) => adjustTrackerValue(id, delta, today)}
          onToggleMilestone={toggleMilestone}
          onQuickLogTraining={quickLogTrainingToday}
          onResetHabit={(id) => resetHabitStart(id, today)}
          onTogglePin={(t) => updateTracker(t.id, { pinned: !t.pinned })}
          onEdit={openEditModal}
          onDelete={(id) => {
            deleteTracker(id);
            notify('Tracker removed.');
          }}
        />
      ))}
    </div>
  );

  const greetingName = state.settings.userName.trim();
  const todayHeadline = greetingName ? `${getGreeting()}, ${greetingName}` : getGreeting();

  return (
    <div className="app-shell">
      <TitleBar
        isElectron={isElectron}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onNewTracker={openCreateModal}
        onWindowAction={(act) => void api?.windowControl(act)}
      />

      <Sidebar
        active={section}
        onSelect={setSection}
        counts={{
          trackers: state.trackers.length,
          countdowns: countdownTrackers.length,
          pendingTasks: pendingTodayTasks,
          visibleWidgets: state.widgets.filter((w) => w.visible).length,
        }}
        widgets={state.widgets}
        onToggleAllWidgets={(vis) => {
          toggleAllWidgets(vis);
          if (isElectron && api) {
            void api.toggleAllWidgets(vis);
          }
          notify(vis ? 'Desktop widgets launched.' : 'Desktop widgets hidden.');
        }}
      />

      <main className="main-pane">
        <div role="status" aria-live="polite" className="visually-hidden">
          {statusMessage}
        </div>

        {statusMessage && (
          <div
            style={{
              position: 'fixed',
              bottom: 20,
              right: 24,
              padding: '9px 16px',
              borderRadius: 999,
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-card)',
              fontSize: 13,
              fontWeight: 600,
              zIndex: 50,
            }}
          >
            {statusMessage}
          </div>
        )}

        {section === 'today' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">{formatFullHeaderDate(today)}</div>
                <h1 className="page-title">{todayHeadline}</h1>
                <p className="page-subtitle">
                  Everything you’re tracking today — goals, countdowns, workouts, and notes.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} aria-hidden="true" />
                Add Tracker
              </button>
            </div>

            <TodayOverview
              state={state}
              onAdjustValue={(id, delta) => adjustTrackerValue(id, delta, today)}
              onQuickLogTraining={quickLogTrainingToday}
              onSetTrainingLog={setTrainingLog}
              onToggleDailyTask={toggleDailyTask}
              onAddDailyTask={(d, text) => addDailyTask(d, text, 'normal')}
              onNavigate={(sec) => setSection(sec as NavSection)}
            />
          </>
        )}

        {section === 'trackers' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Track Anything</div>
                <h1 className="page-title">All Trackers</h1>
                <p className="page-subtitle">
                  Fitness targets, countdowns, training days, streaks, and focus timers.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div className="segmented">
                  {(
                    [
                      ['all', 'All'],
                      ['fitness', 'Fitness'],
                      ['countdown', 'Events'],
                      ['training', 'Training'],
                      ['habit', 'Streaks'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className="segmented-btn"
                      aria-pressed={trackerFilter === val}
                      onClick={() => setTrackerFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                  <Plus size={16} aria-hidden="true" />
                  New Tracker
                </button>
              </div>
            </div>

            {filteredTrackers.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>
                  No trackers in this category yet.
                </p>
                <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                  Create Your First Tracker
                </button>
              </div>
            ) : (
              renderTrackerCards(filteredTrackers)
            )}
          </>
        )}

        {section === 'training' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Consistency & Recovery</div>
                <h1 className="page-title">Training Days</h1>
                <p className="page-subtitle">
                  Log workouts and scheduled rest days without losing your streak.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} aria-hidden="true" />
                Add Training Plan
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {trainingTrackers.map((trk) => {
                const tm = getTrainingMetrics(trk, today);
                const accent = ACCENT_COLORS[trk.color] ?? ACCENT_COLORS.lime;
                return (
                  <section key={trk.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                      <div>
                        <h2 style={{ fontSize: 19, fontWeight: 700 }}>{trk.title}</h2>
                        <p className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {tm.thisWeekDone} of {tm.weeklyGoal} workouts this week • {tm.currentStreak} day streak • {tm.totalTrained} sessions logged
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ background: accent.hex }}
                          onClick={() => quickLogTrainingToday(trk.id, 'trained', 'moderate')}
                        >
                          <Check size={15} aria-hidden="true" />
                          {tm.todayStatus === 'trained' ? 'Trained Today' : 'Log Workout Today'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => quickLogTrainingToday(trk.id, 'rest')}
                        >
                          {tm.todayStatus === 'rest' ? 'Rest Saved' : 'Mark Rest Day'}
                        </button>
                      </div>
                    </div>

                    <TrainingHeatmap
                      tracker={trk}
                      weeks={18}
                      onSetLog={(iso, log) => setTrainingLog(trk.id, iso, log)}
                    />
                  </section>
                );
              })}
            </div>
          </>
        )}

        {section === 'countdowns' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Dates That Matter</div>
                <h1 className="page-title">Event Countdowns</h1>
                <p className="page-subtitle">
                  Track days left until races, exams, trips, and important milestones.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} aria-hidden="true" />
                Add Event Date
              </button>
            </div>

            {renderTrackerCards(
              [...countdownTrackers].sort((a, b) => {
                const da = getCountdownMetrics(a.targetDate ?? today, a.startDate, a.repeatAnnually, today).daysLeft;
                const db = getCountdownMetrics(b.targetDate ?? today, b.startDate, b.repeatAnnually, today).daysLeft;
                return da - db;
              }),
            )}
          </>
        )}

        {section === 'notes' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Day-to-Day</div>
                <h1 className="page-title">Daily Notes & Checklists</h1>
                <p className="page-subtitle">
                  Keep track of everything you need to get done each day and view them right in your widgets.
                </p>
              </div>
            </div>

            <DailyNotesPanel
              dailyEntries={state.dailyEntries}
              onAddTask={addDailyTask}
              onToggleTask={toggleDailyTask}
              onDeleteTask={deleteDailyTask}
              onCarryOver={carryOverUnfinishedTasks}
              onUpdateNote={updateDailyNote}
              onTogglePinNote={togglePinDailyNote}
              onSetMood={setDailyMood}
            />
          </>
        )}

        {section === 'widgets' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Small • Medium • Large</div>
                <h1 className="page-title">Widget Studio</h1>
                <p className="page-subtitle">
                  Create frosted-glass widgets and float them directly onto your Windows desktop.
                </p>
              </div>
            </div>

            <WidgetStudio
              state={state}
              isElectron={isElectron}
              actions={widgetActions}
              onAddWidget={addWidget}
              onUpdateWidget={updateWidget}
              onDeleteWidget={(id) => {
                deleteWidget(id);
                if (isElectron) void api?.closeWidget(id);
              }}
              onSetWidgetVisible={setWidgetVisible}
              onToggleAllWidgets={(vis) => {
                toggleAllWidgets(vis);
                if (isElectron) void api?.toggleAllWidgets(vis);
              }}
            />
          </>
        )}

        {section === 'settings' && (
          <>
            <div className="page-header">
              <div>
                <div className="page-eyebrow">Preferences</div>
                <h1 className="page-title">Settings</h1>
                <p className="page-subtitle">
                  Customize theme, Activity Rings, desktop widget defaults, and local JSON backups.
                </p>
              </div>
            </div>

            <SettingsPanel
              state={state}
              isElectron={isElectron}
              onUpdateSettings={updateSettings}
              onImportState={replaceState}
              onResetDemo={resetToStarter}
              onNotify={notify}
            />
          </>
        )}
      </main>

      <TrackerModal
        open={modalOpen}
        editingTracker={editingTracker}
        onClose={() => setModalOpen(false)}
        onSave={(payload, existingId) => {
          if (existingId) {
            updateTracker(existingId, payload);
            notify('Tracker updated.');
          } else {
            addTracker(payload);
            notify('New tracker created.');
          }
        }}
      />

      <SpotlightModal
        open={spotlightOpen}
        trackers={state.trackers}
        onClose={() => setSpotlightOpen(false)}
        onQuickAddTask={(text) => {
          addDailyTask(today, text, 'normal');
          notify('Added to Today’s checklist.');
        }}
        onAdjustTracker={(id, delta) => {
          adjustTrackerValue(id, delta, today);
          notify('Progress logged.');
        }}
        onLogTraining={(id) => {
          quickLogTrainingToday(id, 'trained', 'moderate');
          notify('Workout logged for today.');
        }}
        onNavigate={(sec) => setSection(sec as NavSection)}
      />
    </div>
  );
}

export default App;
