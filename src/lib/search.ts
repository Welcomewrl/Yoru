/**
 * Pure search layer for the static site index (docs/feature-spec.md §5).
 *
 * Nothing here touches the network or the DOM: the build-time endpoint
 * (src/pages/search-index.json.ts) uses `extractHeadings`, the client island
 * uses `parseSearchIndex` / `searchIndex`, and both share the same tokenising,
 * scoring and highlighting rules so results never disagree between the two.
 *
 * Matching contract:
 * - the query is NFKC-normalised + lowercased, split on whitespace;
 * - every token must match at least one field (multi-word AND);
 * - a token matches a field when the field text contains it, which gives CJK
 *   substring matching for free;
 * - each matching field contributes its weight once per token
 *   (title 5 / tags 3 / headings 2 / description 1);
 * - ties are broken by publication date, newest first;
 * - at most `MAX_SEARCH_HITS` hits are returned.
 */

/** One entry of `/search-index.json`. */
export interface SearchIndexEntry {
  /** Root-relative post URL. */
  url: string;
  title: string;
  description: string;
  tags: string[];
  category: string | null;
  /** Publication date as `YYYY-MM-DD` (UTC), compared as a string. */
  date: string;
  /** Plain-text h2/h3 headings. */
  headings: string[];
  /** Site language at build time (`siteConfig.site.lang`). */
  lang: string;
}

/** Fields that take part in scoring. */
export type SearchField = 'title' | 'tags' | 'headings' | 'description';

/** One rendered piece of a highlighted string; never innerHTML. */
export interface SearchHighlightSegment {
  text: string;
  match: boolean;
}

/** A ranked search result, ready to render. */
export interface SearchHit {
  url: string;
  title: string;
  date: string;
  category: string | null;
  tags: string[];
  score: number;
  /** Fields that matched at least one token. */
  matchedFields: SearchField[];
  titleSegments: SearchHighlightSegment[];
  snippetSegments: SearchHighlightSegment[];
}

/** Field weights (feature-spec §5 / §13). */
export const SEARCH_WEIGHTS: Record<SearchField, number> = {
  title: 5,
  tags: 3,
  headings: 2,
  description: 1,
};

/** Hard cap on the number of rendered results. */
export const MAX_SEARCH_HITS = 12;

/** Longest snippet shown under a result title. */
const SNIPPET_MAX_LENGTH = 140;

/** NFKC + lowercase + collapsed whitespace (the query side only). */
export function normalizeQuery(input: string): string {
  return input.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Unique query tokens; an empty query yields no tokens. */
export function tokenize(query: string): string[] {
  const normalized = normalizeQuery(query);
  if (normalized.length === 0) {
    return [];
  }
  return [...new Set(normalized.split(' ').filter((token) => token.length > 0))];
}

/** Remove inline Markdown from a heading, leaving plain text. */
function stripInlineMarkdown(value: string): string {
  return value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/[*_~]/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const HEADING_PATTERN = /^#{2,3}\s+(.+?)\s*#*\s*$/;
const FENCE_PATTERN = /^\s*(?:```|~~~)/;

/**
 * Extract plain-text h2/h3 headings from a raw Markdown body.
 * Fenced code blocks are skipped so `# comments` inside code never match.
 */
export function extractHeadings(markdown: string): string[] {
  const headings: string[] = [];
  let insideFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (FENCE_PATTERN.test(line)) {
      insideFence = !insideFence;
      continue;
    }
    if (insideFence) {
      continue;
    }
    const match = HEADING_PATTERN.exec(line);
    if (!match) {
      continue;
    }
    const text = stripInlineMarkdown(match[1]);
    if (text.length > 0) {
      headings.push(text);
    }
  }

  return headings;
}

/**
 * Validate and narrow a decoded `/search-index.json` payload.
 * Invalid entries are dropped instead of crashing the island.
 */
export function parseSearchIndex(data: unknown): SearchIndexEntry[] {
  if (!Array.isArray(data)) {
    return [];
  }

  const entries: SearchIndexEntry[] = [];
  for (const item of data) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const record = item as Record<string, unknown>;
    if (typeof record.url !== 'string' || typeof record.title !== 'string') {
      continue;
    }
    const tags = Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === 'string')
      : [];
    const headings = Array.isArray(record.headings)
      ? record.headings.filter((heading): heading is string => typeof heading === 'string')
      : [];
    entries.push({
      url: record.url,
      title: record.title,
      description: typeof record.description === 'string' ? record.description : '',
      tags,
      category: typeof record.category === 'string' ? record.category : null,
      date: typeof record.date === 'string' ? record.date : '',
      headings,
      lang: typeof record.lang === 'string' ? record.lang : '',
    });
  }
  return entries;
}

