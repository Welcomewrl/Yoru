import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import UnoCSS from 'unocss/vite';

import siteConfig from './src/config/site.config';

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

export default defineConfig({
  site: siteConfig.site.url,
  integrations,
  vite: {
    plugins: [UnoCSS()],
  },
});
