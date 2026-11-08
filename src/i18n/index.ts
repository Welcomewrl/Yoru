/**
 * Typed UI dictionary: one copy source for the whole site chrome
 * (docs/feature-spec.md §12).
 *
 * - `Lang` is the language of the chrome: `zh-CN` or `en`. It is decided by
 *   `siteConfig.site.lang` and is independent from the language of the
 *   content (article translations are a separate, content-driven concern).
 * - `Dictionary` is derived from the canonical `zh-CN` module (`as const`), so
 *   every translation must provide exactly the same keys: a missing key breaks
 *   `tsc` instead of silently rendering `undefined`.
 * - `t(key, params?)` resolves a dot path in the active dictionary and fills
 *   `{name}` placeholders. The `key` argument is the union of all real paths, so
 *   a typo is a type error too.
 *
 * Usage (build time, Astro frontmatter and React islands alike):
 *
 * ```ts
 * import { t } from '../../i18n';
 *
 * const label = t('home.pagination.prev');
 * const meta = t('taxonomy.categories.meta', { count: 6, posts: 42 });
 * ```
 *
 * Unknown `siteConfig.site.lang` values fall back to `zh-CN` (the default
 * language of the theme) instead of throwing at build time.
 */
import siteConfig from '../config/site.config';

import en from './en';
import zhCN, { type Dictionary } from './zh-CN';
import type { DictionaryKey, InterpolationParams } from './types';

/** UI language of the site chrome; unrelated to the article languages. */
export type Lang = 'zh-CN' | 'en';

/** Every dot path of the dictionary, e.g. `'nav.drawer.open'`. */
export type TranslationKey = DictionaryKey<Dictionary>;

/** Language used when `site.lang` is missing or not one of {@link languages}. */
export const defaultLang: Lang = 'zh-CN';

/** Supported chrome languages, in fallback order. */
export const languages: readonly Lang[] = ['zh-CN', 'en'];

/** All dictionaries, keyed by language (both share the `Dictionary` shape). */
const dictionaries: Record<Lang, Dictionary> = {
  'zh-CN': zhCN,
  en,
};

/** Type guard for a supported chrome language. */
export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && languages.includes(value as Lang);
}

/**
 * Resolve `siteConfig.site.lang` to a supported chrome language.
 *
 * Unknown values (including region variants such as `en-US`, which the theme
 * does not ship) fall back to `zh-CN` rather than failing the build.
 */
export function resolveLang(value: string | null | undefined): Lang {
  return isLang(value) ? value : defaultLang;
}

/** Active chrome language, resolved once from the configuration. */
export const lang: Lang = resolveLang(siteConfig.site.lang);

/** Active dictionary (read-only; use {@link t} to get interpolated copy). */
export const dictionary: Dictionary = dictionaries[lang];

/** Read a dot path from a dictionary without interpolating it. */
function readPath(dict: Dictionary, key: TranslationKey): string | undefined {
  let current: unknown = dict;
  for (const segment of key.split('.')) {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Replace `{name}` placeholders with the matching parameter.
 *
 * Unknown placeholders are left untouched (they usually mean the caller forgot
 * a parameter, and the raw token is easier to spot in QA than an empty string).
 */
function interpolate(template: string, params?: InterpolationParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

/**
 * Translate `key` in the active language.
 *
 * @param key Dot path from the dictionary (`TranslationKey`).
 * @param params Values for `{placeholder}` tokens inside the copy.
 */
export function t(key: TranslationKey, params?: InterpolationParams): string {
  // The zh-CN dictionary is the canonical shape, so it can always answer; the
  // final `key` fallback keeps a runtime mismatch (e.g. a stale built island)
  // visible instead of rendering an empty string.
  const template = readPath(dictionaries[lang], key) ?? readPath(zhCN, key) ?? key;
  return interpolate(template, params);
}

export type { Dictionary, DictionaryKey, InterpolationParams };
export { zhCN, en };
