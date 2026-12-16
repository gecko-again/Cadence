import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  CadenceDesktopAPI,
  CadenceState,
  DailyEntry,
  DailyMood,
  Tracker,
  TrainingIntensity,
  TrainingLog,
  WidgetConfig,
} from '../../shared/cadence';
import { getTodayIso } from '../utils/dates';
import { createStarterState } from '../utils/presets';

const WEB_STORAGE_KEY = 'cadence-web-state-v1';
const BROADCAST_CHANNEL_NAME = 'cadence-sync-channel';

declare global {
  interface Window {
    cadenceAPI?: CadenceDesktopAPI;
  }
}

function loadWebFallbackState(): CadenceState {
  try {
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CadenceState>;
      const base = createStarterState();
      return {
        version: 1,
        trackers: Array.isArray(parsed.trackers) ? parsed.trackers : base.trackers,
        dailyEntries:
          parsed.dailyEntries && typeof parsed.dailyEntries === 'object'
            ? parsed.dailyEntries
            : base.dailyEntries,
        widgets: Array.isArray(parsed.widgets) ? parsed.widgets : base.widgets,
        settings: { ...base.settings, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    // Fall back to starter state.
  }
  const initial = createStarterState();
  try {
    localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage quota errors.
  }
  return initial;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function useCadenceStore() {
  const api = typeof window !== 'undefined' ? window.cadenceAPI : undefined;
  const isElectron = Boolean(api?.isElectron);

  const [state, setState] = useState<CadenceState>(() =>
    isElectron ? createStarterState() : loadWebFallbackState(),
  );
  const [loaded, setLoaded] = useState<boolean>(!isElectron);
  const stateRef = useRef<CadenceState>(state);
  stateRef.current = state;

  useEffect(() => {
    if (api) {
      let mounted = true;
      api.getState().then((initial) => {
        if (mounted) {
          stateRef.current = initial;
          setState(initial);
          setLoaded(true);
        }
      });
      const unsub = api.onStateChanged((next) => {
        stateRef.current = next;
        setState(next);
      });
      return () => {
        mounted = false;
        unsub();
      };
    }

    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(BROADCAST_CHANNEL_NAME)
        : null;

    if (channel) {
      channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object') {
          stateRef.current = ev.data as CadenceState;
          setState(ev.data as CadenceState);
        }
      };
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === WEB_STORAGE_KEY && ev.newValue) {
        const parsed = JSON.parse(ev.newValue) as CadenceState;
        stateRef.current = parsed;
        setState(parsed);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [api]);

  const commit = useCallback(
    (updater: (prev: CadenceState) => CadenceState) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);

      if (api) {
        void api.saveState(next);
      } else {
        try {
          localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(next));
          if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
            bc.postMessage(next);
            bc.close();
          }
        } catch {
          // Ignore storage errors.
        }
      }
    },
    [api],
  );

  // Tracker actions
  const addTracker = useCallback(
    (trackerInput: Omit<Tracker, 'id' | 'createdAt'>) => {
      const created: Tracker = {
        ...trackerInput,
        id: makeId('trk'),
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        trackers: [created, ...prev.trackers],
      }));
      return created;
    },
    [commit],
  );

  const updateTracker = useCallback(
    (trackerId: string, patch: Partial<Tracker>) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => (t.id === trackerId ? { ...t, ...patch } : t)),
      }));
    },
    [commit],
  );

  const deleteTracker = useCallback(
    (trackerId: string) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.filter((t) => t.id !== trackerId),
        settings: {
          ...prev.settings,
          ringTrackerIds: prev.settings.ringTrackerIds.filter((id) => id !== trackerId),
        },
      }));
    },
    [commit],
  );

  const adjustTrackerValue = useCallback(
    (trackerId: string, delta: number, dateIso: string = getTodayIso()) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => {
          if (t.id !== trackerId) return t;
          const prevVal = t.dailyValues?.[dateIso] ?? 0;
          const nextVal = Math.max(0, prevVal + delta);
          return {
            ...t,
            dailyValues: {
              ...(t.dailyValues ?? {}),
              [dateIso]: nextVal,
            },
          };
        }),
      }));
    },
    [commit],
  );

  const setTrackerValue = useCallback(
    (trackerId: string, value: number, dateIso: string = getTodayIso()) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => {
          if (t.id !== trackerId) return t;
          return {
            ...t,
            dailyValues: {
              ...(t.dailyValues ?? {}),
              [dateIso]: Math.max(0, value),
            },
          };
        }),
      }));
    },
    [commit],
  );

  const toggleMilestone = useCallback(
    (trackerId: string, milestoneId: string) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => {
          if (t.id !== trackerId || !t.milestones) return t;
          return {
            ...t,
            milestones: t.milestones.map((m) =>
              m.id === milestoneId ? { ...m, done: !m.done } : m,
            ),
          };
        }),
      }));
    },
    [commit],
  );

  const setTrainingLog = useCallback(
    (
      trackerId: string,
      dateIso: string,
      log: TrainingLog | null,
    ) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => {
          if (t.id !== trackerId) return t;
          const nextLogs = { ...(t.trainingLogs ?? {}) };
          if (log === null) {
            delete nextLogs[dateIso];
          } else {
            nextLogs[dateIso] = log;
          }
          return { ...t, trainingLogs: nextLogs };
        }),
      }));
    },
    [commit],
  );

  const quickLogTrainingToday = useCallback(
    (trackerId: string, status: 'trained' | 'rest', intensity: TrainingIntensity = 'moderate') => {
      const today = getTodayIso();
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) => {
          if (t.id !== trackerId) return t;
          const nextLogs = { ...(t.trainingLogs ?? {}) };
          const current = nextLogs[today];
          if (current?.status === status) {
            delete nextLogs[today];
          } else {
            nextLogs[today] =
              status === 'trained'
                ? { status: 'trained', intensity, label: 'Session logged' }
                : { status: 'rest' };
          }
          return { ...t, trainingLogs: nextLogs };
        }),
      }));
    },
    [commit],
  );

  const resetHabitStart = useCallback(
    (trackerId: string, startDateIso: string = getTodayIso()) => {
      commit((prev) => ({
        ...prev,
        trackers: prev.trackers.map((t) =>
          t.id === trackerId ? { ...t, streakStartDate: startDateIso } : t,
        ),
      }));
    },
    [commit],
  );

  // Day-to-Day Notes & Tasks actions
  const ensureEntry = (prev: CadenceState, dateIso: string): DailyEntry =>
    prev.dailyEntries[dateIso] ?? {
      date: dateIso,
      tasks: [],
      note: '',
      pinnedNote: false,
      mood: null,
      updatedAt: new Date().toISOString(),
    };

  const addDailyTask = useCallback(
    (dateIso: string, text: string, priority: 'normal' | 'high' = 'normal') => {
      const trimmed = text.trim();
      if (!trimmed) return;
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        const nextEntry: DailyEntry = {
          ...entry,
          tasks: [
            ...entry.tasks,
            {
              id: makeId('tsk'),
              text: trimmed,
              done: false,
              priority,
              createdAt: new Date().toISOString(),
            },
          ],
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyEntries: { ...prev.dailyEntries, [dateIso]: nextEntry },
        };
      });
    },
    [commit],
  );

  const toggleDailyTask = useCallback(
    (dateIso: string, taskId: string) => {
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        const nextEntry: DailyEntry = {
          ...entry,
          tasks: entry.tasks.map((task) =>
            task.id === taskId ? { ...task, done: !task.done } : task,
          ),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyEntries: { ...prev.dailyEntries, [dateIso]: nextEntry },
        };
      });
    },
    [commit],
  );

  const deleteDailyTask = useCallback(
    (dateIso: string, taskId: string) => {
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        const nextEntry: DailyEntry = {
          ...entry,
          tasks: entry.tasks.filter((task) => task.id !== taskId),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyEntries: { ...prev.dailyEntries, [dateIso]: nextEntry },
        };
      });
    },
    [commit],
  );

  const carryOverUnfinishedTasks = useCallback(
    (fromDateIso: string, toDateIso: string) => {
      commit((prev) => {
        const source = prev.dailyEntries[fromDateIso];
        if (!source) return prev;
        const pending = source.tasks.filter((t) => !t.done);
        if (pending.length === 0) return prev;

        const target = ensureEntry(prev, toDateIso);
        const existingTexts = new Set(target.tasks.map((t) => t.text.toLowerCase()));
        const additions = pending
          .filter((t) => !existingTexts.has(t.text.toLowerCase()))
          .map((t) => ({
            ...t,
            id: makeId('tsk'),
            carriedFrom: fromDateIso,
            createdAt: new Date().toISOString(),
          }));

        if (additions.length === 0) return prev;

        return {
          ...prev,
          dailyEntries: {
            ...prev.dailyEntries,
            [toDateIso]: {
              ...target,
              tasks: [...additions, ...target.tasks],
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commit],
  );

  const updateDailyNote = useCallback(
    (dateIso: string, note: string) => {
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        return {
          ...prev,
          dailyEntries: {
            ...prev.dailyEntries,
            [dateIso]: {
              ...entry,
              note,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commit],
  );

  const togglePinDailyNote = useCallback(
    (dateIso: string) => {
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        return {
          ...prev,
          dailyEntries: {
            ...prev.dailyEntries,
            [dateIso]: {
              ...entry,
              pinnedNote: !entry.pinnedNote,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commit],
  );

  const setDailyMood = useCallback(
    (dateIso: string, mood: DailyMood | null) => {
      commit((prev) => {
        const entry = ensureEntry(prev, dateIso);
        return {
          ...prev,
          dailyEntries: {
            ...prev.dailyEntries,
            [dateIso]: {
              ...entry,
              mood,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commit],
  );

  // Widget actions
  const addWidget = useCallback(
    (widgetInput: Omit<WidgetConfig, 'id'>) => {
      const created: WidgetConfig = { ...widgetInput, id: makeId('wgt') };
      commit((prev) => ({
        ...prev,
        widgets: [...prev.widgets, created],
      }));
      return created;
    },
    [commit],
  );

  const updateWidget = useCallback(
    (widgetId: string, patch: Partial<WidgetConfig>) => {
      commit((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
      }));
    },
    [commit],
  );

  const deleteWidget = useCallback(
    (widgetId: string) => {
      commit((prev) => ({
        ...prev,
        widgets: prev.widgets.filter((w) => w.id !== widgetId),
      }));
    },
    [commit],
  );

  const setWidgetVisible = useCallback(
    (widgetId: string, visible: boolean) => {
      commit((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => (w.id === widgetId ? { ...w, visible } : w)),
      }));
    },
    [commit],
  );

  const toggleAllWidgets = useCallback(
    (visible: boolean) => {
      commit((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => ({ ...w, visible })),
      }));
    },
    [commit],
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commit],
  );

  const replaceState = useCallback(
    (next: CadenceState) => {
      commit(() => next);
    },
    [commit],
  );

  const resetToStarter = useCallback(() => {
    commit(() => createStarterState());
  }, [commit]);

  return {
    state,
    loaded,
    isElectron,
    api,
    addTracker,
    updateTracker,
    deleteTracker,
    adjustTrackerValue,
    setTrackerValue,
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
  };
}
