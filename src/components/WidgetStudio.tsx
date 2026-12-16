import { useState } from 'react';
import { Eye, EyeOff, Lock, Pin, Plus, Trash2 } from 'lucide-react';
import type {
  CadenceState,
  GlassStyle,
  WidgetConfig,
  WidgetKind,
  WidgetSize,
} from '../../shared/cadence';
import { WidgetRenderer, type WidgetActionHandlers } from '../widgets/WidgetRenderer';

const PREVIEW_DIMS: Record<WidgetSize, { width: number; height: number }> = {
  small: { width: 196, height: 196 },
  medium: { width: 400, height: 196 },
  large: { width: 400, height: 400 },
};

const SIZE_LABELS: Record<WidgetSize, string> = {
  small: 'Small (1×1)',
  medium: 'Medium (2×1)',
  large: 'Large (2×2)',
};

const KIND_LABELS: Record<WidgetKind, string> = {
  'daily-tasks': 'Today Notes & Tasks',
  fitness: 'Fitness Goals / Rings',
  training: 'Training Days',
  countdown: 'Event Countdown',
};

export interface WidgetStudioProps {
  state: CadenceState;
  isElectron: boolean;
  actions: WidgetActionHandlers;
  onAddWidget: (widget: Omit<WidgetConfig, 'id'>) => WidgetConfig;
  onUpdateWidget: (widgetId: string, patch: Partial<WidgetConfig>) => void;
  onDeleteWidget: (widgetId: string) => void;
  onSetWidgetVisible: (widgetId: string, visible: boolean) => void;
  onToggleAllWidgets: (visible: boolean) => void;
}

