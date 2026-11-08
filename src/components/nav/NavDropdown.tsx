import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';

import {
  buildMorePanelNodes,
  type MorePanelNode,
  type NavMenuGroup,
  type NavMenuItem,
} from '../../lib/nav';

import { ChevronIcon } from './icons';
import NavMenuRows from './NavMenuRows';

/**
 * NavDropdown: menu trigger + panel (client:idle island), used twice.
 *
 * - `custom` renders the dropdown of a top-level item that has children; rows
 *   are flat (parent page first) so the parent `href` stays reachable.
 * - `more` renders the overflow dropdown; an overflow entry with children
 *   becomes a collapsible group (feature-spec §13) instead of a second level.
 *
 * Keyboard (design-language §12): Enter/Space/click toggle the panel; ↑↓ walk
 * the visible rows (wrapping) and Home/End jump to the edges; Enter/Space on a
 * group trigger expands it and keeps focus there, so the next ↓ walks into the
 * group; the first Esc collapses the open group, the second closes the panel
 * and returns focus to the trigger; Tab closes. ARIA is the menu-button
 * pattern (haspopup/expanded/controls, role=menu/menuitem, groups role=group).
 *
 * Magnet layering (§13.4): the panel is a zero-transform container
 * (`data-acrylic-surface`); rows are atomic depth-2 controls (colour only).
 */
export interface NavDropdownProps {
  /** Trigger text (the nav item label or `siteConfig.nav.moreLabel`). */
  label: string;
  /** `custom` = item children (flat rows), `more` = overflow groups. */
  variant: 'custom' | 'more';
  /** Flat panel rows produced by `toMenuEntries`; required for `custom`. */
  items?: NavMenuItem[];
  /** Grouped overflow rows produced by `toMenuGroups`; required for `more`. */
  groups?: NavMenuGroup[];
}

/** Exit animation length; must match `.nav-dropdown-panel[data-closing]` (§12). */
const CLOSE_DURATION = 140;

export default function NavDropdown(props: NavDropdownProps): ReactElement {
  const { label, variant } = props;
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  /** Label of the expanded "more" group; only one group is open at a time. */
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const panelId = `nav-menu-${useId()}`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLElement | null>>([]);
  // Rows only exist after the panel has rendered, so an arrow-key open records
  // the row to focus and the open effect applies it on the next paint.
  const pendingFocus = useRef<number | null>(null);
  const closeTimer = useRef(0);
  const rowCountRef = useRef(0);

  const groups = variant === 'more' ? (props.groups ?? []) : [];
  const items = variant === 'custom' ? (props.items ?? []) : [];
  const morePanel = buildMorePanelNodes(groups, expandedGroup, panelId);
  const nodes: MorePanelNode[] =
    variant === 'more'
      ? morePanel.nodes
      : items.map((item, index) => ({ kind: 'link', index, item }));
  const rowCount = variant === 'more' ? morePanel.rowCount : items.length;
  rowCountRef.current = rowCount;

  // The trigger is highlighted when the current route is inside this menu.
  const active =
    variant === 'more'
      ? groups.some((group) => group.active || group.children.some((child) => child.active))
      : items.some((item) => item.active);

  const focusRow = useCallback((index: number): void => {
    const count = rowCountRef.current;
    if (count === 0) {
      return;
    }
    const next = ((index % count) + count) % count;
    rowRefs.current[next]?.focus();
  }, []);

  const openMenu = useCallback((): void => {
    window.clearTimeout(closeTimer.current);
    setClosing(false);
    setOpen(true);
  }, []);

  /** Closing plays the 140ms magnetic exit before the panel unmounts (§12). */
  const closeMenu = useCallback((restoreFocus: boolean): void => {
    setClosing(true);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setExpandedGroup(null);
    }, CLOSE_DURATION);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (open || rowCount === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      pendingFocus.current = 0;
      openMenu();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      pendingFocus.current = rowCount - 1;
      openMenu();
    }
  };

  // While open: outside press / focus loss, Escape, Tab and arrow navigation.
  useEffect(() => {
    if (!open) {
      return;
    }
    const pending = pendingFocus.current;
    pendingFocus.current = null;
    if (pending !== null) {
      rowRefs.current[pending]?.focus();
    }
    const onPointerDown = (event: PointerEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onFocusIn = (event: FocusEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        // First Escape collapses the open group, the second closes the panel.
        if (expandedGroup) {
          setExpandedGroup(null);
          return;
        }
        closeMenu(true);
        return;
      }
      if (event.key === 'Tab') {
        // Rows are programmatically focusable (tabIndex -1); refocus the trigger
        // so the panel can unmount without dropping focus on <body>.
        if (panelRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          closeMenu(true);
          return;
        }
        closeMenu(false);
        return;
      }
      if (rowCountRef.current === 0) {
        return;
      }
      const currentIndex = rowRefs.current.findIndex((node) => node === document.activeElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusRow(currentIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        focusRow(currentIndex < 0 ? rowCountRef.current - 1 : currentIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        focusRow(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        focusRow(rowCountRef.current - 1);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, expandedGroup, focusRow, closeMenu]);

  return (
    <div className="nav-dropdown" data-variant={variant} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="nav-link nav-dropdown-trigger"
        aria-haspopup="menu"
        aria-expanded={open && !closing}
        aria-controls={panelId}
        data-acrylic
        data-magnet-depth="2"
        data-active={active ? 'true' : undefined}
        onClick={() => {
          if (open) {
            closeMenu(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={onTriggerKeyDown}
      >
        <span>{label}</span>
        <ChevronIcon />
      </button>

      {open && (
        <div
          id={panelId}
          ref={panelRef}
          className="acrylic acrylic--raised nav-dropdown-panel"
          role="menu"
          aria-label={label}
          data-acrylic-surface
          data-closing={closing ? 'true' : undefined}
        >
          <NavMenuRows
            nodes={nodes}
            registerRow={(index, element) => {
              rowRefs.current[index] = element;
            }}
            onSelect={() => closeMenu(false)}
            onToggleGroup={(groupLabel) =>
              setExpandedGroup((current) => (current === groupLabel ? null : groupLabel))
            }
          />
        </div>
      )}
    </div>
  );
}
