import {
  CalendarClock,
  Dumbbell,
  LayoutGrid,
  NotebookPen,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { WidgetConfig } from '../../shared/cadence';

export type NavSection =
  | 'today'
  | 'trackers'
  | 'training'
  | 'countdowns'
  | 'notes'
  | 'widgets'
  | 'settings';

export interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  counts: {
    trackers: number;
    countdowns: number;
    pendingTasks: number;
    visibleWidgets: number;
  };
  widgets: WidgetConfig[];
  onToggleAllWidgets: (visible: boolean) => void;
}

export function Sidebar({
  active,
  onSelect,
  counts,
  widgets,
  onToggleAllWidgets,
}: SidebarProps) {
  const anyWidgetsOpen = widgets.some((w) => w.visible);

  const primaryItems: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'today', label: 'Today', icon: <Sun size={17} aria-hidden="true" /> },
    {
      id: 'trackers',
      label: 'All Trackers',
      icon: <Sparkles size={17} aria-hidden="true" />,
      badge: counts.trackers,
    },
    {
      id: 'training',
      label: 'Training Days',
      icon: <Dumbbell size={17} aria-hidden="true" />,
    },
    {
      id: 'countdowns',
      label: 'Countdowns',
      icon: <CalendarClock size={17} aria-hidden="true" />,
      badge: counts.countdowns,
    },
    {
      id: 'notes',
      label: 'Daily Notes',
      icon: <NotebookPen size={17} aria-hidden="true" />,
      badge: counts.pendingTasks > 0 ? counts.pendingTasks : undefined,
    },
  ];

  const workspaceItems: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'widgets',
      label: 'Desktop Widgets',
      icon: <LayoutGrid size={17} aria-hidden="true" />,
      badge: counts.visibleWidgets > 0 ? counts.visibleWidgets : undefined,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings size={17} aria-hidden="true" />,
    },
  ];

  return (
    <aside className="sidebar">
      <nav aria-label="Primary">
        <div className="nav-label">Workspace</div>
        <div className="nav-group">
          {primaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              aria-current={active === item.id ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              <span className="nav-item-main">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </div>
      </nav>

      <nav aria-label="Widgets and Preferences">
        <div className="nav-label">Desktop</div>
        <div className="nav-group">
          {workspaceItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              aria-current={active === item.id ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              <span className="nav-item-main">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className={anyWidgetsOpen ? 'btn btn-secondary' : 'btn btn-primary'}
          style={{ width: '100%' }}
          onClick={() => onToggleAllWidgets(!anyWidgetsOpen)}
        >
          <LayoutGrid size={15} aria-hidden="true" />
          {anyWidgetsOpen ? 'Hide Desktop Widgets' : 'Launch Desktop Widgets'}
        </button>
        <p style={{ fontSize: 11.5, color: 'var(--text-tertiary)', textAlign: 'center', lineHeight: 1.35 }}>
          Tip: Press <kbd>Ctrl+K</kbd> anytime for quick capture
        </p>
      </div>
    </aside>
  );
}
