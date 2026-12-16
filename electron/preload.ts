import { contextBridge, ipcRenderer } from 'electron';
import type { CadenceDesktopAPI, CadenceState, WidgetConfig } from '../shared/cadence';

const api: CadenceDesktopAPI = {
  isElectron: true,
  platform: process.platform,
  getState: () => ipcRenderer.invoke('cadence:get-state'),
  saveState: (state: CadenceState) => ipcRenderer.invoke('cadence:save-state', state),
  onStateChanged: (callback: (state: CadenceState) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, nextState: CadenceState) => {
      callback(nextState);
    };
    ipcRenderer.on('cadence:state-changed', handler);
    return () => ipcRenderer.removeListener('cadence:state-changed', handler);
  },
  openWidget: (widgetId: string) => ipcRenderer.invoke('cadence:open-widget', widgetId),
  closeWidget: (widgetId: string) => ipcRenderer.invoke('cadence:close-widget', widgetId),
  toggleAllWidgets: (visible: boolean) =>
    ipcRenderer.invoke('cadence:toggle-all-widgets', visible),
  updateWidgetWindow: (widget: WidgetConfig) =>
    ipcRenderer.invoke('cadence:update-widget-window', widget),
  focusMainWindow: (section?: string) =>
    ipcRenderer.invoke('cadence:focus-main-window', section),
  onNavigateSection: (callback: (section: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, section: string) => {
      callback(section);
    };
    ipcRenderer.on('cadence:navigate-section', handler);
    return () => ipcRenderer.removeListener('cadence:navigate-section', handler);
  },
  windowControl: (action) => ipcRenderer.invoke('cadence:window-control', action),
  exportBackup: (jsonText: string) => ipcRenderer.invoke('cadence:export-backup', jsonText),
  importBackup: () => ipcRenderer.invoke('cadence:import-backup'),
  getDataPath: () => ipcRenderer.invoke('cadence:get-data-path'),
};

contextBridge.exposeInMainWorld('cadenceAPI', api);
