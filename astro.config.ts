// astro.config.ts — build wiring driven by site config and the Markdown pipeline.
import { rm } from 'node:fs/promises';

import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import UnoCSS from '@unocss/astro';

import siteConfig from './src/config/site.config';
import {
  CODE_THEMES,
  codeMetaTransformer,
  rehypePlugins,
  remarkPlugins,
} from './src/lib/markdown/pipeline';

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

/** Removes static endpoint output when its `seo` switch is off. */
const sitemapGuard: AstroIntegration = {
  name: 'yoru-sitemap-guard',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (!siteConfig.seo.sitemap) {
        await rm(new URL('sitemap-index.xml', dir), { force: true });
        await rm(new URL('sitemap-0.xml', dir), { force: true });
      }
    },
  },
};

/** Integrations: React islands, UnoCSS, and MDX plus endpoint guards. */
const integrations: AstroIntegration[] = [react(), UnoCSS()];

if (siteConfig.markdown.renderer === 'mdx') {
  integrations.push(mdx());
}

if (!siteConfig.seo.feed) {
  integrations.push(feedGuard);
}

if (!siteConfig.seo.sitemap) {
  integrations.push(sitemapGuard);
}

export default defineConfig({
  site: siteConfig.site.url,
  integrations,
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  markdown: {
    processor: unified({ remarkPlugins, rehypePlugins }),
    // Shiki stays the highlighter. The theme pair lives in
    // src/lib/markdown/code-block.ts; `defaultColor: false` exposes the colours
    // as --shiki-light/--shiki-dark custom properties, which code-block.css maps
    // to [data-theme]. The transformer stamps fence meta (title, highlight
    // ranges, diff, line-number mode) onto the highlighted tree.
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math'] },
    shikiConfig: {
      themes: CODE_THEMES,
      defaultColor: false,
      transformers: [codeMetaTransformer()],
    },
  },
  vite: {
    define: {
      // Lets Rollup drop the player's dynamic imports (and their assets) when off.
      __YORU_PLAYER_ENABLED__: JSON.stringify(siteConfig.player.enabled),
      // Likewise for the KaTeX stylesheet imported by MathStyles.astro.
      __YORU_MATH_ENABLED__: JSON.stringify(
        siteConfig.math.enabled && siteConfig.math.engine === 'katex',
      ),
    },
    server: {
      watch: {
        // Ignore scratch builds and generated output.
        ignored: [
          '**/.tmp/**',
          '**/dist/**',
          '**/.astro/**',
          '**/docs/**',
        ],
      },
    },
  },
});
