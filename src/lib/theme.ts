import type { ThemeMode } from '../config/site.config';

export type { ThemeMode };

/** Concrete theme applied to the document (no 'system' after resolution). */
export type ResolvedMode = 'light' | 'dark';

/** localStorage key holding the visitor's explicit theme choice. */
export const STORAGE_KEY = 'yoru-theme-mode';

/** Attribute written on <html>; tokens.css and theme-init.ts rely on it. */
export const THEME_ATTRIBUTE = 'data-theme';

/**
 * Browser chrome colors for <meta name="theme-color">.
 *
 * meta theme-color accepts only concrete colors (CSS variables cannot be read
 * there), so these mirror --color-bg in src/styles/tokens.css. Keep both in
 * sync when changing the background tokens.
 */
export const THEME_COLOR_META: Record<ResolvedMode, string> = {
  light: '#f3f5f8',
  dark: '#07080b',
};

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Read the stored choice; returns null when absent, invalid or storage is blocked. */
export function getStoredMode(): ThemeMode | null {
  const storage = getStorage();
  if (!storage) {
    return null;
  }
  const stored = storage.getItem(STORAGE_KEY);
  return isThemeMode(stored) ? stored : null;
}

/** Whether the operating system currently prefers a dark color scheme. */
export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Resolve a configured mode ('system' included) to the concrete mode to apply. */
export function resolveMode(mode: ThemeMode, systemPrefersDark: boolean): ResolvedMode {
  if (mode === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  return mode;
}

/** Write the resolved mode to <html> so CSS tokens switch instantly. */
export function applyMode(mode: ResolvedMode, root: HTMLElement = document.documentElement): void {
  root.setAttribute(THEME_ATTRIBUTE, mode);
  root.style.colorScheme = mode;
}

/** Flip light <-> dark (used by the theme toggle island). */
export function toggleMode(current: ResolvedMode): ResolvedMode {
  return current === 'dark' ? 'light' : 'dark';
}
