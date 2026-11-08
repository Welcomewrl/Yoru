/**
 * View model for the archive template (docs/design-language.md §11.1).
 *
 * `getArchiveGroups()` in src/lib/blog.ts groups posts by year; an archive needs
 * one more level (months) plus the row shape (day + title + machine-readable
 * date). That derivation lives here — pure, typed, no JSX — so the template and
 * the year section stay presentational and small.
 *
 * Months come from the UTC date on purpose: post dates are authored as
 * `YYYY-MM-DD`, so reading them in the build machine's timezone could shift a
 * post into the previous month.
 */
import { getPostUrl, type ArchiveGroup, type PostEntry } from '../../lib/blog';
import { parseISODate, toISODateString } from '../../lib/date';

/** One clickable row of a month group. */
export interface ArchiveEntry {
  title: string;
  /** Root-relative article URL. */
  url: string;
  /** `YYYY-MM-DD`, for `<time datetime>`. */
  isoDate: string;
  /** Zero-padded day of month (`06`); the month label carries the rest. */
  day: string;
}

/** All posts of one calendar month, newest first. */
export interface ArchiveMonth {
  /** UTC month number, 1–12. */
  month: number;
  /** Zero-padded month label (`04`). */
  label: string;
  entries: ArchiveEntry[];
}

/** One year: the mono rail label plus its month groups. */
export interface ArchiveYear {
  /** UTC calendar year. */
  year: number;
  /** Localized year label (`2025年`). */
  label: string;
  count: number;
  months: ArchiveMonth[];
}

function toEntry(post: PostEntry): ArchiveEntry {
  const date = parseISODate(post.data.pubDate);
  return {
    title: post.data.title,
    url: getPostUrl(post),
    isoDate: toISODateString(date),
    day: String(date.getUTCDate()).padStart(2, '0'),
  };
}

function toMonths(posts: PostEntry[]): ArchiveMonth[] {
  const buckets = new Map<number, PostEntry[]>();
  for (const post of posts) {
    const month = parseISODate(post.data.pubDate).getUTCMonth() + 1;
    const bucket = buckets.get(month);
    if (bucket) {
      bucket.push(post);
    } else {
      buckets.set(month, [post]);
    }
  }

  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([month, monthPosts]) => ({
      month,
      label: String(month).padStart(2, '0'),
      entries: monthPosts.map(toEntry),
    }));
}

/** Year groups from the content layer → the archive's two-level tree. */
export function toArchiveTree(groups: ArchiveGroup[]): ArchiveYear[] {
  return groups.map((group) => ({
    year: group.year,
    label: group.label,
    count: group.posts.length,
    months: toMonths(group.posts),
  }));
}
