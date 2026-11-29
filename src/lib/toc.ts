// src/lib/toc.ts — table of contents built from post headings.
import type { MarkdownHeading } from 'astro';

/** Lowest heading level shown in the TOC. */
export const TOC_MIN_DEPTH = 2;

/** Deepest heading level shown in the TOC. */
export const TOC_MAX_DEPTH = 4;

/** Heading with its nested children. */
export interface TocItem {
  /** Anchor id from the Markdown pipeline. */
  slug: string;
  /** Heading text without inline markup. */
  text: string;
  /** Heading level (2–4). */
  depth: number;
  /** Direct child headings. */
  children: TocItem[];
}

/** Flat entry consumed by the article TOC list. */
export interface TocLink {
  slug: string;
  text: string;
  depth: number;
}

function isTocHeading(heading: MarkdownHeading): boolean {
  return heading.depth >= TOC_MIN_DEPTH && heading.depth <= TOC_MAX_DEPTH;
}

/** Build the nested TOC tree (document order, parents before children). */
export function buildTocTree(headings: readonly MarkdownHeading[]): TocItem[] {
  const roots: TocItem[] = [];
  const stack: TocItem[] = [];

  for (const heading of headings) {
    if (!isTocHeading(heading)) {
      continue;
    }

    const item: TocItem = {
      slug: heading.slug,
      text: heading.text,
      depth: heading.depth,
      children: [],
    };

    while (stack.length > 0 && stack[stack.length - 1].depth >= item.depth) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent) {
      parent.children.push(item);
    } else {
      roots.push(item);
    }
    stack.push(item);
  }

  return roots;
}

/** Flatten a TOC tree back into document order. */
export function flattenTocTree(items: readonly TocItem[]): TocLink[] {
  const links: TocLink[] = [];
  for (const item of items) {
    links.push({ slug: item.slug, text: item.text, depth: item.depth });
    links.push(...flattenTocTree(item.children));
  }
  return links;
}

/** Convenience: headings in, flat TOC links out. */
export function getTocLinks(headings: readonly MarkdownHeading[]): TocLink[] {
  return flattenTocTree(buildTocTree(headings));
}
