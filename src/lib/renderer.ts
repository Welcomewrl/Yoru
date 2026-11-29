// src/lib/renderer.ts — single render entry point for posts.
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

/** Render a post with the configured pipeline and math plugins. */
export async function renderPost(entry: CollectionEntry<'posts'>): Promise<RenderedPost> {
  const { Content, headings } = await render(entry);
  return { Content, headings };
}
