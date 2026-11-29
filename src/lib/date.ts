// src/lib/date.ts — UTC date parsing and site-language formatting.
import siteConfig from '../config/site.config';

/** Presentation styles accepted by {@link formatDate}. */
export type DateFormatStyle = 'full' | 'long' | 'medium' | 'short';

/** Plain date without time: `YYYY-MM-DD`. */
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Date-time without an explicit zone: `YYYY-MM-DDTHH:mm(:ss(.SSS)?)?`. */
const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/;

/** Intl option sets per presentation style; the timezone is added separately. */
const DATE_STYLE_OPTIONS: Record<DateFormatStyle, Intl.DateTimeFormatOptions> = {
  full: { dateStyle: 'full' },
  long: { dateStyle: 'long' },
  medium: { dateStyle: 'medium' },
  short: { dateStyle: 'short' },
};

/** Formatter cache keyed by language + style + timezone (formatting is expensive). */
const formatterCache = new Map<string, Intl.DateTimeFormat>();

/** Parse an ISO date and return the instant as a `Date` at UTC. */
export function parseISODate(value: string | Date): Date {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error('parseISODate received an invalid Date instance');
    }
    return new Date(value.getTime());
  }

  const dateOnly = DATE_ONLY_PATTERN.exec(value);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    return new Date(Date.UTC(year, month - 1, day));
  }

  const normalized = LOCAL_DATE_TIME_PATTERN.test(value) ? `${value}Z` : value;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`parseISODate cannot parse "${value}" as an ISO date`);
  }
  return parsed;
}

/** Format a date as `YYYY-MM-DD` in UTC (for `<time datetime="…">`). */
export function toISODateString(value: string | Date): string {
  return parseISODate(value).toISOString().slice(0, 10);
}

/** UTC calendar year of a date (used for archive grouping). */
export function getYear(value: string | Date): number {
  return parseISODate(value).getUTCFullYear();
}

function getFormatter(options: Intl.DateTimeFormatOptions, key: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(key);
  if (cached) {
    return cached;
  }
  const formatter = new Intl.DateTimeFormat(siteConfig.site.lang, options);
  formatterCache.set(key, formatter);
  return formatter;
}

/** Format a post date with the site language. */
export function formatDate(
  value: string | Date,
  style: DateFormatStyle = 'long',
  timeZone = 'UTC',
): string {
  const options: Intl.DateTimeFormatOptions = { ...DATE_STYLE_OPTIONS[style], timeZone };
  return getFormatter(options, `${siteConfig.site.lang}|${style}|${timeZone}`).format(
    parseISODate(value),
  );
}

/** Localized year label, e.g. `2025年` (zh-CN) or `2025` (en-US); archives use it. */
export function formatYear(value: string | Date): string {
  const formatter = getFormatter(
    { year: 'numeric', timeZone: 'UTC' },
    `${siteConfig.site.lang}|year|UTC`,
  );
  return formatter.format(parseISODate(value));
}
