/**
 * Early inline-HTML parsing (rehype-raw) for the prose pipeline.
 *
 * Why this plugin exists: Astro runs `rehype-raw` **after** user rehype plugins
 * in the `.md` pipeline (`@astrojs/markdown-remark` composes
 * `userRehypePlugins → rehype-images → rehype-heading-ids → rehype-raw`), so at
 * the point where the image / link / table plugins run, inline HTML in a `.md`
 * file is still `raw` text nodes. The spec allows inline `<img width height>`
 * and requires a build-time warning for one without `alt`, which is only
 * possible once the HTML is parsed.
 *
 * The parser is therefore run once, first in the plugin list:
 * - `<img>`, `<a>` and `<table>` from inline HTML become real elements and get
 *   the same treatment as their Markdown counterparts (lazy loading, size
 *   parsing, lightbox wrapper, external-link attributes, table scroll region);
 * - KaTeX/MathJax run after this pass, so their output is *not* re-serialised
 *   here; Astro's own final `rehype-raw` still runs exactly as before.
 *
 * `.mdx` is skipped on purpose: the MDX integration already runs `rehype-raw`
 * before user plugins, and MDX trees contain JSX nodes that the HTML parser
 * must not see. The file-extension check is backed by a node-type check so the
 * skip also works when a vfile carries no path.
 */
import type { Root } from 'hast';
import rehypeRaw from 'rehype-raw';
import type { VFile } from 'vfile';

import { containsMdxNodes, isMdxFile } from './walk';

/** Shared parser instance: options are static for the whole build. */
const parseInlineHtml = rehypeRaw();

/**
 * Parse raw HTML nodes before the prose plugins inspect the tree.
 *
 * Must be the **first** rehype plugin in `src/lib/markdown/pipeline.ts`.
 */
export function rehypeProseRawHtml() {
  return function rehypeProseRawHtmlTransform(tree: Root, file: VFile): Root {
    if (isMdxFile(file) || containsMdxNodes(tree)) {
      return tree;
    }
    return parseInlineHtml(tree, file);
  };
}

export default rehypeProseRawHtml;
