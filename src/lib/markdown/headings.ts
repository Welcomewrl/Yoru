/**
 * Heading anchors for article bodies (docs/feature-spec.md §3 "标题锚点",
 * docs/design-language.md §12 "标题锚点 | 透明度 0→1 | 140ms").
 *
 * Why the plugin list also runs Astro's own heading-id plugin first:
 * `@astrojs/markdown-remark` composes the pipeline as
 * `user rehype plugins → rehype-images → rehype-heading-ids → rehype-raw`, so
 * heading ids do not exist yet when user plugins run. The exported
 * `rehypeHeadingIds` function (public API, same implementation Astro uses
 * internally) is therefore applied by src/lib/markdown/prose.ts *before* this
 * plugin. It is idempotent: an existing string id is preserved, so Astro's own
 * later pass keeps the ids and only rebuilds the `headings` metadata.
 *
 * Contract:
 * - only `h2`/`h3` get anchors (the spec's depth);
 * - an empty or missing `id` means "no anchor" — never a fabricated href;
 * - the anchor is a focusable, empty `<a>` (no text children, so the heading
 *   text used by the TOC, search index and Astro's `headings` stays clean), its
 *   accessible name comes from `aria-label` and contains the heading text;
 * - the glyph is drawn by CSS (`::before`), which is why the element can stay
 *   empty without losing its label.
 */
import type { Element, Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, classNames, textContent, walkElements } from './walk';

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

/**
 * Rehype plugin: append a permalink anchor to every h2/h3 that has an id.
 *
 * Must run after `rehypeHeadingIds` (see the module comment).
 */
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

export default rehypeProseHeadingAnchors;
