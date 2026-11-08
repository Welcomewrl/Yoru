import { useCallback, useSyncExternalStore } from 'react';
import type { ReactElement } from 'react';

import {
  STORAGE_KEY,
  THEME_ATTRIBUTE,
  applyMode,
  getStoredMode,
  resolveMode,
  toggleMode,
} from '../../lib/theme';
import type { ResolvedMode } from '../../lib/theme';
import { syncThemeColorMeta } from '../../lib/theme-init';

/**
 * ThemeToggle: light/dark switch (React island, hydrated by the navbar).
 *
 * State source of truth is the `data-theme` attribute on <html>, which
 * src/lib/theme-init.ts paints before first paint. The island reads it through
 * `useSyncExternalStore` instead of local state, so:
 * - the server and hydration render stay consistent (server snapshot = light);
 * - two mounted instances (navbar + drawer) never disagree.
 *
 * Toggling applies the mode, persists the explicit choice through
 * src/lib/theme.ts (STORAGE_KEY) and updates <meta name="theme-color">.
 * While no explicit choice is stored, OS colour-scheme changes are followed.
 *
 * Styling: `.theme-toggle` and the 200ms background/color theme crossfade live
 * in src/components/common/chrome.css, loaded once by the navbar.
 */
const THEME_CHANGE_EVENT = 'yoru:themechange';

/** Current mode as painted on the document (never called on the server). */
function readMode(): ResolvedMode {
  return document.documentElement.getAttribute(THEME_ATTRIBUTE) === 'dark' ? 'dark' : 'light';
}

/** Hydration baseline: the value the static HTML was rendered with. */
function readServerMode(): ResolvedMode {
  return 'light';
}

/** Apply a mode, optionally remember it as the visitor's explicit choice. */
function commitMode(mode: ResolvedMode, persist: boolean): void {
  applyMode(mode);
  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage can be blocked (private mode); the applied mode still counts.
    }
  }
  syncThemeColorMeta(mode);
  document.dispatchEvent(new CustomEvent<ResolvedMode>(THEME_CHANGE_EVENT, { detail: mode }));
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = (): void => {
    if (getStoredMode()) {
      return;
    }
    commitMode(resolveMode('system', media.matches), false);
  };
  document.addEventListener(THEME_CHANGE_EVENT, onChange);
  media.addEventListener('change', onSystemChange);
  return () => {
    document.removeEventListener(THEME_CHANGE_EVENT, onChange);
    media.removeEventListener('change', onSystemChange);
  };
}

function SunIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <circle cx="10" cy="10" r="3.6" />
      <path d="M10 2.2v1.8M10 16v1.8M2.2 10H4M16 10h1.8M4.5 4.5l1.3 1.3M14.2 14.2l1.3 1.3M15.5 4.5l-1.3 1.3M5.8 14.2l-1.3 1.3" />
    </svg>
  );
}

function MoonIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15.6 12.4A6.4 6.4 0 0 1 7.6 4.4a6.4 6.4 0 1 0 8 8Z" />
    </svg>
  );
}

export default function ThemeToggle(): ReactElement {
  const mode = useSyncExternalStore(subscribe, readMode, readServerMode);
  const isDark = mode === 'dark';
  const onToggle = useCallback((): void => {
    commitMode(toggleMode(readMode()), true);
  }, []);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={isDark}
      aria-label="切换明暗主题"
      title={isDark ? '切换到浅色模式' : '切换到深色模式'}
      data-dark={isDark ? 'true' : undefined}
      data-acrylic data-magnet-depth="2"
      onClick={onToggle}
    >
      {/* Both glyphs stay mounted so the switch can crossfade and rotate (§12). */}
      <span className="theme-toggle-icons" aria-hidden="true">
        <span className="theme-toggle-icon theme-toggle-icon--sun">
          <SunIcon />
        </span>
        <span className="theme-toggle-icon theme-toggle-icon--moon">
          <MoonIcon />
        </span>
      </span>
    </button>
  );
}
