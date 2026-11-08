/**
 * Single description of the Markdown pipeline: renderer, math engine and the
 * plugin lists the build hands to `unified()`.
 *
 * Why this module exists: the rendered pipeline is decided at build time, so
 * the plugins must be known by astro.config.ts before any content is compiled.
 * Writing them here (instead of inline in the config) keeps one source of truth
 * that pages and page templates can import as well: the article page uses
 * `MARKDOWN_PIPELINE.math` to decide whether KaTeX styles are needed, and the
 * `data-pipeline`/`data-math` attributes it renders are what the QA build audit
 * greps for.
 *
 * Renderer switching stays declarative:
 * - astro.config.ts installs @astrojs/mdx only when `renderer === 'mdx'`;
 * - content.config.ts only accepts `.mdx` files in that mode;
 * - src/lib/renderer.ts calls `render()` once for both, because the compiled
 *   entry already knows which compiler produced it.
 */
import type { RehypePlugins, RemarkPlugins } from '@astrojs/markdown-remark';

import siteConfig from '../../config/site.config';
import type { MarkdownRenderer } from '../../config/site.config';
import { CODE_THEMES, codeMetaTransformer, rehypeCodeBlocks } from './code-block';
import { MATH_PIPELINE, type MathPipeline } from './math';
import { PROSE_RAW_REHYPE_PLUGIN, PROSE_REHYPE_PLUGINS, PROSE_REMARK_PLUGINS } from './prose';

export { CODE_THEMES, codeMetaTransformer };

/**
 * Code block pipeline: the Shiki transformer stamps fence meta on the tree
 * during highlighting (configured in astro.config.ts via `codeMetaTransformer`),
 * and this rehype plugin wraps the highlighted blocks with the chrome and
 * injects the shared copy script/styles once per rendered document.
 */
export const CODE_REHYPE_PLUGINS: RehypePlugins = [rehypeCodeBlocks];

/** Everything a page needs to know about the active Markdown pipeline. */
export interface MarkdownPipeline {
  /** Renderer selected by siteConfig.markdown.renderer. */
  renderer: MarkdownRenderer;
  /** Math pipeline; its plugin lists are empty when math is disabled. */
  math: MathPipeline;
  /** remark plugins handed to `unified()` by astro.config.ts. */
  remarkPlugins: RemarkPlugins;
  /** rehype plugins handed to `unified()` by astro.config.ts. */
  rehypePlugins: RehypePlugins;
}

const RENDERER: MarkdownRenderer = siteConfig.markdown.renderer;

/**
 * Full plugin lists in execution order.
 *
 * remark: prose additions first, then the math plugins (TeX delimiters must be
 * parsed before MathJax/KaTeX run; the prose pipeline itself adds no remark
 * plugins today because GFM comes from the processor's `gfm: true`).
 *
 * rehype, in order:
 * 1. inline HTML is parsed first (raw-html.ts) — Astro's own pass runs *after*
 *    user plugins, so without this `<img>`/`<a>`/`<table>` written inline in a
 *    `.md` file would be invisible to everything below;
 * 2. math output (KaTeX HTML / MathJax SVG);
 * 3. code-block chrome (t22) — it wraps `<pre>` in `figure[data-code-block]`,
 *    which the prose walker then treats as opaque;
 * 4. prose details — heading ids before the anchors that link to them, and
 *    images last so nothing rewrites the lightbox wrapper afterwards.
 */
const REMARK_PLUGINS: RemarkPlugins = [...PROSE_REMARK_PLUGINS, ...MATH_PIPELINE.remarkPlugins];

const REHYPE_PLUGINS: RehypePlugins = [
  PROSE_RAW_REHYPE_PLUGIN,
  ...MATH_PIPELINE.rehypePlugins,
  ...CODE_REHYPE_PLUGINS,
  ...PROSE_REHYPE_PLUGINS,
];

export const MARKDOWN_PIPELINE: MarkdownPipeline = {
  renderer: RENDERER,
  math: MATH_PIPELINE,
  remarkPlugins: REMARK_PLUGINS,
  rehypePlugins: REHYPE_PLUGINS,
};

/** Stable build-config signature: remark plugins for `unified({ remarkPlugins })`. */
export const remarkPlugins: RemarkPlugins = MARKDOWN_PIPELINE.remarkPlugins;

/** Stable build-config signature: rehype plugins for `unified({ rehypePlugins })`. */
export const rehypePlugins: RehypePlugins = MARKDOWN_PIPELINE.rehypePlugins;
