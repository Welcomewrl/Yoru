import type { ReactElement } from 'react';

import type { MorePanelNode, NavMenuItem } from '../../lib/nav';

import { ChevronIcon, ExternalIcon } from './icons';

/**
 * NavMenuRows: the rows of a dropdown panel.
 *
 * Shared by both navbar dropdown variants: `custom` panels pass flat link
 * nodes, `more` panels pass link nodes plus collapsible group nodes
 * (feature-spec §13). The component is presentational — the panel owns the open
 * state, the focus-order refs and the keyboard model — so every row reports its
 * focus index back through `registerRow`.
 *
 * Magnet layering (§13.4): rows are atomic controls at depth 2 and only respond
 * with colour and edge light; labels never transform on their own.
 */
export interface NavMenuRowsProps {
  nodes: MorePanelNode[];
  /** Store the focusable element of a row by its DOM focus index. */
  registerRow: (index: number, element: HTMLElement | null) => void;
  /** Called when a row is activated (the panel then runs its exit animation). */
  onSelect: () => void;
  /** Expand or collapse a "more" group; focus stays on its trigger. */
  onToggleGroup: (label: string) => void;
}

function rowLink(
  item: NavMenuItem,
  index: number,
  inGroup: boolean,
  registerRow: NavMenuRowsProps['registerRow'],
  onSelect: () => void,
): ReactElement {
  return (
    <a
      key={`${item.label}-${item.href}-${index}`}
      ref={(node) => {
        registerRow(index, node);
      }}
      className={inGroup ? 'nav-menu-item nav-menu-item--grouped' : 'nav-menu-item'}
      href={item.href}
      role="menuitem"
      tabIndex={-1}
      data-acrylic
      data-magnet-depth="2"
      data-depth={item.depth}
      data-active={item.active ? 'true' : undefined}
      aria-current={item.active ? 'page' : undefined}
      target={item.external ? '_blank' : undefined}
      rel={item.external ? 'noopener noreferrer' : undefined}
      onClick={onSelect}
    >
      <span>{item.label}</span>
      {item.external && <ExternalIcon />}
    </a>
  );
}

export default function NavMenuRows({
  nodes,
  registerRow,
  onSelect,
  onToggleGroup,
}: NavMenuRowsProps): ReactElement {
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'link' ? (
          rowLink(node.item, node.index, false, registerRow, onSelect)
        ) : (
          <div
            className="nav-menu-group"
            key={`group-${node.group.label}`}
            data-expanded={node.expanded ? 'true' : undefined}
          >
            <button
              ref={(element) => {
                registerRow(node.index, element);
              }}
              type="button"
              role="menuitem"
              className="nav-menu-item nav-menu-group-trigger"
              aria-expanded={node.expanded}
              aria-controls={node.groupId}
              aria-haspopup="true"
              data-acrylic
              data-magnet-depth="2"
              data-active={node.group.active ? 'true' : undefined}
              onClick={() => onToggleGroup(node.group.label)}
            >
              <span>{node.group.label}</span>
              <ChevronIcon />
            </button>
            <div
              id={node.groupId}
              className="nav-menu-group-panel"
              role="group"
              aria-label={node.group.label}
              data-expanded={node.expanded ? 'true' : undefined}
            >
              <ul className="nav-menu-group-list">
                {node.rows.map((row) => (
                  <li key={`${row.item.label}-${row.item.href}`}>
                    {rowLink(row.item, row.index, true, registerRow, onSelect)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ),
      )}
    </>
  );
}
