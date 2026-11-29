// src/pages/sitemap-0.xml.ts — generated sitemap entries.
import type { APIRoute } from 'astro';

import siteConfig from '../config/site.config';
import { getSitemapEntries, toSitemapXml } from '../lib/sitemap';

export const prerender = true;

export const GET: APIRoute = async () => {
  if (!siteConfig.seo.sitemap) {
    return new Response('Sitemap is disabled by siteConfig.seo.sitemap.', { status: 404 });
  }
  return new Response(toSitemapXml(await getSitemapEntries()), {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
};
