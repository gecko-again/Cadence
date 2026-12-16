/**
 * Shared domain types for Cadence.
 * Used across the Electron main process, renderer UI, and floating desktop widgets.
 */

export type TrackerKind = 'fitness' | 'countdown' | 'training' | 'habit' | 'focus';

export type AccentColor =
  | 'coral'
  | 'lime'
  | 'cyan'
  | 'blue'
  | 'orange'
  | 'purple'
  | 'amber';

export type ThemePreference = 'system' | 'light' | 'dark';
export type GlassStyle = 'auto' | 'dark' | 'light' | 'tinted';

export type WidgetSize = 'small' | 'medium' | 'large';
export type WidgetKind = 'countdown' | 'fitness' | 'training' | 'daily-tasks';

export type TrainingIntensity = 'light' | 'moderate' | 'intense';

export interface CountdownMilestone {
  id: string;
  title: string;
  date?: string; // YYYY-MM-DD
  done: boolean;
}

export interface TrainingLog {
  status: 'trained' | 'rest';
  intensity?: TrainingIntensity;
  label?: string;
  note?: string;
}

export interface TrackerEntryMeta {
  value: number;
  note?: string;
  updatedAt?: string;
}

export interface Tracker {
  id: string;
  kind: TrackerKind;
  title: string;
  subtitle?: string;
  icon: string;
  color: AccentColor;
  pinned?: boolean;
  createdAt: string;

  // Fitness / Focus / Habit targets
  unit?: string;
  target?: number;
  quickSteps?: number[];
  period?: 'daily' | 'weekly';
  /** Date-keyed numeric progress (YYYY-MM-DD -> number). */
  dailyValues?: Record<string, number>;

  // Countdown fields
  targetDate?: string; // YYYY-MM-DD
  startDate?: string; // YYYY-MM-DD
  repeatAnnually?: boolean;
  milestones?: CountdownMilestone[];

  // Training fields
  weeklyGoal?: number; // e.g. 4 sessions per week
  scheduledDays?: number[]; // 0 (Sun) .. 6 (Sat)
  trainingLogs?: Record<string, TrainingLog>; // YYYY-MM-DD -> log

  // Habit / Count-Up ("days since") fields
  habitMode?: 'checkin' | 'days-since';
  streakStartDate?: string; // YYYY-MM-DD for days-since mode
  bestStreak?: number;
}

export interface DailyTask {
  id: string;
  text: string;
  done: boolean;
  priority?: 'normal' | 'high';
  createdAt: string;
  carriedFrom?: string;
}

export type DailyMood = 'great' | 'good' | 'okay' | 'tired';

export interface DailyEntry {
  date: string; // YYYY-MM-DD
  tasks: DailyTask[];
  note: string;
  pinnedNote?: boolean;
  mood?: DailyMood | null;
  updatedAt: string;
}

export interface WidgetConfig {
  id: string;
  size: WidgetSize;
  kind: WidgetKind;
  title?: string;
  trackerId?: string;
  secondaryTrackerIds?: string[];
  glassStyle: GlassStyle;
  alwaysOnTop: boolean;
  locked: boolean;
  visible: boolean;
  x?: number;
  y?: number;
}

export interface AppSettings {
  theme: ThemePreference;
  userName: string;
  ringTrackerIds: string[];
  launchWidgetsOnStart: boolean;
  defaultGlassStyle: GlassStyle;
}

export interface CadenceState {
  version: 1;
  trackers: Tracker[];
  dailyEntries: Record<string, DailyEntry>;
  widgets: WidgetConfig[];
  settings: AppSettings;
}

export interface WindowControlAction {
  action: 'minimize' | 'maximize' | 'close';
}

export interface CadenceDesktopAPI {
  isElectron: boolean;
  platform: string;
  getState: () => Promise<CadenceState>;
  saveState: (state: CadenceState) => Promise<CadenceState>;
  onStateChanged: (callback: (state: CadenceState) => void) => () => void;
  openWidget: (widgetId: string) => Promise<void>;
  closeWidget: (widgetId: string) => Promise<void>;
  toggleAllWidgets: (visible: boolean) => Promise<void>;
  updateWidgetWindow: (widget: WidgetConfig) => Promise<void>;
  focusMainWindow: (section?: string) => Promise<void>;
  onNavigateSection: (callback: (section: string) => void) => () => void;
  windowControl: (action: WindowControlAction['action']) => Promise<void>;
  exportBackup: (jsonText: string) => Promise<{ ok: boolean; filePath?: string }>;
  importBackup: () => Promise<{ ok: boolean; data?: CadenceState; error?: string }>;
  getDataPath: () => Promise<string>;
}
