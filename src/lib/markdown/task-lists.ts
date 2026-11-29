// src/lib/markdown/task-lists.ts — static-friendly GFM task-list checkboxes.
import type { Root } from 'hast';

import { PROSE_LABELS } from './labels';
import { addClass, walkElements } from './walk';

/** Rehype plugin: harden GFM task-list checkboxes for a static page. */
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
