/**
 * The prose side of the Markdown pipeline: everything the body needs beyond
 * math (src/lib/markdown/math.ts) and code blocks (the code-block pipeline).
 *
 * Composition (see the merge in src/lib/markdown/pipeline.ts):
 *
 * ```text
 * PROSE_RAW_REHYPE_PLUGIN          inline HTML parsed first (raw-html.ts)
 * …math rehype plugins…            KaTeX / MathJax output
 * rehypeHeadingIds                 Astro's own heading-id plugin (public API)
 * rehypeProseHeadingAnchors        h2/h3 permalink anchors
 * rehypeProseLinks                 external target/rel + ↗ marker
 * rehypeProseFootnotes             GFM footnote labels + hooks
 * rehypeProseTables                table scroll regions
 * rehypeProseTaskLists             disabled + labelled task checkboxes
 * rehypeProseImages                lazy/async, `=宽x高`, alt semantics, lightbox
 * ```
 *
 * Two ordering facts are load-bearing:
 * 1. **Raw HTML first.** Astro parses inline HTML only after user rehype
 *    plugins, so `<img>`/`<a>`/`<table>` written inline in `.md` would be
 *    invisible to this pipeline without the early pass (raw-html.ts).
 * 2. **Heading ids before anchors.** Astro's heading-id plugin also runs after
 *    user plugins; the exported `rehypeHeadingIds` is therefore applied here,
 *    before the anchor plugin, which needs the id to build `href="#…"`. The
 *    function is idempotent (it keeps any existing string id) and Astro's own
 *    later pass only refreshes the `headings` metadata with the same values.
 *
 * GFM itself (footnotes, task lists, tables, strikethrough) is *not* added
 * here: the Markdown processor enables it by default (`gfm: true`), and
 * `astro.config.ts` does not turn it off. The plugins above only localise,
 * annotate and wrap what remark-gfm produced.
 */
import type { RehypePlugins, RemarkPlugins } from '@astrojs/markdown-remark';
import { rehypeHeadingIds } from '@astrojs/markdown-remark';

import { rehypeProseFootnotes } from './footnotes';
import { rehypeProseHeadingAnchors } from './headings';
import { rehypeProseImages } from './images';
import { rehypeProseLinks } from './links';
import { rehypeProseRawHtml } from './raw-html';
import { rehypeProseTables } from './tables';
import { rehypeProseTaskLists } from './task-lists';

/**
 * remark plugins owned by the prose pipeline.
 *
 * Empty on purpose: GFM (footnotes, task lists, tables) is provided by the
 * processor's `gfm` option, and the prose features are output transforms. The
 * export keeps the merge point explicit for future additions (for example an
 * admonition syntax) without touching astro.config.ts.
 */
export const PROSE_REMARK_PLUGINS: RemarkPlugins = [];

/**
 * The early inline-HTML pass. Exported separately because it must be the first
 * rehype plugin of the whole pipeline, before the math plugins.
 */
export const PROSE_RAW_REHYPE_PLUGIN = rehypeProseRawHtml;

/** Rehype plugins that run after the math plugins, in execution order. */
export const PROSE_REHYPE_PLUGINS: RehypePlugins = [
  rehypeHeadingIds,
  rehypeProseHeadingAnchors,
  rehypeProseLinks,
  rehypeProseFootnotes,
  rehypeProseTables,
  rehypeProseTaskLists,
  rehypeProseImages,
];
