// src/pages/rss.xml.ts — RSS feed endpoint.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';

import siteConfig from '../config/site.config';
import { getPostUrl, getPublishedPosts } from '../lib/blog';

/** The feed is generated at build time; no runtime dependency is shipped. */
export const prerender = true;

export async function GET(context: APIContext): Promise<Response> {
  const { site, seo } = siteConfig;

  if (!seo.feed) {
    return new Response('RSS feed is disabled by siteConfig.seo.feed.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const posts = (await getPublishedPosts()).slice(0, seo.feedMaxItems);
  const feedUrl = new URL('/rss.xml', site.url).href;

  return rss({
    title: site.title,
    description: site.description,
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: getPostUrl(post),
      categories: [...post.data.tags],
      author: site.author.name,
    })),
    customData: [
      `<language>${site.lang}</language>`,
      `<link>${new URL('/', site.url).href}</link>`,
      `<link href="${feedUrl}" rel="self" type="application/rss+xml"/>`,
    ].join(''),
  });
}
