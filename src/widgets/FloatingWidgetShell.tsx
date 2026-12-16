import { ExternalLink, Lock, Palette, Pin, Unlock, X } from 'lucide-react';
import type { CadenceState, GlassStyle, WidgetConfig } from '../../shared/cadence';
import { WidgetRenderer, type WidgetActionHandlers } from './WidgetRenderer';

const GLASS_CYCLE: GlassStyle[] = ['auto', 'dark', 'light', 'tinted'];

export function FloatingWidgetShell({
  widget,
  state,
  actions,
  onUpdateWidget,
  onCloseWidget,
}: {
  widget: WidgetConfig;
  state: CadenceState;
  actions: WidgetActionHandlers;
  onUpdateWidget: (patch: Partial<WidgetConfig>) => void;
  onCloseWidget: () => void;
}) {
  const cycleGlass = () => {
    const idx = GLASS_CYCLE.indexOf(widget.glassStyle);
    const next = GLASS_CYCLE[(idx + 1) % GLASS_CYCLE.length];
    const updated: WidgetConfig = { ...widget, glassStyle: next };
    onUpdateWidget({ glassStyle: next });
    window.cadenceAPI?.updateWidgetWindow(updated);
  };

  const toggleTop = () => {
    const next = !widget.alwaysOnTop;
    onUpdateWidget({ alwaysOnTop: next });
    window.cadenceAPI?.updateWidgetWindow({ ...widget, alwaysOnTop: next });
  };

  const toggleLock = () => {
    const next = !widget.locked;
    onUpdateWidget({ locked: next });
    window.cadenceAPI?.updateWidgetWindow({ ...widget, locked: next });
  };

  return (
    <div className="widget-viewport">
      <div className={`widget-card glass-${widget.glassStyle} ${widget.locked ? 'locked' : ''}`}>
        <div className="widget-hover-bar">
          <button
            type="button"
            className="widget-hover-btn"
            aria-label={`Change glass style (current: ${widget.glassStyle})`}
            title={`Style: ${widget.glassStyle}`}
            onClick={cycleGlass}
          >
            <Palette size={12} />
          </button>
          <button
            type="button"
            className="widget-hover-btn"
            aria-label="Keep widget always on top"
            aria-pressed={widget.alwaysOnTop}
            title="Always on top"
            onClick={toggleTop}
          >
            <Pin size={12} />
          </button>
          <button
            type="button"
            className="widget-hover-btn"
            aria-label={widget.locked ? 'Unlock widget position' : 'Lock widget position'}
            aria-pressed={widget.locked}
            title={widget.locked ? 'Unlock position' : 'Lock position'}
            onClick={toggleLock}
          >
            {widget.locked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
          <button
            type="button"
            className="widget-hover-btn"
            aria-label="Open Cadence main window"
            title="Open Cadence"
            onClick={() => actions.onOpenAppSection('widgets')}
          >
            <ExternalLink size={12} />
          </button>
          <button
            type="button"
            className="widget-hover-btn"
            aria-label="Hide floating widget"
            title="Hide widget"
            onClick={onCloseWidget}
          >
            <X size={12} />
          </button>
        </div>

        <WidgetRenderer widget={widget} state={state} actions={actions} />
      </div>
    </div>
  );
}
