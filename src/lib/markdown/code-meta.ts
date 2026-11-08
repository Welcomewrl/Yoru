/**
 * Parser for fenced code block meta (docs/feature-spec.md §1, §13).
 *
 * Supported, order-independent syntax on the fence info string:
 * - `title="src/lib/blog.ts"` (or `title=src/lib/blog.ts`) — file name label;
 * - `{1,4-6}` — highlighted line ranges, 1-based and inclusive;
 * - `diff` — mark lines that start with `+` / `-` with add/remove colours;
 * - `showLineNumbers` / `noLineNumbers` — force line numbers on/off. Without
 *   either, line numbers follow the viewport: on from 768px up, off below (the
 *   switch is pure CSS, see code-block.css).
 *
 * The parser is a pure function: the same module is used by the Shiki
 * transformer at build time and is independent of the Astro/MDX renderer
 * switch, so a meta string means the same thing in both pipelines.
 */

/** How line numbers are decided for one block. */
export type LineNumberMode = 'auto' | 'on' | 'off';

/** Parsed metadata of one fenced code block. */
export interface CodeMeta {
  /** File name label, or `null` when the fence has no `title=`. */
  title: string | null;
  /** Highlighted line numbers, sorted and unique (1-based). */
  highlightedLines: number[];
  /** Whether `+`/`-` lines should be tinted as a diff. */
  diff: boolean;
  /** Line-number mode; `auto` follows the viewport width. */
  lineNumbers: LineNumberMode;
}

/** `title="…"`, `title='…'` or a bare `title=…` token. */
const TITLE_PATTERN = /\btitle=(?:"([^"]*)"|'([^']*)'|(\S+))/;

/** `{1,4-6}` line-range group. */
const RANGE_GROUP_PATTERN = /\{([\d,\s-]+)\}/;

/** A single `N` or `N-M` range token. */
const RANGE_TOKEN_PATTERN = /^(\d+)(?:-(\d+))?$/;

/** Guards against absurd ranges like `{1-1000000}` in hand-written content. */
const MAX_HIGHLIGHT_LINES = 2000;

function parseLineRanges(group: string): number[] {
  const lines = new Set<number>();
  let budget = MAX_HIGHLIGHT_LINES;

  for (const token of group.split(',')) {
    const match = RANGE_TOKEN_PATTERN.exec(token.trim());
    if (!match) {
      continue;
    }
    const start = Number.parseInt(match[1], 10);
    const end = match[2] === undefined ? start : Number.parseInt(match[2], 10);
    const from = Math.min(start, end);
    const to = Math.max(start, end);

    for (let line = from; line <= to && budget > 0; line += 1) {
      if (line >= 1) {
        lines.add(line);
        budget -= 1;
      }
    }
  }

  return [...lines].sort((a, b) => a - b);
}

/**
 * Parse a fence meta string.
 *
 * @param meta Raw info string after the language (may be undefined).
 */
export function parseCodeMeta(meta: string | null | undefined): CodeMeta {
  let rest = (meta ?? '').trim();

  const titleMatch = TITLE_PATTERN.exec(rest);
  const title = titleMatch ? (titleMatch[1] ?? titleMatch[2] ?? titleMatch[3] ?? '') : null;
  if (titleMatch) {
    rest = rest.replace(titleMatch[0], ' ');
  }

  const rangeMatch = RANGE_GROUP_PATTERN.exec(rest);
  const highlightedLines = rangeMatch ? parseLineRanges(rangeMatch[1]) : [];
  if (rangeMatch) {
    rest = rest.replace(rangeMatch[0], ' ');
  }

  const flags = rest.toLowerCase();
  const diff = /\bdiff\b/.test(flags);
  // `noLineNumbers` wins when both tokens are present (explicit off).
  const lineNumbers: LineNumberMode = /\bno-?line-?numbers\b/.test(flags)
    ? 'off'
    : /\bshow-?line-?numbers\b/.test(flags)
      ? 'on'
      : 'auto';

  return {
    title: title && title.length > 0 ? title : null,
    highlightedLines,
    diff,
    lineNumbers,
  };
}

/** Whether a 1-based line number is highlighted. */
export function isHighlightedLine(meta: CodeMeta, line: number): boolean {
  return meta.highlightedLines.includes(line);
}
