/**
 * Table scroll regions (docs/feature-spec.md §3: "表格包横向滚动容器，`thead`
 * 语义与表头样式属于内容管线", docs/design-language.md §10.4 "表格：仅横向发丝线，
 * 表头 mono 11px 大写").
 *
 * A wide table must scroll horizontally *without* losing table semantics, so
 * the table stays a `display: table` element and is wrapped in a focusable
 * scroll container instead of being turned into a `display: block` table
 * (which breaks column layout and the `thead`/`th` relationship).
 *
 * Accessibility: the wrapper is a labelled `region` with `tabindex="0"`, the
 * standard pattern for scrollable content, so keyboard users can scroll it with
 * the arrow keys once it is focused. The label comes from labels.ts.
 */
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

/**
 * Rehype plugin: wrap every body table in a horizontal scroll region.
 */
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
