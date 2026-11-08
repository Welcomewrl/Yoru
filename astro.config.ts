import { rm } from 'node:fs/promises';

import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import UnoCSS from 'unocss/vite';

import siteConfig from './src/config/site.config';

/**
 * Static endpoints are always emitted, so a disabled RSS feed still produces
 * dist/rss.xml. This hook removes it after the build when siteConfig.seo.feed is
 * false, keeping `seo.feed` an honest build-time switch.
 */
const feedGuard: AstroIntegration = {
  name: 'yoru-feed-guard',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (!siteConfig.seo.feed) {
        await rm(new URL('rss.xml', dir), { force: true });
      }
    },
  },
};

/**
 * Astro config is driven by src/config/site.config.ts:
 * - `site` is the deployment origin used for canonical/OG URLs;
 * - the MDX integration is only enabled when markdown.renderer === 'mdx';
 * - UnoCSS replaces Tailwind as the only styling engine.
 */
const integrations: AstroIntegration[] = [react()];

if (siteConfig.markdown.renderer === 'mdx') {
  integrations.push(mdx());
}

if (siteConfig.seo.sitemap) {
  integrations.push(
    sitemap({
      // Only HTML routes are collected, but error pages and machine-readable
      // endpoints are excluded explicitly so the sitemap stays human-page only.
      filter: (page: string): boolean => !/\/(?:404|search-index\.json|rss\.xml|robots\.txt)\/?$/.test(page),
    }),
  );
}

if (!siteConfig.seo.feed) {
  integrations.push(feedGuard);
}


export default defineConfig({
  site: siteConfig.site.url,
  integrations,
  vite: {
    plugins: [UnoCSS()],
  },
});
