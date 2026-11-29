// src/pages/search-index.json.ts — build-time search index endpoint.
import type { APIRoute } from 'astro';

import { getAllPublishedPosts, getPostLang, getPostUrl } from '../lib/blog';
import { toISODateString } from '../lib/date';
import { extractHeadings, type SearchIndexEntry } from '../lib/search';

export const GET: APIRoute = async () => {
  const posts = await getAllPublishedPosts();

  const entries: SearchIndexEntry[] = posts.map((entry) => ({
    url: getPostUrl(entry),
    title: entry.data.title,
    description: entry.data.description,
    tags: [...entry.data.tags],
    category: entry.data.category ?? null,
    date: toISODateString(entry.data.pubDate),
    headings: extractHeadings(entry.body ?? ''),
    lang: getPostLang(entry),
  }));

  return new Response(JSON.stringify(entries), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
};
