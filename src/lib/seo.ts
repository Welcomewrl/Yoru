// src/lib/seo.ts — JSON-LD builders for articles, template pages and breadcrumbs.
import siteConfig from '../config/site.config';
import type { PostSummary } from './blog';

type JsonLdNode = Record<string, unknown>;

/** Absolute URL for a site-relative path. */
export function toAbsoluteUrl(path: string): string {
  return new URL(path, siteConfig.site.url).href;
}

/** Article entity for a post page. */
export function buildArticleJsonLd(summary: PostSummary, lang: string): JsonLdNode {
  const url = toAbsoluteUrl(summary.url);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: summary.title,
    description: summary.description,
    datePublished: summary.pubDate.toISOString(),
    dateModified: (summary.updatedDate ?? summary.pubDate).toISOString(),
    author: { '@type': 'Person', name: siteConfig.site.author.name },
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(summary.cover ? { image: toAbsoluteUrl(summary.cover) } : {}),
    inLanguage: lang,
  };
}

/** WebPage entity for a template page. */
export function buildWebPageJsonLd(title: string, description: string, path: string, lang: string): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: toAbsoluteUrl(path),
    inLanguage: lang,
  };
}

/** BreadcrumbList; the last entry may omit `url`. */
export function buildBreadcrumbJsonLd(items: Array<{ name: string; url?: string }>): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: toAbsoluteUrl(item.url) } : {}),
    })),
  };
}