interface EntryScore {
  score: number;
  matchedFields: SearchField[];
}

function scoreEntry(entry: SearchIndexEntry, tokens: readonly string[]): EntryScore | null {
  const title = entry.title.toLowerCase();
  const description = entry.description.toLowerCase();
  const tags = entry.tags.map((tag) => tag.toLowerCase());
  const headings = entry.headings.map((heading) => heading.toLowerCase());

  let score = 0;
  const matchedFields = new Set<SearchField>();

  for (const token of tokens) {
    let tokenMatched = false;
    if (title.includes(token)) {
      score += SEARCH_WEIGHTS.title;
      matchedFields.add('title');
      tokenMatched = true;
    }
    if (tags.some((tag) => tag.includes(token))) {
      score += SEARCH_WEIGHTS.tags;
      matchedFields.add('tags');
      tokenMatched = true;
    }
    if (headings.some((heading) => heading.includes(token))) {
      score += SEARCH_WEIGHTS.headings;
      matchedFields.add('headings');
      tokenMatched = true;
    }
    if (description.includes(token)) {
      score += SEARCH_WEIGHTS.description;
      matchedFields.add('description');
      tokenMatched = true;
    }
    if (!tokenMatched) {
      // Multi-word AND: every token has to match somewhere.
      return null;
    }
  }

  return { score, matchedFields: [...matchedFields] };
}

/** Split `text` into matched / unmatched segments for all tokens. */
export function highlightSegments(text: string, tokens: readonly string[]): SearchHighlightSegment[] {
  if (text.length === 0) {
    return [];
  }
  const lower = text.toLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];

  for (const token of tokens) {
    let index = lower.indexOf(token);
    while (index !== -1) {
      ranges.push({ start: index, end: index + token.length });
      index = lower.indexOf(token, index + token.length);
    }
  }

  if (ranges.length === 0) {
    return [{ text, match: false }];
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const segments: SearchHighlightSegment[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) {
      continue;
    }
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), match: false });
    }
    segments.push({ text: text.slice(range.start, range.end), match: true });
    cursor = range.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }
  return segments;
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max).trimEnd()}…`;
}

/** Prefer a matching heading, then the description, then the first heading. */
function pickSnippet(entry: SearchIndexEntry, tokens: readonly string[]): string {
  const matchingHeading = entry.headings.find((heading) => {
    const lower = heading.toLowerCase();
    return tokens.some((token) => lower.includes(token));
  });
  if (matchingHeading) {
    return truncate(matchingHeading, SNIPPET_MAX_LENGTH);
  }
  if (entry.description.length > 0) {
    return truncate(entry.description, SNIPPET_MAX_LENGTH);
  }
  return entry.headings.length > 0 ? truncate(entry.headings[0], SNIPPET_MAX_LENGTH) : '';
}

/**
 * Rank the index against a query.
 * Returns at most `MAX_SEARCH_HITS` hits, ordered by score and then date.
 */
export function searchIndex(
  entries: readonly SearchIndexEntry[],
  query: string,
): SearchHit[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return [];
  }

  const hits: SearchHit[] = [];
  for (const entry of entries) {
    const scored = scoreEntry(entry, tokens);
    if (!scored) {
      continue;
    }
    hits.push({
      url: entry.url,
      title: entry.title,
      date: entry.date,
      category: entry.category,
      tags: entry.tags,
      score: scored.score,
      matchedFields: scored.matchedFields,
      titleSegments: highlightSegments(entry.title, tokens),
      snippetSegments: highlightSegments(pickSnippet(entry, tokens), tokens),
    });
  }

  hits.sort((a, b) => b.score - a.score || b.date.localeCompare(a.date));
  return hits.slice(0, MAX_SEARCH_HITS);
}
