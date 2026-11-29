// src/lib/markdown/headings.ts — permalink anchors for h2/h3 headings.
import type { Element, Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, textContent, walkElements } from './walk';

/** Class of the appended anchor link. */
export const ANCHOR_CLASS = 'prose-anchor';

/** Headings that get an anchor link. */
const ANCHOR_HEADINGS = new Set(['h2', 'h3']);

/** Build the empty anchor element for one heading. */
function createAnchor(id: string, headingText: string): Element {
  return {
    type: 'element',
    tagName: 'a',
    properties: {
      className: [ANCHOR_CLASS],
      href: `#${id}`,
      ariaLabel: PROSE_LABELS.anchorLink(headingText),
      dataProseAnchor: '',
    },
    children: [],
  };
}

/** Rehype plugin: append a permalink anchor to every h2/h3 that has an id. */
export function rehypeProseHeadingAnchors() {
  return function rehypeProseHeadingAnchorsTransform(tree: Root): void {
    walkElements(tree, (element) => {
      if (!ANCHOR_HEADINGS.has(element.tagName)) {
        return undefined;
      }
      const id = element.properties?.id;
      if (typeof id !== 'string' || id.length === 0) {
        return undefined;
      }
      const headingText = textContent(element).trim();
      if (headingText.length === 0) {
        return undefined;
      }
      addClass(element, 'prose-heading');
      element.children.push(createAnchor(id, headingText));
      return undefined;
    });
  };
}

/** Rehype plugin: demote body h1 to h2 so the page keeps a single h1 (the title). */
export function rehypeProseHeadingDemote() {
  return function rehypeProseHeadingDemoteTransform(tree: Root): void {
    walkElements(tree, (element) => {
      if (element.tagName === 'h1') {
        element.tagName = 'h2';
      }
      return undefined;
    });
  };
}

export default rehypeProseHeadingAnchors;
