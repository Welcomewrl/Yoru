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
import { MATH_PIPELINE, type MathPipeline } from './math';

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

export const MARKDOWN_PIPELINE: MarkdownPipeline = {
  renderer: RENDERER,
  math: MATH_PIPELINE,
  remarkPlugins: MATH_PIPELINE.remarkPlugins,
  rehypePlugins: MATH_PIPELINE.rehypePlugins,
};

/** Stable build-config signature: remark plugins for `unified({ remarkPlugins })`. */
export const remarkPlugins: RemarkPlugins = MARKDOWN_PIPELINE.remarkPlugins;

/** Stable build-config signature: rehype plugins for `unified({ rehypePlugins })`. */
export const rehypePlugins: RehypePlugins = MARKDOWN_PIPELINE.rehypePlugins;
