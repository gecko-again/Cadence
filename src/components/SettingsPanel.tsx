import { useEffect, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { CadenceState, GlassStyle, ThemePreference } from '../../shared/cadence';

export interface SettingsPanelProps {
  state: CadenceState;
  isElectron: boolean;
  onUpdateSettings: (patch: Partial<CadenceState['settings']>) => void;
  onImportState: (next: CadenceState) => void;
  onResetDemo: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsPanel({
  state,
  isElectron,
  onUpdateSettings,
  onImportState,
  onResetDemo,
  onNotify,
}: SettingsPanelProps) {
  const [dataPath, setDataPath] = useState<string>('Browser localStorage');

  useEffect(() => {
    if (isElectron && window.cadenceAPI) {
      window.cadenceAPI.getDataPath().then(setDataPath);
    }
  }, [isElectron]);

  const toggleRingTracker = (trackerId: string) => {
    const current = state.settings.ringTrackerIds;
    if (current.includes(trackerId)) {
      onUpdateSettings({
        ringTrackerIds: current.filter((id) => id !== trackerId),
      });
    } else if (current.length < 3) {
      onUpdateSettings({ ringTrackerIds: [...current, trackerId] });
    } else {
      onUpdateSettings({ ringTrackerIds: [...current.slice(1), trackerId] });
    }
  };

  const handleExport = async () => {
    const json = JSON.stringify(state, null, 2);
    if (isElectron && window.cadenceAPI) {
      const res = await window.cadenceAPI.exportBackup(json);
      if (res.ok) onNotify('Backup saved successfully.');
      return;
    }

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup downloaded.');
  };

  const handleImportElectron = async () => {
    if (!window.cadenceAPI) return;
    const res = await window.cadenceAPI.importBackup();
    if (res.ok && res.data) {
      onImportState(res.data);
      onNotify('Backup restored.');
    } else if (res.error) {
      onNotify(res.error);
    }
  };

  const handleImportWeb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const parsed = JSON.parse(txt) as CadenceState;
        if (!Array.isArray(parsed.trackers) || typeof parsed.dailyEntries !== 'object') {
          onNotify('That file is not a valid Cadence backup.');
          return;
        }
        onImportState(parsed);
        onNotify('Backup restored.');
      } catch {
        onNotify('Could not read JSON backup file.');
      }
    });
  };

  const ringCandidates = state.trackers.filter(
    (t) => t.kind === 'fitness' || t.kind === 'training' || t.kind === 'focus',
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 760 }}>
      {/* Appearance */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Appearance & Greeting</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            Choose how Cadence adapts to Windows light or dark mode.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 14, fontWeight: 500 }}>Color Scheme</span>
          <div className="segmented">
            {(['system', 'light', 'dark'] as ThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                className="segmented-btn"
                aria-pressed={state.settings.theme === opt}
                onClick={() => onUpdateSettings({ theme: opt })}
              >
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="settings-name" className="field-label">
            Your Name (for the Today greeting)
          </label>
          <input
            id="settings-name"
            type="text"
            className="input"
            placeholder="Optional — e.g., Alex"
            value={state.settings.userName}
            onChange={(e) => onUpdateSettings({ userName: e.target.value })}
          />
        </div>
      </section>

      {/* Activity Rings Selection */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Activity Rings (Max 3)</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            Select which daily goals power your concentric Activity Rings in Today and Widgets.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ringCandidates.map((t) => {
            const active = state.settings.ringTrackerIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                className={active ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ minHeight: 34 }}
                aria-pressed={active}
                onClick={() => toggleRingTracker(t.id)}
              >
                {t.title}
              </button>
            );
          })}
        </div>
      </section>

      {/* Desktop Widget Defaults */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>Desktop Widgets</h2>

        <label className="apple-check-label" style={{ minBlockSize: 36 }}>
          <input
            type="checkbox"
            className="apple-checkbox"
            checked={state.settings.launchWidgetsOnStart}
            onChange={(e) => onUpdateSettings({ launchWidgetsOnStart: e.target.checked })}
          />
          <span style={{ fontSize: 13.5 }}>
            Reopen visible floating desktop widgets automatically when Cadence starts
          </span>
        </label>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <label htmlFor="default-glass" style={{ fontSize: 13.5, fontWeight: 500 }}>
            Default New Widget Material
          </label>
          <select
            id="default-glass"
            className="select"
            style={{ width: 180 }}
            value={state.settings.defaultGlassStyle}
            onChange={(e) => onUpdateSettings({ defaultGlassStyle: e.target.value as GlassStyle })}
          >
            <option value="auto">Auto Frosted</option>
            <option value="dark">Dark Glass</option>
            <option value="light">Light Glass</option>
            <option value="tinted">Tinted Monochrome</option>
          </select>
        </div>
      </section>

      {/* Local Data & Backups */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Data & Privacy (Local-First)</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            Your trackers, training logs, and notes stay safely on your computer—never inside the source code repository.
          </p>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 12,
            background: 'var(--bg-subtle)',
            fontSize: 12.5,
            color: 'var(--text-secondary)',
            wordBreak: 'break-all',
          }}
        >
          <strong>Data file:</strong> {dataPath}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={15} aria-hidden="true" />
            Export Backup (.json)
          </button>

          {isElectron ? (
            <button type="button" className="btn btn-secondary" onClick={handleImportElectron}>
              <Upload size={15} aria-hidden="true" />
              Import Backup
            </button>
          ) : (
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={15} aria-hidden="true" />
              Import Backup
              <input
                type="file"
                accept=".json"
                onChange={handleImportWeb}
                style={{ display: 'none' }}
              />
            </label>
          )}

          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onResetDemo();
              onNotify('Workspace reset to starter examples.');
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset Starter Data
          </button>
        </div>
      </section>
    </div>
  );
}