export function WidgetStudio({
  state,
  isElectron,
  actions,
  onAddWidget,
  onUpdateWidget,
  onDeleteWidget,
  onSetWidgetVisible,
  onToggleAllWidgets,
}: WidgetStudioProps) {
  const [newSize, setNewSize] = useState<WidgetSize>('small');
  const [newKind, setNewKind] = useState<WidgetKind>('daily-tasks');
  const [newTrackerId, setNewTrackerId] = useState<string>(state.trackers[0]?.id ?? '');
  const [newGlass, setNewGlass] = useState<GlassStyle>(state.settings.defaultGlassStyle);

  const handleCreateWidget = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onAddWidget({
      size: newSize,
      kind: newKind,
      trackerId: newTrackerId || undefined,
      secondaryTrackerIds: state.settings.ringTrackerIds,
      glassStyle: newGlass,
      alwaysOnTop: false,
      locked: false,
      visible: isElectron,
    });
    if (isElectron) {
      void window.cadenceAPI?.openWidget(created.id);
    }
  };

  const toggleVisibility = (w: WidgetConfig) => {
    const next = !w.visible;
    onSetWidgetVisible(w.id, next);
    if (isElectron) {
      if (next) void window.cadenceAPI?.openWidget(w.id);
      else void window.cadenceAPI?.closeWidget(w.id);
    }
  };

  const anyVisible = state.widgets.some((w) => w.visible);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Status & Controls */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
            Floating Desktop Widgets
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {isElectron
              ? 'Launch any Small, Medium, or Large widget right onto your Windows desktop. Drag to arrange, hover to pin or switch glass style.'
              : 'Interactive preview mode. Run the Windows desktop app to float these widgets directly over your wallpaper.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onToggleAllWidgets(true)}
          >
            <Eye size={15} aria-hidden="true" />
            Launch All
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!anyVisible}
            onClick={() => onToggleAllWidgets(false)}
          >
            <EyeOff size={15} aria-hidden="true" />
            Hide All
          </button>
        </div>
      </div>

      {/* Create New Widget Bar */}
      <form
        onSubmit={handleCreateWidget}
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 12,
        }}
      >
        <div className="field" style={{ minWidth: 150 }}>
          <label htmlFor="wgt-size" className="field-label">
            Size
          </label>
          <select
            id="wgt-size"
            className="select"
            value={newSize}
            onChange={(e) => setNewSize(e.target.value as WidgetSize)}
          >
            <option value="small">Small (1×1)</option>
            <option value="medium">Medium (2×1)</option>
            <option value="large">Large (2×2)</option>
          </select>
        </div>

        <div className="field" style={{ minWidth: 190, flex: 1 }}>
          <label htmlFor="wgt-kind" className="field-label">
            Widget Content
          </label>
          <select
            id="wgt-kind"
            className="select"
            value={newKind}
            onChange={(e) => setNewKind(e.target.value as WidgetKind)}
          >
            <option value="daily-tasks">Daily Notes & Checklist</option>
            <option value="fitness">Fitness Goals / Rings</option>
            <option value="training">Training Days & Calendar</option>
            <option value="countdown">Event Countdown</option>
          </select>
        </div>

        <div className="field" style={{ minWidth: 180, flex: 1 }}>
          <label htmlFor="wgt-tracker" className="field-label">
            Featured Tracker
          </label>
          <select
            id="wgt-tracker"
            className="select"
            value={newTrackerId}
            onChange={(e) => setNewTrackerId(e.target.value)}
          >
            {state.trackers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.kind})
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ minWidth: 140 }}>
          <label htmlFor="wgt-glass" className="field-label">
            Glass Style
          </label>
          <select
            id="wgt-glass"
            className="select"
            value={newGlass}
            onChange={(e) => setNewGlass(e.target.value as GlassStyle)}
          >
            <option value="auto">Auto Frosted</option>
            <option value="dark">Dark Glass</option>
            <option value="light">Light Glass</option>
            <option value="tinted">Tinted Mono</option>
          </select>
        </div>

        <button type="submit" className="btn btn-primary" style={{ minHeight: 39 }}>
          <Plus size={15} aria-hidden="true" />
          Add Widget
        </button>
      </form>

      {/* Interactive Gallery of Configured Widgets */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 20,
          alignItems: 'flex-start',
        }}
      >
        {state.widgets.map((widget) => {
          const dims = PREVIEW_DIMS[widget.size];
          return (
            <div
              key={widget.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                padding: 16,
                width: widget.size === 'small' ? 230 : 434,
                maxWidth: '100%',
              }}
            >
              {/* Widget Controls Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                    {SIZE_LABELS[widget.size]}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {KIND_LABELS[widget.kind]}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className={widget.visible ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ minHeight: 30, paddingInline: 11, fontSize: 12 }}
                    onClick={() => toggleVisibility(widget)}
                  >
                    {widget.visible ? 'Floating' : 'Show on Desktop'}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Delete widget"
                    onClick={() => onDeleteWidget(widget.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Live Interactive Widget Preview */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  padding: 12,
                  borderRadius: 20,
                  background:
                    'linear-gradient(135deg, rgba(10, 132, 255, 0.22), rgba(250, 17, 79, 0.18) 55%, rgba(255, 159, 10, 0.2))',
                }}
              >
                <div
                  className={`widget-card glass-${widget.glassStyle}`}
                  style={{
                    width: dims.width,
                    height: dims.height,
                    WebkitAppRegion: 'no-drag',
                  } as React.CSSProperties}
                >
                  <WidgetRenderer widget={widget} state={state} actions={actions} />
                </div>
              </div>

              {/* Widget Customization Footer */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <select
                  aria-label="Widget glass style"
                  className="select"
                  style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                  value={widget.glassStyle}
                  onChange={(e) => {
                    const glassStyle = e.target.value as GlassStyle;
                    onUpdateWidget(widget.id, { glassStyle });
                    window.cadenceAPI?.updateWidgetWindow({ ...widget, glassStyle });
                  }}
                >
                  <option value="auto">Auto Glass</option>
                  <option value="dark">Dark Glass</option>
                  <option value="light">Light Glass</option>
                  <option value="tinted">Tinted Mono</option>
                </select>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      minHeight: 28,
                      paddingInline: 9,
                      fontSize: 11.5,
                      color: widget.alwaysOnTop ? 'var(--accent-blue)' : undefined,
                    }}
                    aria-pressed={widget.alwaysOnTop}
                    onClick={() => {
                      const next = !widget.alwaysOnTop;
                      onUpdateWidget(widget.id, { alwaysOnTop: next });
                      window.cadenceAPI?.updateWidgetWindow({ ...widget, alwaysOnTop: next });
                    }}
                  >
                    <Pin size={12} />
                    On Top
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      minHeight: 28,
                      paddingInline: 9,
                      fontSize: 11.5,
                      color: widget.locked ? 'var(--accent-blue)' : undefined,
                    }}
                    aria-pressed={widget.locked}
                    onClick={() => {
                      const next = !widget.locked;
                      onUpdateWidget(widget.id, { locked: next });
                      window.cadenceAPI?.updateWidgetWindow({ ...widget, locked: next });
                    }}
                  >
                    <Lock size={12} />
                    Lock
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
