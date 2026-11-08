import { STORAGE_KEY, THEME_ATTRIBUTE, THEME_COLOR_META, type ResolvedMode, type ThemeMode } from './theme';

/** Options for the blocking theme bootstrap script. */
export interface ThemeInitOptions {
  /** Default mode from siteConfig.theme.defaultMode. */
  defaultMode: ThemeMode;
  /** Browser chrome colors per resolved mode; defaults to THEME_COLOR_META. */
  colors?: Record<ResolvedMode, string>;
}

/** Resolve the current page background from CSS, falling back to static colors. */
function resolveThemeColor(mode: ResolvedMode, colors: Record<ResolvedMode, string>): string {
  if (typeof document === 'undefined') {
    return colors[mode];
  }
  const computed = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim();
  return computed || colors[mode];
}

/**
 * Keep <meta name="theme-color"> in sync with the resolved theme.
 *
 * The document is rendered with two metas: one without media (current theme)
 * and one `media="(prefers-color-scheme: dark)"` as the no-JS fallback. Once JS
 * knows the real theme, the first meta gets the live `--color-bg` and the media
 * attributes are dropped so the address bar matches the page without flashing.
 */
export function syncThemeColorMeta(
  mode: ResolvedMode,
  colors: Record<ResolvedMode, string> = THEME_COLOR_META,
): void {
  if (typeof document === 'undefined') {
    return;
  }
  const color = resolveThemeColor(mode, colors);
  const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  metas.forEach((meta, index) => {
    meta.removeAttribute('media');
    if (index === 0) {
      meta.setAttribute('content', color);
    } else {
      meta.remove();
    }
  });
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
 * The script also syncs <meta name="theme-color"> from the resolved --color-bg
 * (falling back to the static map before stylesheets are parsed) so the browser
 * chrome matches the active theme even before the theme toggle island hydrates.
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
  var color = '';
  try {
    color = window.getComputedStyle(root).getPropertyValue('--color-bg').trim();
  } catch (error) {}
  if (!color) {
    color = mode === 'dark' ? '${colors.dark}' : '${colors.light}';
  }
  var metas = document.querySelectorAll('meta[name="theme-color"]');
  for (var index = 0; index < metas.length; index++) {
    var meta = metas[index];
    meta.removeAttribute('media');
    if (index === 0) {
      meta.setAttribute('content', color);
    } else if (meta.parentNode) {
      meta.parentNode.removeChild(meta);
    }
  }
})();`;
}
