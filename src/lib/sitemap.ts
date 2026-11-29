// src/lib/sitemap.ts — sitemap entry collection and XML serialization.
import siteConfig from '../config/site.config';
import {
  getAllCategories,
  getAllPublishedPosts,
  getAllTags,
  getPostUrl,
  getPublishedPosts,
} from './blog';
import { getPageRoutes } from './pages';
import { toTaxonomySlug } from './taxonomy';

/** One sitemap URL; `lastmod` is emitted for dated content only. */
export interface SitemapEntry {
  url: string;
  lastmod?: string;
}

function absolute(path: string): string {
  return new URL(path, siteConfig.site.url).href;
}

function isoDate(value: Date): string {
  return value.toISOString();
}

/** Every indexable HTML route, deduplicated and sorted for stable output. */
export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const entries = new Map<string, string | undefined>();
  const add = (path: string, lastmod?: string): void => {
    const url = absolute(path);
    if (!entries.has(url)) {
      entries.set(url, lastmod);
    }
  };

  add('/');
  for (const language of siteConfig.i18n.languages.slice(1)) {
    add(`/${language.code}/`);
  }

  const defaultPosts = await getPublishedPosts();
  const perPage = Math.max(1, siteConfig.posts.perPage);
  const totalPages = Math.max(1, Math.ceil(defaultPosts.length / perPage));
  for (let page = 2; page <= totalPages; page += 1) {
    add(`/page/${page}/`);
  }

  for (const route of getPageRoutes()) {
    add(route.path);
  }

  for (const post of await getAllPublishedPosts()) {
    add(getPostUrl(post), isoDate(post.data.updatedDate ?? post.data.pubDate));
  }

  const categories = new Set<string>();
  for (const category of await getAllCategories()) {
    const slug = toTaxonomySlug(category.name);
    if (!categories.has(slug)) {
      categories.add(slug);
      add(`/categories/${slug}/`);
    }
  }

  const tags = new Set<string>();
  for (const tag of await getAllTags()) {
    const slug = toTaxonomySlug(tag.name);
    if (!tags.has(slug)) {
      tags.add(slug);
      add(`/tags/${slug}/`);
    }
  }

  return [...entries.entries()]
    .map(([url, lastmod]) => (lastmod ? { url, lastmod } : { url }))
    .sort((a, b) => a.url.localeCompare(b.url));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** XML body for `sitemap-0.xml`. */
export function toSitemapXml(entries: readonly SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const lastmod = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
    return `<url><loc>${escapeXml(entry.url)}</loc>${lastmod}</url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** XML body for `sitemap-index.xml`. */
export function toSitemapIndexXml(): string {
  const loc = absolute('/sitemap-0.xml');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `<sitemap><loc>${escapeXml(loc)}</loc></sitemap>`,
    '</sitemapindex>',
    '',
  ].join('\n');
}
