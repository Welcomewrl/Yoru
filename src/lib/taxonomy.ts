// src/lib/taxonomy.ts — shared taxonomy URL helpers.

/** Taxonomy kinds that expose a detail route. */
export type TaxonomyKind = 'tag' | 'category';

/** Characters that would break a single URL path segment. */
const UNSAFE_SLUG_CHARS = /[/?#%\\]/g;

/** Convert a display name into a URL-safe slug. */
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

/** Build the absolute path of a taxonomy detail page. */
export function toTaxonomyPath(kind: TaxonomyKind, name: string): string {
  const base = kind === 'tag' ? 'tags' : 'categories';
  return `/${base}/${toTaxonomySlug(name)}/`;
}
