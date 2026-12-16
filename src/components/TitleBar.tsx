import { Minus, Plus, Search, Square, X } from 'lucide-react';

export interface TitleBarProps {
  isElectron: boolean;
  onOpenSpotlight: () => void;
  onNewTracker: () => void;
  onWindowAction: (action: 'minimize' | 'maximize' | 'close') => void;
}

export function TitleBar({
  isElectron,
  onOpenSpotlight,
  onNewTracker,
  onWindowAction,
}: TitleBarProps) {
  return (
    <header className="titlebar">
      <div className="titlebar-left">
        <span className="titlebar-brand">
          <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#1C1C1E" />
            <circle
              cx="16"
              cy="16"
              r="10"
              fill="none"
              stroke="#FA114F"
              strokeWidth="2.8"
              strokeDasharray="50 16"
              strokeLinecap="round"
              transform="rotate(-90 16 16)"
            />
            <circle
              cx="16"
              cy="16"
              r="6.4"
              fill="none"
              stroke="#30D158"
              strokeWidth="2.8"
              strokeDasharray="30 12"
              strokeLinecap="round"
              transform="rotate(-90 16 16)"
            />
            <circle cx="16" cy="16" r="2.8" fill="#32ADE6" />
          </svg>
          <span>Cadence</span>
        </span>
      </div>

      <button
        type="button"
        className="spotlight-trigger"
        onClick={onOpenSpotlight}
        aria-label="Search trackers or quick add task"
      >
        <Search size={13} aria-hidden="true" />
        <span>Quick add or search...</span>
        <span className="kbd-hint">Ctrl K</span>
      </button>

      <div className="titlebar-actions">
        <button
          type="button"
          className="btn btn-primary"
          style={{ minHeight: 28, paddingInline: 12, fontSize: 12 }}
          onClick={onNewTracker}
        >
          <Plus size={14} aria-hidden="true" />
          New Tracker
        </button>

        {isElectron && (
          <div className="win-controls">
            <button
              type="button"
              className="win-btn"
              aria-label="Minimize window"
              onClick={() => onWindowAction('minimize')}
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              className="win-btn"
              aria-label="Maximize or restore window"
              onClick={() => onWindowAction('maximize')}
            >
              <Square size={12} />
            </button>
            <button
              type="button"
              className="win-btn close"
              aria-label="Close window"
              onClick={() => onWindowAction('close')}
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
