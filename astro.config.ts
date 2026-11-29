import { rm } from 'node:fs/promises';

import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
// 【修改点 1】将 vite 插件替换为官方 Astro 集成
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

/**
 * Conditional math styles.
 *
 * A virtual module is required here, not a conditionally rendered component:
 * Astro collects the CSS of every module reachable from a page's module graph,
 * so `MathStyles.astro` (or even `await import('katex/dist/katex.min.css')`)
 * keeps shipping the KaTeX stylesheet and fonts with math disabled. Resolving
 * this module per build keeps the graph clean: when math is off (or the engine
 * is MathJax) it exports nothing, so no KaTeX CSS, font or rule reaches the
 * output; when KaTeX is active it pulls the stylesheet plus the KaTeX-only
 * layout rules.
 */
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

/**
 * Astro config is driven by src/config/site.config.ts:
 * - `site` is the deployment origin used for canonical/OG URLs;
 * - the MDX integration is only enabled when markdown.renderer === 'mdx';
 * - UnoCSS replaces Tailwind as the only styling engine;
 * - the Markdown processor is `unified()` (not the default Sätteri one) because
 *   the math pipeline is built from remark/rehype plugins. The plugin lists come
 *   from src/lib/markdown/pipeline.ts, so enabling math or switching the engine
 *   only touches the config file, never this build file. With math disabled the
 *   lists are empty and unified runs without any math plugin;
 * - math styles are resolved through a virtual module so a math-free build
 *   contains no KaTeX CSS, fonts or JS.
 */
// 【修改点 2】在 integrations 数组中添加 UnoCSS()
const integrations: AstroIntegration[] = [react(), UnoCSS()];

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
    // 【修改点 3】从 vite.plugins 中移除 UnoCSS()，只保留自定义的 mathStylesPlugin
    plugins: [mathStylesPlugin()],
    server: {
      watch: {
        // Members build verification artifacts into .tmp; the dev server must
        // not watch them (otherwise every scratch build restarts HMR).
        // 【修改点 4】保留了之前排查性能问题时加的 ignored 配置，防止 Windows 下扫描过慢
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
