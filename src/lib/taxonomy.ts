/**
 * Shared taxonomy URL helpers.
 *
 * Tags and categories are addressed by a stable, human-readable slug derived
 * from their display name. CJK characters are kept as-is (browsers encode
 * them), whitespace collapses into dashes, and path-like characters are
 * stripped so a slug is always safe inside a single URL segment.
 *
 * Owned by the captain: the content pipeline (post header) and the page
 * templates (tag/category detail routes) must derive URLs from the same
 * function so links and generated routes never drift apart.
 */

/** Taxonomy kinds that expose a detail route. */
export type TaxonomyKind = 'tag' | 'category';

/** Characters that would break a single URL path segment. */
const UNSAFE_SLUG_CHARS = /[/?#%\\]/g;

/**
 * Convert a display name into a URL-safe slug.
 *
 * @param name Display name from post frontmatter, such as `前端工程` or `AI Tools`.
 * @returns A slug that is stable across builds; never empty.
 */
export function toTaxonomySlug(name: string): string {
  const slug = name
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(UNSAFE_SLUG_CHARS, '')
    .replace(/^[.-]+/, '')
    .replace(/[.-]+$/, '');

  return slug.length > 0 ? slug : 'item';
}

/**
 * Build the absolute path of a taxonomy detail page.
 *
 * @example toTaxonomyPath('tag', '前端') // '/tags/前端/'
 */
export function toTaxonomyPath(kind: TaxonomyKind, name: string): string {
  const base = kind === 'tag' ? 'tags' : 'categories';
  return `/${base}/${toTaxonomySlug(name)}/`;
}
