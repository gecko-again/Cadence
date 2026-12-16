import { BrowserWindow, screen } from 'electron';
import type { CadenceState, WidgetConfig, WidgetSize } from '../shared/cadence';

const WIDGET_DIMENSIONS: Record<WidgetSize, { width: number; height: number }> = {
  small: { width: 212, height: 212 },
  medium: { width: 424, height: 212 },
  large: { width: 424, height: 424 },
};

export interface WidgetManagerOptions {
  preloadPath: string;
  devServerUrl?: string;
  prodHtmlPath: string;
  onWidgetMoved: (widgetId: string, x: number, y: number) => void;
  onWidgetClosed: (widgetId: string) => void;
}

/**
 * Manages transparent, frameless floating desktop widget windows on Windows.
 */
export class WidgetManager {
  private readonly windows = new Map<string, BrowserWindow>();
  private readonly opts: WidgetManagerOptions;

  constructor(opts: WidgetManagerOptions) {
    this.opts = opts;
  }

  public syncWithState(state: CadenceState): void {
    const visibleIds = new Set(
      state.widgets.filter((w) => w.visible).map((w) => w.id),
    );

    // Close widgets that are no longer visible or were deleted.
    for (const [id, win] of this.windows.entries()) {
      if (!visibleIds.has(id) && !win.isDestroyed()) {
        win.close();
      }
    }

    // Open or update visible widgets.
    state.widgets.forEach((widget, index) => {
      if (!widget.visible) return;
      const existing = this.windows.get(widget.id);
      if (existing && !existing.isDestroyed()) {
        this.applyWindowProperties(existing, widget);
      } else {
        this.createWidgetWindow(widget, index);
      }
    });
  }

  public openWidget(widget: WidgetConfig): void {
    const existing = this.windows.get(widget.id);
    if (existing && !existing.isDestroyed()) {
      existing.show();
      existing.focus();
      return;
    }
    this.createWidgetWindow(widget, this.windows.size);
  }

  public closeWidget(widgetId: string): void {
    const win = this.windows.get(widgetId);
    if (win && !win.isDestroyed()) {
      win.close();
    }
  }

  public broadcastState(state: CadenceState): void {
    for (const win of this.windows.values()) {
      if (!win.isDestroyed()) {
        win.webContents.send('cadence:state-changed', state);
      }
    }
  }

  public closeAll(): void {
    for (const win of this.windows.values()) {
      if (!win.isDestroyed()) {
        win.destroy();
      }
    }
    this.windows.clear();
  }

  public hasOpenWidgets(): boolean {
    return this.windows.size > 0;
  }

  private createWidgetWindow(widget: WidgetConfig, slotIndex: number): void {
    const dims = WIDGET_DIMENSIONS[widget.size];
    const { x, y } = this.resolveInitialPosition(widget, dims, slotIndex);

    const win = new BrowserWindow({
      width: dims.width,
      height: dims.height,
      x,
      y,
      transparent: true,
      frame: false,
      hasShadow: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: widget.alwaysOnTop,
      movable: !widget.locked,
      backgroundColor: '#00000000',
      show: false,
      webPreferences: {
        preload: this.opts.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    this.windows.set(widget.id, win);

    if (this.opts.devServerUrl) {
      win.loadURL(`${this.opts.devServerUrl}/?widget=${encodeURIComponent(widget.id)}`);
    } else {
      win.loadFile(this.opts.prodHtmlPath, {
        query: { widget: widget.id },
      });
    }

    win.once('ready-to-show', () => {
      if (!win.isDestroyed()) {
        win.showInactive();
      }
    });

    let moveTimer: NodeJS.Timeout | null = null;
    win.on('moved', () => {
      if (moveTimer) clearTimeout(moveTimer);
      moveTimer = setTimeout(() => {
        if (!win.isDestroyed()) {
          const [nextX, nextY] = win.getPosition();
          this.opts.onWidgetMoved(widget.id, nextX, nextY);
        }
      }, 250);
    });

    win.on('closed', () => {
      this.windows.delete(widget.id);
      this.opts.onWidgetClosed(widget.id);
    });
  }

  private applyWindowProperties(win: BrowserWindow, widget: WidgetConfig): void {
    const dims = WIDGET_DIMENSIONS[widget.size];
    const [currW, currH] = win.getSize();
    if (currW !== dims.width || currH !== dims.height) {
      win.setSize(dims.width, dims.height);
    }
    win.setAlwaysOnTop(widget.alwaysOnTop);
    win.setMovable(!widget.locked);
  }

  private resolveInitialPosition(
    widget: WidgetConfig,
    dims: { width: number; height: number },
    slotIndex: number,
  ): { x: number; y: number } {
    const workArea = screen.getPrimaryDisplay().workArea;

    if (typeof widget.x === 'number' && typeof widget.y === 'number') {
      const clampedX = Math.min(
        Math.max(workArea.x, widget.x),
        workArea.x + workArea.width - dims.width,
      );
      const clampedY = Math.min(
        Math.max(workArea.y, widget.y),
        workArea.y + workArea.height - dims.height,
      );
      return { x: clampedX, y: clampedY };
    }

    // Default placement: neatly stacked along the right side of the desktop.
    const margin = 24;
    const x = workArea.x + workArea.width - dims.width - margin;
    const yOffset = (slotIndex % 3) * 224;
    const y = Math.min(
      workArea.y + margin + yOffset,
      workArea.y + workArea.height - dims.height - margin,
    );
    return { x, y };
  }
}
