# Cadence

An open-source, Apple-style Windows desktop tracker for **fitness goals, event countdowns, training days, and day-to-day notes & checklists** — complete with **interactive floating desktop widgets** in Small, Medium, and Large sizes.

## Features

- **Track Anything**
  - **Fitness Goals:** Steps, hydration, protein, calories, distance, or any custom unit with quick `+` taps and animated Apple-style Activity Rings.
  - **Event Countdowns:** Exact days left until races, exams, trips, or milestones using timezone-safe calendar dates (`Temporal.PlainDate`), progress bars, and preparation checklists.
  - **Training Days:** Weekly workout targets, smart **Rest Days** (so scheduled recovery never breaks your streak), and an interactive 12–18 week consistency heatmap.
  - **Clean Streaks & Focus Timers:** "Days Since" counters and built-in live focus session timers.
- **Day-to-Day Notes & Checklists**
  - Date-by-date to-do list (*Things to Get Done*) and daily notes preserved in history.
  - One-click **Move to Today** carry-over for unfinished tasks from yesterday.
  - Pin important notes, tag your daily mood, and search across all saved days.
- **Floating Desktop Widgets (Small `1×1`, Medium `2×1`, Large `2×2`)**
  - Translucent frosted glass windows that float right on your Windows desktop (`Auto`, `Dark`, `Light`, or `Tinted` monochrome).
  - Interactive straight from your wallpaper: check off daily tasks, jot down notes, log workouts, or increment fitness goals without opening the main window.
  - Remembers screen position, supports **Always on Top** and **Lock Position**, and keeps the Windows taskbar clean via the System Tray icon.
- **Local-First & Privacy-Respecting**
  - All personal data is saved locally in your OS user data directory (`%APPDATA%/cadence-desktop/cadence-data.json`)—never committed to the repository.
  - One-click JSON backup export and import.

## Project Structure

```text
├── electron/          # Windows desktop main process, local JSON store, Tray & floating widget windows
├── shared/            # Shared TypeScript data models used by both Electron and React UI
├── src/
│   ├── components/    # Main UI screens (Today, Trackers, Daily Notes, Widget Studio, Settings)
│   ├── hooks/         # Store synchronization (Electron IPC + browser preview fallback) and theme sync
│   ├── utils/         # Temporal calendar math, streak calculations, and starter templates
│   └── widgets/       # Small, Medium, and Large interactive widget renderers & frosted shells
└── tests/             # Automated unit tests
```

## Getting Started (Development)

### Prerequisites
- [Node.js](https://nodejs.org/) (v20 or newer)

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/cadence.git
cd cadence
npm install
```

> **Note for Windows PowerShell users:** If `npm` is blocked by PowerShell script execution policy, run `npm.cmd install` and `npm.cmd run dev`. If npm skips postinstall scripts and Electron isn't downloaded automatically, run `node node_modules/electron/install.js`.

### Run the Windows Desktop App

```bash
npm run dev       # Development mode with hot reload
npm run start     # Build production bundle and launch desktop app
```

### Preview in a Browser Only

```bash
npm run dev:web
```

### Run Tests & Build Windows Installer

```bash
npm test          # Run unit tests
npm run build     # Type-check and compile both UI and Electron main process
npm run dist      # Package Windows .exe installer and portable build in /release
```

## Keyboard Shortcuts

- `Ctrl + K` — Open Spotlight Quick Capture inside Cadence
- `Alt + Shift + Space` — Global Windows shortcut to summon Cadence Quick Capture

## Contributing

Contributions are warmly welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

## License

[MIT](./LICENSE)
