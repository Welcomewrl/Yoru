// src/pages/sitemap-index.xml.ts — sitemap index referencing the URL set.
import type { APIRoute } from 'astro';

import siteConfig from '../config/site.config';
import { toSitemapIndexXml } from '../lib/sitemap';

export const prerender = true;

export const GET: APIRoute = async () => {
  if (!siteConfig.seo.sitemap) {
    return new Response('Sitemap is disabled by siteConfig.seo.sitemap.', { status: 404 });
  }
  return new Response(toSitemapIndexXml(), {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
};
