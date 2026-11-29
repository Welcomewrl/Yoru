// src/lib/markdown/footnotes.ts — localised GFM footnote section.
import type { Element, Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, classNames, hasOwn, walkElements } from './walk';

/** English default of the back-link label produced by mdast-util-to-hast. */
const BACK_LABEL_PATTERN = /^Back to reference\s+/;

/** Headings that GFM may use for the label (it defaults to h2). */
const LABEL_HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/** Turn GFM's hidden label heading into a hidden `<div>` with the same id. */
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

/** Rehype plugin: localise and mark up the GFM footnote section. */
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
