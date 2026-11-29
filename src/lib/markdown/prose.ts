// src/lib/markdown/prose.ts — prose plugins for the Markdown pipeline.
import type { RehypePlugins, RemarkPlugins } from '@astrojs/markdown-remark';
import { rehypeHeadingIds } from '@astrojs/markdown-remark';

import { rehypeProseFootnotes } from './footnotes';
import { rehypeProseHeadingAnchors, rehypeProseHeadingDemote } from './headings';
import { rehypeProseImages } from './images';
import { rehypeProseLinks } from './links';
import { rehypeProseRawHtml } from './raw-html';
import { rehypeProseTables } from './tables';
import { rehypeProseTaskLists } from './task-lists';

/** remark plugins owned by the prose pipeline (GFM comes from the processor). */
export const PROSE_REMARK_PLUGINS: RemarkPlugins = [];

/** Early inline-HTML pass; must be the first rehype plugin of the pipeline. */
export const PROSE_RAW_REHYPE_PLUGIN = rehypeProseRawHtml;

/** Rehype plugins that run after the math plugins, in execution order. */
export const PROSE_REHYPE_PLUGINS: RehypePlugins = [
  rehypeProseHeadingDemote,
  rehypeHeadingIds,
  rehypeProseHeadingAnchors,
  rehypeProseLinks,
  rehypeProseFootnotes,
  rehypeProseTables,
  rehypeProseTaskLists,
  rehypeProseImages,
];
