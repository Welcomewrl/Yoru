/**
 * Build-time search index: `/search-index.json` (docs/feature-spec.md §5).
 *
 * Generated once per build from the published posts only, so the client never
 * queries the content collection and drafts can never leak into search. The
 * payload carries plain text (no HTML) and no body content: matching covers
 * title, tags, category, headings and description.
 */
import type { APIRoute } from 'astro';

import siteConfig from '../config/site.config';
import { getPostUrl, getPublishedPosts } from '../lib/blog';
import { toISODateString } from '../lib/date';
import { extractHeadings, type SearchIndexEntry } from '../lib/search';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  const entries: SearchIndexEntry[] = posts.map((entry) => ({
    url: getPostUrl(entry),
    title: entry.data.title,
    description: entry.data.description,
    tags: [...entry.data.tags],
    category: entry.data.category ?? null,
    date: toISODateString(entry.data.pubDate),
    headings: extractHeadings(entry.body ?? ''),
    lang: siteConfig.site.lang,
  }));

  return new Response(JSON.stringify(entries), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
};
