// src/i18n/index.ts — typed UI dictionary and translation helper.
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

/** Resolve `siteConfig.site.lang` to a supported chrome language. */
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

/** Replace `{name}` placeholders with the matching parameter. */
function interpolate(template: string, params?: InterpolationParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

/** Translate `key` in the active language. */
export function t(key: TranslationKey, params?: InterpolationParams): string {
  const template = readPath(dictionaries[lang], key) ?? readPath(zhCN, key) ?? key;
  return interpolate(template, params);
}

export type { Dictionary, DictionaryKey, InterpolationParams };
export { zhCN, en };
