import { useEffect } from 'react';
import type { ThemePreference } from '../../shared/cadence';

const STORAGE_KEY = 'cadence-color-scheme';

/**
 * Synchronizes theme override with <meta name="color-scheme"> and localStorage,
 * ensuring system preference is respected when theme === 'system'.
 */
export function useTheme(theme: ThemePreference): void {
  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) return;

    if (theme === 'system') {
      meta.setAttribute('content', 'light dark');
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors in restricted contexts.
      }
    } else {
      meta.setAttribute('content', theme);
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Ignore storage errors in restricted contexts.
      }
    }
  }, [theme]);
}
