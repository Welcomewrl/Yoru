import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import type { NavEntry } from '../../lib/nav';
import { requestSearchOpen, SEARCH_OPEN_EVENT } from '../search/search-events';
import ThemeToggle from '../theme/ThemeToggle';

import { ChevronIcon, CloseIcon, ExternalIcon, MenuIcon, SearchIcon } from './icons';

/**
 * NavDrawer: mobile navigation drawer (client:idle island).
 *
 * Renders its own hamburger trigger so the open state, the focus trap and the
 * scroll lock live in one place (docs/design-language.md §6.6):
 * - L3 sheet sliding in from the right, scrim `color-mix(bg 46%)`;
 * - body scroll lock while open, Escape closes, focus is trapped inside the
 *   panel and returned to the hamburger on close;
 * - entries with children expand on click/tap (parents keep their own link);
 * - the theme toggle is part of the drawer, not a separate island.
 *
 * The drawer is covered by CSS above 768px; a resize listener closes it so the
 * scroll lock can never outlive the breakpoint.
 */
export interface NavDrawerProps {
  /** Every top-level entry: inline items plus the overflow items, in order. */
  items: NavEntry[];
}

/** Exit animation length; must match `.nav-drawer-panel[data-closing]` (§12). */
const CLOSE_DURATION = 200;

export default function NavDrawer({ items }: NavDrawerProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelId = `nav-drawer-${useId()}`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeTimer = useRef(0);

  /** Closing slides the panel and scrim out (200ms) before the island unmounts. */
  const closeDrawer = useCallback((restoreFocus: boolean): void => {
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

  const openDrawer = useCallback((): void => {
    window.clearTimeout(closeTimer.current);
    setClosing(false);
    setExpanded(null);
    setOpen(true);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // The search dialog is a separate island: close the drawer when it opens so
  // the two panels (and their scroll locks) never stack.
  useEffect(() => {
    const onSearchOpen = (): void => closeDrawer(false);
    document.addEventListener(SEARCH_OPEN_EVENT, onSearchOpen);
    return () => document.removeEventListener(SEARCH_OPEN_EVENT, onSearchOpen);
  }, [closeDrawer]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusableItems = (): HTMLElement[] =>
      Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    focusableItems()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer(true);
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const focusable = focusableItems();
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      const inside = panel?.contains(current) ?? false;
      if (event.shiftKey) {
        if (!inside || current === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onResize = (): void => {
      if (window.matchMedia('(min-width: 768px)').matches) {
        closeDrawer(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open, closeDrawer]);

  const drawerLink = (entry: NavEntry): ReactElement => (
    <a
      className="nav-drawer-link"
      href={entry.href}
      aria-current={entry.active ? 'page' : undefined}
      target={entry.external ? '_blank' : undefined}
      rel={entry.external ? 'noopener noreferrer' : undefined}
      data-acrylic
      data-magnet-depth="2"
      onClick={() => closeDrawer(false)}
    >
      <span>{entry.label}</span>
      {entry.external && <ExternalIcon />}
    </a>
  );

  return (
    <div className="nav-drawer">
      <button
        ref={triggerRef}
        type="button"
        className="nav-drawer-trigger"
        aria-label="打开导航菜单"
        aria-expanded={open && !closing}
        aria-controls={panelId}
        data-acrylic data-magnet-depth="2"
        onClick={openDrawer}
      >
        <MenuIcon />
      </button>

      {open && (
        <>
          <div
            className="nav-drawer-scrim"
            aria-hidden="true"
            data-closing={closing ? 'true' : undefined}
            onClick={() => closeDrawer(true)}
          />
          <div
            id={panelId}
            ref={panelRef}
            className="acrylic acrylic--raised nav-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="导航菜单"
            data-acrylic-surface
            data-closing={closing ? 'true' : undefined}
          >
            <div className="nav-drawer-head">
              <span className="nav-drawer-title">菜单</span>
              <button
                type="button"
                className="nav-drawer-close"
                aria-label="关闭导航菜单"
                onClick={() => closeDrawer(true)}
              >
                <CloseIcon />
              </button>
            </div>

            <ul className="nav-drawer-list">
              {items.map((entry, index) => {
                const submenuId = `${panelId}-submenu-${index}`;
                const isExpanded = expanded === entry.href;
                return (
                  <li key={`${entry.label}-${entry.href}`} className="nav-drawer-item">
                    {entry.children.length > 0 ? (
                      <>
                        <div className="nav-drawer-row">
                          {drawerLink(entry)}
                          <button
                            type="button"
                            className="nav-drawer-expand"
                            aria-expanded={isExpanded}
                            aria-controls={submenuId}
                            aria-label={`${isExpanded ? '收起' : '展开'}${entry.label}`}
                            onClick={() => setExpanded(isExpanded ? null : entry.href)}
                          >
                            <ChevronIcon />
                          </button>
                        </div>
                        {isExpanded && (
                          <ul id={submenuId} className="nav-drawer-children">
                            {entry.children.map((child) => (
                              <li key={`${child.label}-${child.href}`}>{drawerLink(child)}</li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      drawerLink(entry)
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="nav-drawer-foot">
              <button
                type="button"
                className="nav-drawer-search"
                aria-label="搜索"
                data-acrylic data-magnet-depth="2"
                onClick={() => {
                  closeDrawer(false);
                  requestSearchOpen();
                }}
              >
                <SearchIcon />
                <span className="nav-drawer-foot-label">搜索</span>
              </button>
              <div className="nav-drawer-theme">
                <span className="nav-drawer-foot-label">主题</span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
