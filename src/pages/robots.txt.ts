// src/pages/robots.txt.ts — robots.txt endpoint.
import siteConfig from '../config/site.config';

/** robots.txt is emitted at build time; no runtime dependency is shipped. */
export const prerender = true;

export function GET(): Response {
  const { site, seo } = siteConfig;
  const origin = site.url.replace(/\/+$/, '');
  const lines = ['User-agent: *', 'Allow: /'];

  if (seo.sitemap) {
    lines.push('', `Sitemap: ${origin}/sitemap-index.xml`);
  }

  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
