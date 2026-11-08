/**
 * The single render entry point for posts.
 *
 * Why centralised: which renderer runs is a build-time decision — astro.config.ts
 * installs @astrojs/mdx only when `siteConfig.markdown.renderer === 'mdx'`, and
 * content.config.ts only lets the collection glob accept the matching file
 * extensions. At runtime both pipelines therefore look identical: the compiled
 * entry already knows whether it was produced by the Astro Markdown processor or
 * by MDX, and `render()` dispatches on that. Keeping the call in one module
 * means:
 * - the article page and every page template share one rendering contract;
 * - `headings` always comes from the same call as `Content`, so the TOC can
 *   never drift from the body;
 * - math on/off and katex/mathjax are switches in the pipeline, not branches
 *   scattered across templates.
 *
 * Drafts are filtered before rendering by src/lib/blog.ts; this function only
 * renders an entry it is given.
 */
import { render, type CollectionEntry } from 'astro:content';
import type { MarkdownHeading } from 'astro';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

import { MARKDOWN_PIPELINE, type MarkdownPipeline } from './markdown/pipeline';

export { MARKDOWN_PIPELINE };
export type { MarkdownPipeline };

/** Rendered post body plus the headings extracted while rendering it. */
export interface RenderedPost {
  /** Compiled body component; render it as `<Content />`. */
  Content: AstroComponentFactory;
  /** h1–h6 headings in document order, used to build the TOC. */
  headings: MarkdownHeading[];
}

/**
 * Render a post with the configured pipeline (Astro Markdown or MDX) and the
 * configured math plugins. Nothing is loaded at runtime: KaTeX/MathJax output
 * is produced during the build by the plugins registered in astro.config.ts.
 */
export async function renderPost(entry: CollectionEntry<'posts'>): Promise<RenderedPost> {
  const { Content, headings } = await render(entry);
  return { Content, headings };
}
