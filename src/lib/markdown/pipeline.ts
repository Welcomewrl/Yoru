// src/lib/markdown/pipeline.ts — renderer, math engine and plugin lists.
import type { RehypePlugins, RemarkPlugins } from '@astrojs/markdown-remark';

import siteConfig from '../../config/site.config';
import type { MarkdownRenderer } from '../../config/site.config';
import { CODE_THEMES, codeMetaTransformer, rehypeCodeBlocks } from './code-block';
import { MATH_PIPELINE, type MathPipeline } from './math';
import { PROSE_RAW_REHYPE_PLUGIN, PROSE_REHYPE_PLUGINS, PROSE_REMARK_PLUGINS } from './prose';

export { CODE_THEMES, codeMetaTransformer };

/** Code block chrome: wraps the highlighted blocks and injects the copy assets. */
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

/** Full plugin lists in execution order. */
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
