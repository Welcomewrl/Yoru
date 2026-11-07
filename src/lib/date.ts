/**
 * Date helpers for the content layer.
 *
 * Post frontmatter dates are date-only values (`pubDate: 2025-03-02`); they are
 * always interpreted as UTC so the rendered date never shifts by one day
 * depending on the build machine's timezone. Formatting goes through
 * `Intl.DateTimeFormat` with `siteConfig.site.lang`, so a site switched to
 * `en-US` prints English dates without touching any component.
 *
 * Every function is pure: it takes a value and returns a new value, with the
 * only module state being an internal `Intl` formatter cache (invisible to
 * callers and safe to share across pages).
 */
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

/**
 * Parse an ISO date and return the instant as a `Date` at UTC.
 *
 * - `YYYY-MM-DD` → 00:00:00 UTC of that day (never local midnight).
 * - `YYYY-MM-DDTHH:mm[:ss[.SSS]]` without a zone → treated as UTC.
 * - Strings with `Z` or an offset keep their explicit instant.
 * - `Date` input is copied so callers cannot mutate the collection cache.
 *
 * @throws Error when the value cannot be parsed.
 */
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

/**
 * Format a post date with the site language.
 *
 * @param value ISO string or `Date`.
 * @param style `full` | `long` (default) | `medium` | `short`.
 * @param timeZone IANA zone used for display; defaults to `UTC` so the day part
 * matches the authored date on every machine.
 */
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
