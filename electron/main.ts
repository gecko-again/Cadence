import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Tray,
} from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CadenceState, WidgetConfig } from '../shared/cadence';
import { LocalStore } from './store';
import { WidgetManager } from './widgetManager';

const isDevMode = process.argv.includes('--dev') || Boolean(process.env.VITE_DEV_SERVER_URL);
const DEV_SERVER_URL = isDevMode
  ? process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173'
  : undefined;
const PROD_HTML_PATH = path.join(__dirname, '..', '..', 'dist', 'index.html');
const PRELOAD_PATH = path.join(__dirname, 'preload.js');

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let store: LocalStore;
let widgetManager: WidgetManager;
let isQuitting = false;

function createTrayIcon(): Electron.NativeImage {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill="#1C1C1E"/>
      <circle cx="16" cy="16" r="10.5" fill="none" stroke="#FA114F" stroke-width="2.8" stroke-dasharray="52 16" stroke-linecap="round" transform="rotate(-90 16 16)"/>
      <circle cx="16" cy="16" r="6.8" fill="none" stroke="#30D158" stroke-width="2.8" stroke-dasharray="32 12" stroke-linecap="round" transform="rotate(-90 16 16)"/>
      <circle cx="16" cy="16" r="3.1" fill="#32ADE6"/>
    </svg>
  `.trim();
  return nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 940,
    minHeight: 620,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#121215',
    show: false,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (DEV_SERVER_URL) {
    mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(PROD_HTML_PATH);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && widgetManager.hasOpenWidgets()) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showAndFocusMain(section?: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
  }
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    if (section) {
      mainWindow.webContents.send('cadence:navigate-section', section);
    }
  }
}

function broadcastState(state: CadenceState): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('cadence:state-changed', state);
  }
  widgetManager.broadcastState(state);
}

function setupTray(): void {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Cadence — Track Everything');
  const rebuildMenu = () => {
    const anyVisible = store.getState().widgets.some((w) => w.visible);
    const menu = Menu.buildFromTemplate([
      { label: 'Open Cadence', click: () => showAndFocusMain() },
      { label: 'Today’s Notes & Tasks', click: () => showAndFocusMain('notes') },
      { type: 'separator' },
      {
        label: anyVisible ? 'Hide Desktop Widgets' : 'Show Desktop Widgets',
        click: () => toggleAllWidgets(!anyVisible),
      },
      { label: 'Widget Studio', click: () => showAndFocusMain('widgets') },
      { type: 'separator' },
      {
        label: 'Quit Cadence',
        click: () => {
          isQuitting = true;
          widgetManager.closeAll();
          app.quit();
        },
      },
    ]);
    tray?.setContextMenu(menu);
  };

  rebuildMenu();
  tray.on('click', () => showAndFocusMain());
  tray.on('right-click', rebuildMenu);
}

function toggleAllWidgets(visible: boolean): CadenceState {
  const current = store.getState();
  const next: CadenceState = {
    ...current,
    widgets: current.widgets.map((w) => ({ ...w, visible })),
  };
  const saved = store.saveState(next);
  widgetManager.syncWithState(saved);
  broadcastState(saved);
  return saved;
}

function registerIpcHandlers(): void {
  ipcMain.handle('cadence:get-state', () => store.getState());

  ipcMain.handle('cadence:save-state', (_event, nextState: CadenceState) => {
    const saved = store.saveState(nextState);
    widgetManager.syncWithState(saved);
    broadcastState(saved);
    return saved;
  });

  ipcMain.handle('cadence:open-widget', (_event, widgetId: string) => {
    const current = store.getState();
    const next: CadenceState = {
      ...current,
      widgets: current.widgets.map((w) => (w.id === widgetId ? { ...w, visible: true } : w)),
    };
    const saved = store.saveState(next);
    const target = saved.widgets.find((w) => w.id === widgetId);
    if (target) {
      widgetManager.openWidget(target);
    }
    broadcastState(saved);
  });

  ipcMain.handle('cadence:close-widget', (_event, widgetId: string) => {
    const current = store.getState();
    const next: CadenceState = {
      ...current,
      widgets: current.widgets.map((w) => (w.id === widgetId ? { ...w, visible: false } : w)),
    };
    const saved = store.saveState(next);
    widgetManager.closeWidget(widgetId);
    broadcastState(saved);
  });

  ipcMain.handle('cadence:toggle-all-widgets', (_event, visible: boolean) => {
    toggleAllWidgets(visible);
  });

  ipcMain.handle('cadence:update-widget-window', (_event, widget: WidgetConfig) => {
    const current = store.getState();
    const next: CadenceState = {
      ...current,
      widgets: current.widgets.map((w) => (w.id === widget.id ? widget : w)),
    };
    const saved = store.saveState(next);
    widgetManager.syncWithState(saved);
    broadcastState(saved);
  });

  ipcMain.handle('cadence:focus-main-window', (_event, section?: string) => {
    showAndFocusMain(section);
  });

  ipcMain.handle('cadence:window-control', (_event, action: 'minimize' | 'maximize' | 'close') => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (action === 'minimize') mainWindow.minimize();
    else if (action === 'maximize') {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    } else if (action === 'close') {
      mainWindow.close();
    }
  });

  ipcMain.handle('cadence:export-backup', async (_event, jsonText: string) => {
    const result = await dialog.showSaveDialog({
      title: 'Export Cadence Backup',
      defaultPath: `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) return { ok: false };
    fs.writeFileSync(result.filePath, jsonText, 'utf-8');
    return { ok: true, filePath: result.filePath };
  });

  ipcMain.handle('cadence:import-backup', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Cadence Backup',
      properties: ['openFile'],
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return { ok: false };
    try {
      const content = fs.readFileSync(result.filePaths[0], 'utf-8');
      const parsed = JSON.parse(content) as CadenceState;
      if (!parsed || !Array.isArray(parsed.trackers) || typeof parsed.dailyEntries !== 'object') {
        return { ok: false, error: 'This file is not a valid Cadence backup.' };
      }
      const saved = store.saveState(parsed);
      widgetManager.syncWithState(saved);
      broadcastState(saved);
      return { ok: true, data: saved };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to read backup file.' };
    }
  });

  ipcMain.handle('cadence:get-data-path', () => store.getDataFilePath());
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showAndFocusMain();
  });

  app.whenReady().then(() => {
    store = new LocalStore();
    widgetManager = new WidgetManager({
      preloadPath: PRELOAD_PATH,
      devServerUrl: DEV_SERVER_URL,
      prodHtmlPath: PROD_HTML_PATH,
      onWidgetMoved: (widgetId, x, y) => {
        const current = store.getState();
        const next: CadenceState = {
          ...current,
          widgets: current.widgets.map((w) => (w.id === widgetId ? { ...w, x, y } : w)),
        };
        const saved = store.saveState(next);
        broadcastState(saved);
      },
      onWidgetClosed: (widgetId) => {
        if (isQuitting) return;
        const current = store.getState();
        const target = current.widgets.find((w) => w.id === widgetId);
        if (target && target.visible) {
          const next: CadenceState = {
            ...current,
            widgets: current.widgets.map((w) => (w.id === widgetId ? { ...w, visible: false } : w)),
          };
          const saved = store.saveState(next);
          broadcastState(saved);
        }
      },
    });

    registerIpcHandlers();
    createMainWindow();
    setupTray();

    const initialState = store.getState();
    if (initialState.settings.launchWidgetsOnStart) {
      widgetManager.syncWithState(initialState);
    }

    globalShortcut.register('Alt+Shift+Space', () => {
      showAndFocusMain('spotlight');
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && !widgetManager.hasOpenWidgets()) {
      app.quit();
    }
  });
}
