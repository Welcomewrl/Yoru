// astro.config.ts — build wiring driven by site config and the Markdown pipeline.
import { rm } from 'node:fs/promises';

import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import UnoCSS from '@unocss/astro';
import type { Plugin } from 'vite';

import siteConfig from './src/config/site.config';
import {
  CODE_THEMES,
  codeMetaTransformer,
  rehypePlugins,
  remarkPlugins,
} from './src/lib/markdown/pipeline';

/** Virtual module id for the build-time conditional math stylesheet. */
const MATH_STYLES_ID = 'virtual:yoru-math-styles';

const MATH_STYLES_RESOLVED_ID = `\0${MATH_STYLES_ID}`;

/** Extra KaTeX layout rules that must only ship when KaTeX is active. */
const KATEX_LAYOUT_STYLESHEET = '/src/components/math/katex-layout.css';

/** Virtual module for KaTeX styles; empty unless math is on with KaTeX. */
function mathStylesPlugin(): Plugin {
  return {
    name: 'yoru-math-styles',
    resolveId(id: string) {
      return id === MATH_STYLES_ID ? MATH_STYLES_RESOLVED_ID : undefined;
    },
    load(id: string) {
      if (id !== MATH_STYLES_RESOLVED_ID) {
        return undefined;
      }
      const katexActive = siteConfig.math.enabled && siteConfig.math.engine === 'katex';
      if (!katexActive) {
        return 'export {};';
      }
      return `import 'katex/dist/katex.min.css';\nimport '${KATEX_LAYOUT_STYLESHEET}';`;
    },
  };
}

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
    plugins: [mathStylesPlugin()],
    define: {
      // Lets Rollup drop the player's dynamic imports (and their assets) when off.
      __YORU_PLAYER_ENABLED__: JSON.stringify(siteConfig.player.enabled),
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
