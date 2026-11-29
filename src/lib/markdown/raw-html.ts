// src/lib/markdown/raw-html.ts — early inline-HTML parsing for the pipeline.
import type { Root } from 'hast';
import rehypeRaw from 'rehype-raw';
import type { VFile } from 'vfile';

import { containsMdxNodes, isMdxFile } from './walk';

/** Shared parser instance: options are static for the whole build. */
const parseInlineHtml = rehypeRaw();

/** Parse raw HTML nodes; must be the first rehype plugin of the pipeline. */
export function rehypeProseRawHtml() {
  return function rehypeProseRawHtmlTransform(tree: Root, file: VFile): Root {
    if (isMdxFile(file) || containsMdxNodes(tree)) {
      return tree;
    }
    return parseInlineHtml(tree, file);
  };
}

export default rehypeProseRawHtml;
