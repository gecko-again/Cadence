import { app } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CadenceState } from '../shared/cadence';
import { createStarterState } from '../shared/starterState';

export class LocalStore {
  private readonly filePath: string;
  private state: CadenceState;

  constructor() {
    const userDataDir = app.getPath('userData');
    this.filePath = path.join(userDataDir, 'cadence-data.json');
    this.state = this.loadFromDisk();
  }

  public getDataFilePath(): string {
    return this.filePath;
  }

  public getState(): CadenceState {
    return this.state;
  }

  public saveState(next: CadenceState): CadenceState {
    this.state = this.normalizeState(next);
    this.writeAtomically(this.state);
    return this.state;
  }

  private loadFromDisk(): CadenceState {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<CadenceState>;
        return this.normalizeState(parsed);
      }
    } catch {
      // Fall back to clean defaults if the local file is unreadable or corrupt.
    }

    const initial = createStarterState();
    this.writeAtomically(initial);
    return initial;
  }

  private normalizeState(input: Partial<CadenceState>): CadenceState {
    const fallback = createStarterState();
    return {
      version: 1,
      trackers: Array.isArray(input.trackers) ? input.trackers : fallback.trackers,
      dailyEntries:
        input.dailyEntries && typeof input.dailyEntries === 'object'
          ? input.dailyEntries
          : fallback.dailyEntries,
      widgets: Array.isArray(input.widgets) ? input.widgets : fallback.widgets,
      settings: {
        ...fallback.settings,
        ...(input.settings ?? {}),
      },
    };
  }

  private writeAtomically(data: CadenceState): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, this.filePath);
  }
}
