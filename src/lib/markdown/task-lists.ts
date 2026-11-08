/**
 * GFM task lists (docs/feature-spec.md §13 "Markdown": "任务列表 checkbox 渲染为
 * `disabled` + `aria-disabled`（静态站点无持久化），不提供勾选交互").
 *
 * remark-gfm already parses `- [x] done` into `<li class="task-list-item">` with
 * `<input type="checkbox" disabled checked>`. The remaining gaps are:
 * - `aria-disabled="true"` (explicit, on top of the native `disabled`), so the
 *   state is announced even where `disabled` alone is silently skipped;
 * - an accessible name (`已完成` / `待完成`): a bare checkbox has no label of its
 *   own — the item text is a sibling, not a `<label>`, so screen readers would
 *   otherwise announce "checkbox, checked" with no subject;
 * - a `prose-task-checkbox` hook for the stylesheet.
 *
 * Nothing here turns the checkbox interactive: it stays `disabled`, which also
 * keeps it out of the tab order.
 */
import type { Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, walkElements } from './walk';

/**
 * Rehype plugin: harden GFM task-list checkboxes for a static page.
 */
export function rehypeProseTaskLists() {
  return function rehypeProseTaskListsTransform(tree: Root): void {
    walkElements(tree, (element) => {
      if (element.tagName !== 'input') {
        return undefined;
      }
      const properties = element.properties ?? {};
      if (properties.type !== 'checkbox') {
        return undefined;
      }
      const checked = properties.checked === true;
      properties.disabled = true;
      properties.ariaDisabled = 'true';
      properties.ariaLabel = checked ? PROSE_LABELS.taskDone : PROSE_LABELS.taskTodo;
      addClass(element, 'prose-task-checkbox');
      return undefined;
    });
  };
}

export default rehypeProseTaskLists;
