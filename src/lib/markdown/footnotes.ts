/**
 * GFM footnotes (docs/feature-spec.md §3 "脚注：GFM footnotes（参考区 + 返回链接）
 * 样式完整", §13 "Markdown").
 *
 * GFM is enabled by the Markdown processor itself (`gfm: true` is Astro's
 * default, see @astrojs/markdown-remark), so the parsing, the `user-content-`
 * ids, the reference superscript and the back-link already exist when this
 * plugin runs. What is missing is everything a reader actually sees:
 *
 * - the label GFM emits is `<h2 class="sr-only">Footnotes</h2>`, an English
 *   string that would render *visibly* without `.sr-only` styles and would be
 *   wrong for a `zh-CN` site → translated here (labels.ts), kept visually
 *   hidden (post/prose.css owns `.sr-only`) and demoted to a `<div>` so it does
 *   not leak into the article TOC (see `createLabelDiv`);
 * - back-links carry an English `aria-label="Back to reference 1"` → the prefix
 *   is translated while the reference numbers stay untouched;
 * - hooks (`prose-footnotes`, `prose-footnote-ref`, `prose-footnote-backref`)
 *   are added so the stylesheet has something stable to target.
 *
 * The plugin never rewrites footnote bodies, so authors keep full control of
 * the definition text.
 */
import type { Element, Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, classNames, hasOwn, walkElements } from './walk';

/** English default of the back-link label produced by mdast-util-to-hast. */
const BACK_LABEL_PATTERN = /^Back to reference\s+/;

/** Headings that GFM may use for the label (it defaults to h2). */
const LABEL_HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/**
 * Turn GFM's hidden label heading into a hidden `<div>` with the same id.
 *
 * Why not keep the `<h2>`: Astro collects *every* h1–h6 into the article
 * `headings` metadata, which the TOC and this theme's heading ids are built
 * from. GFM appends `Footnotes` there, so the TOC of any article with footnotes
 * would grow an English entry pointing at a 1px heading. Dropping the heading
 * semantics removes that artefact while the element keeps its id, so
 * `aria-describedby="footnote-label"` on every reference still resolves; the
 * section itself gets an `aria-label` (below) so assistive technology still
 * gets a named region.
 */
function createLabelDiv(element: Element): Element {
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      ...element.properties,
      className: [...new Set([...classNames(element), 'prose-footnotes-label'])],
    },
    children: [{ type: 'text', value: PROSE_LABELS.footnotes }],
  };
}

/**
 * Rehype plugin: localise and mark up the GFM footnote section.
 */
export function rehypeProseFootnotes() {
  return function rehypeProseFootnotesTransform(tree: Root): void {
    walkElements(tree, (element) => {
      const properties = element.properties ?? {};

      // The section itself: `<section data-footnotes class="footnotes">`.
      if (element.tagName === 'section' && hasOwn(properties, 'dataFootnotes')) {
        addClass(element, 'prose-footnotes');
        if (properties.ariaLabel === undefined) {
          properties.ariaLabel = PROSE_LABELS.footnotes;
        }
        return undefined;
      }

      // Hidden label heading: `<h2 id="footnote-label" class="sr-only">` → div.
      if (properties.id === 'footnote-label' && LABEL_HEADINGS.has(element.tagName)) {
        return createLabelDiv(element);
      }

      // Back-link from a definition to its reference(s).
      if (element.tagName === 'a' && hasOwn(properties, 'dataFootnoteBackref')) {
        const label = properties.ariaLabel;
        if (typeof label === 'string' && BACK_LABEL_PATTERN.test(label)) {
          properties.ariaLabel = label.replace(BACK_LABEL_PATTERN, PROSE_LABELS.footnoteBackPrefix);
        }
        addClass(element, 'prose-footnote-backref');
        return undefined;
      }

      // Inline reference: `<sup><a data-footnote-ref>1</a></sup>`.
      if (element.tagName === 'a' && hasOwn(properties, 'dataFootnoteRef')) {
        addClass(element, 'prose-footnote-ref');
        return undefined;
      }

      return undefined;
    });
  };
}

export default rehypeProseFootnotes;
