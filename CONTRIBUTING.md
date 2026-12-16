# Contributing to Cadence

Thank you for helping improve Cadence! Here is a quick guide to how the project is organized so you can jump right in.

## Architecture Overview

1. **`shared/cadence.ts`** — The single source of truth for TypeScript interfaces (`Tracker`, `DailyEntry`, `WidgetConfig`, `CadenceState`, and `CadenceDesktopAPI`).
2. **`electron/`** — Runs in Node/Electron:
   - `main.ts` creates the main frameless window, registers IPC handlers, sets up the Windows System Tray, and binds global shortcuts.
   - `widgetManager.ts` creates transparent, frameless `BrowserWindow` instances for Small, Medium, and Large floating desktop widgets and saves their screen positions.
   - `store.ts` handles atomic read/write persistence to `%APPDATA%` (keeping user data outside the repository).
   - `preload.ts` exposes a safe `window.cadenceAPI` bridge.
3. **`src/`** — React + TypeScript UI shared between the main window and floating widget windows:
   - When launched with `?widget=<id>`, `App.tsx` renders `FloatingWidgetShell` in transparent mode.
   - Date math lives in `src/utils/dates.ts` using `Temporal.PlainDate` so countdowns and training streaks never drift across time zones.

## Submitting Changes

1. Fork the repository and create a feature branch (`git checkout -b feat/my-feature`).
2. Make your changes cleanly without committing personal backup files or `dist/` build artifacts.
3. Verify TypeScript compilation, tests, and production build:
   ```bash
   npm test
   npm run build
   ```
4. Open a Pull Request describing what you added and why.
