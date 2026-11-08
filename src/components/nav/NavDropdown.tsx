import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';

import type { NavMenuItem } from '../../lib/nav';

import { ChevronIcon, ExternalIcon } from './icons';

/**
 * NavDropdown: interactive menu trigger + menu panel (client:idle island).
 *
 * The same component is used twice and each instance keeps its own state:
 * `variant="custom"` renders a dropdown owned by a top-level nav item that has
 * children, `variant="more"` renders the overflow dropdown for items beyond
 * `siteConfig.nav.moreThreshold`.
 *
 * Behaviour (docs/design-language.md §6.1):
 * - click / Enter / Space on the trigger toggles the panel;
 * - ArrowDown / ArrowUp open the panel and walk the items (wrapping), Home/End
 *   jump to the edges;
 * - Escape closes and returns focus to the trigger, Tab closes, a pointer press
 *   or focus move outside closes;
 * - ARIA menu-button pattern: aria-haspopup/aria-expanded/aria-controls,
 *   role="menu" + role="menuitem".
 *
 * Rows are flat: a custom dropdown puts the parent page first and its children
 * below it, so the parent `href` stays reachable without a second interaction.
 */
export interface NavDropdownProps {
  /** Trigger text (the nav item label or `siteConfig.nav.moreLabel`). */
  label: string;
  /** Flat panel rows produced by `toMenuEntries`. */
  items: NavMenuItem[];
  /** `custom` = item children, `more` = overflow items. */
  variant: 'custom' | 'more';
}

/** Exit animation length; must match `.nav-dropdown-panel[data-closing]` (§12). */
const CLOSE_DURATION = 140;

export default function NavDropdown({ label, items, variant }: NavDropdownProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const panelId = `nav-menu-${useId()}`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  // Rows only exist after the panel has rendered, so an arrow-key open records
  // the row to focus and the open effect applies it on the next paint.
  const pendingFocus = useRef<number | null>(null);
  const closeTimer = useRef(0);

  const itemCount = items.length;
  // The trigger is highlighted when the current route is inside this group.
  const active = items.some((item) => item.active);

  const focusItem = useCallback((index: number): void => {
    if (itemCount === 0) {
      return;
    }
    const next = ((index % itemCount) + itemCount) % itemCount;
    itemRefs.current[next]?.focus();
  }, [itemCount]);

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
    }, CLOSE_DURATION);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (open || itemCount === 0) {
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
      pendingFocus.current = itemCount - 1;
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
      itemRefs.current[pending]?.focus();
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
      if (itemCount === 0) {
        return;
      }
      const currentIndex = itemRefs.current.findIndex((node) => node === document.activeElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusItem(currentIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        focusItem(currentIndex < 0 ? itemCount - 1 : currentIndex - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        focusItem(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        focusItem(itemCount - 1);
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
  }, [open, itemCount, focusItem, closeMenu]);

  return (
    <div className="nav-dropdown" data-variant={variant} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="nav-link nav-dropdown-trigger"
        aria-haspopup="menu"
        aria-expanded={open && !closing}
        aria-controls={panelId}
        data-acrylic data-magnet-depth="2"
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
          {items.map((item, index) => (
            <a
              key={`${item.label}-${item.href}-${index}`}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              className="nav-menu-item"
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
              onClick={() => closeMenu(false)}
            >
              <span>{item.label}</span>
              {item.external && <ExternalIcon />}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
