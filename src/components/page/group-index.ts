/**
 * Initial-letter grouping for the taxonomy overview pages
 * (docs/feature-spec.md §9: 总览分组锚点).
 *
 * A group key is the first meaningful character of the name: an upper-cased
 * latin letter, the first CJK/kana/hangul character, or `#` when the name is
 * empty, numeric or starts with punctuation. Groups are ordered A–Z first and
 * `#` last so the index strip stays predictable in both languages.
 *
 * Pure and typed: the templates only render what this module returns.
 */
import siteConfig from '../../config/site.config';

/** Fallback bucket for names without a letter initial. */
export const FALLBACK_GROUP = '#';

const LATIN_LETTER = /^[A-Z]$/;
const CJK_OR_KANA =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/u;

const collator = new Intl.Collator(siteConfig.site.lang);

/** First meaningful character of a display name, as a group key. */
export function initialOf(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return FALLBACK_GROUP;
  }
  const first = String.fromCodePoint(trimmed.codePointAt(0) ?? 0).normalize('NFKC');
  const upper = first.toUpperCase();
  if (LATIN_LETTER.test(upper)) {
    return upper;
  }
  if (CJK_OR_KANA.test(first)) {
    return first;
  }
  return FALLBACK_GROUP;
}

/** DOM id for a group container; the anchor strip links to it. */
export function groupAnchorId(key: string): string {
  return `group-${key === FALLBACK_GROUP ? 'symbol' : key}`;
}

/** Items of one group, plus the metadata the index strip needs. */
export interface NameGroup<T> {
  /** Group key shown in the index (`A`, `工`, `#`). */
  key: string;
  /** DOM id of the group section. */
  id: string;
  items: T[];
  /** Total item count (rendered next to the key when useful). */
  count: number;
}

/**
 * Group items by the initial of `getName(item)`.
 * Groups are sorted A–Z by collation with `#` last; items keep their input order.
 */
export function groupByInitial<T>(
  items: readonly T[],
  getName: (item: T) => string,
): NameGroup<T>[] {
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = initialOf(getName(item));
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => {
      if (a === b) {
        return 0;
      }
      if (a === FALLBACK_GROUP) {
        return 1;
      }
      if (b === FALLBACK_GROUP) {
        return -1;
      }
      return collator.compare(a, b);
    })
    .map(([key, groupItems]) => ({
      key,
      id: groupAnchorId(key),
      items: groupItems,
      count: groupItems.length,
    }));
}
