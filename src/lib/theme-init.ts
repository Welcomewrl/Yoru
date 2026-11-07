import { STORAGE_KEY, THEME_ATTRIBUTE, THEME_COLOR_META, type ResolvedMode, type ThemeMode } from './theme';

/** Options for the blocking theme bootstrap script. */
export interface ThemeInitOptions {
  /** Default mode from siteConfig.theme.defaultMode. */
  defaultMode: ThemeMode;
  /** Browser chrome colors per resolved mode; defaults to THEME_COLOR_META. */
  colors?: Record<ResolvedMode, string>;
}

/**
 * Build the blocking inline script that applies the theme before first paint.
 *
 * Why inline and why here: the SSR/static HTML cannot know localStorage or the
 * OS color scheme, so the attribute must be set by a tiny synchronous script in
 * <head>. Doing it in an external module would run after paint and cause a
 * light -> dark flash. The algorithm mirrors resolveMode() in theme.ts; it is
 * duplicated as plain ES5 on purpose because the script runs without bundling.
 *
 * The script also syncs <meta name="theme-color"> so the browser chrome matches
 * the active theme even before the theme toggle island is hydrated.
 */
export function getThemeInitScript({ defaultMode, colors = THEME_COLOR_META }: ThemeInitOptions): string {
  return `(function () {
  var mode = 'light';
  try {
    var stored = window.localStorage.getItem('${STORAGE_KEY}');
    if (stored === 'light' || stored === 'dark') {
      mode = stored;
    } else {
      var fallback = '${defaultMode}';
      if (fallback === 'light' || fallback === 'dark') {
        mode = fallback;
      } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        mode = 'dark';
      }
    }
  } catch (error) {
    mode = 'light';
  }
  var root = document.documentElement;
  root.setAttribute('${THEME_ATTRIBUTE}', mode);
  root.style.colorScheme = mode;
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', mode === 'dark' ? '${colors.dark}' : '${colors.light}');
  }
})();`;
}
