// src/lib/markdown/tables.ts — horizontal scroll regions around body tables.
import type { Element, Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { classNames, walkElements } from './walk';

/** Class of the scroll wrapper (styled by post/prose.css). */
export const TABLE_WRAPPER_CLASS = 'prose-table-scroll';

/** Build the focusable scroll region around one table. */
function createWrapper(table: Element): Element {
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: [TABLE_WRAPPER_CLASS],
      role: 'region',
      tabIndex: 0,
      ariaLabel: PROSE_LABELS.tableRegion,
    },
    children: [table],
  };
}

/** Rehype plugin: wrap every body table in a horizontal scroll region. */
export function rehypeProseTables() {
  return function rehypeProseTablesTransform(tree: Root): void {
    walkElements(tree, (element, context) => {
      if (element.tagName !== 'table') {
        return undefined;
      }
      // Already wrapped (idempotent if another plugin ran first).
      const parent = context.parent;
      if (parent.type === 'element' && classNames(parent).includes(TABLE_WRAPPER_CLASS)) {
        return 'skip';
      }
      return createWrapper(element);
    });
  };
}

export default rehypeProseTables;
