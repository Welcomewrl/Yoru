// src/components/nav/NavDropdown.tsx — navigation dropdown island.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';

import {
  buildMorePanelNodes,
  type MorePanelNode,
  type NavMenuGroup,
  type NavMenuItem,
} from '../../lib/nav';

import { ChevronIcon } from './icons';
import NavMenuRows from './NavMenuRows';

export interface NavDropdownProps {
  label: string;
  variant: 'custom' | 'more';
  items?: NavMenuItem[];
  groups?: NavMenuGroup[];
}

const CLOSE_DURATION = 140;

export default function NavDropdown(props: NavDropdownProps): ReactElement {
  const { label, variant } = props;
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [overMedia, setOverMedia] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const panelId = `nav-menu-${useId()}`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLElement | null>>([]);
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

  const [panelPosition, setPanelPosition] = useState<CSSProperties | null>(null);

  const syncPanelPosition = useCallback((): void => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    
    const rect = trigger.getBoundingClientRect();
    const top = rect.bottom + 8;
    
    const validLeft = Number.isNaN(rect.left) ? 0 : Math.max(8, rect.left);
    const validRight = Number.isNaN(window.innerWidth - rect.right) ? 8 : Math.max(8, window.innerWidth - rect.right);

    setPanelPosition(
      variant === 'more'
        ? { right: validRight, top }
        : { left: validLeft, top },
    );
  }, [variant]);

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

  useEffect(() => {
    if (!open) return;
    
    syncPanelPosition();
    
    let frame = 0;
    const schedule = (): void => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const trigger = triggerRef.current;
          if (!trigger) return;

          // 触发器滚出视口时直接关闭菜单，防止下拉框悬浮在空中
          const rect = trigger.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) {
            closeMenu(false);
            return;
          }

          syncPanelPosition();

          // 滚动时动态同步背景主题
          const navbar = document.querySelector<HTMLElement>('[data-navbar]');
          const hero = document.querySelector<HTMLElement>('[data-hero]');
          const navState = navbar?.dataset.navState;
          const heroVisible = hero ? hero.getBoundingClientRect().bottom > 0 : false;
          const isMedia = navState === 'overlay' || (navState === 'auto' && heroVisible);
          
          setOverMedia((prev) => (prev !== isMedia ? isMedia : prev));
        });
      }
    };
    
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [open, syncPanelPosition, closeMenu]);

  const active =
    variant === 'more'
      ? groups.some((group) => group.active || group.children.some((child) => child.active))
      : items.some((item) => item.active);

  const focusRow = useCallback((index: number): void => {
    const count = rowCountRef.current;
    if (count === 0) return;
    const next = ((index % count) + count) % count;
    rowRefs.current[next]?.focus();
  }, []);

  const openMenu = useCallback((): void => {
    window.clearTimeout(closeTimer.current);
    const navbar = document.querySelector<HTMLElement>('[data-navbar]');
    const hero = document.querySelector<HTMLElement>('[data-hero]');
    const navState = navbar?.dataset.navState;
    const heroVisible = hero ? hero.getBoundingClientRect().bottom > 0 : false;
    setOverMedia(navState === 'overlay' || (navState === 'auto' && heroVisible));
    setClosing(false);
    setOpen(true);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (open || rowCount === 0) return;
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

  useEffect(() => {
    if (!open) return;
    const pending = pendingFocus.current;
    pendingFocus.current = null;
    if (pending !== null) {
      rowRefs.current[pending]?.focus();
    }
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onFocusIn = (event: FocusEvent): void => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (expandedGroup) {
          setExpandedGroup(null);
          return;
        }
        closeMenu(true);
        return;
      }
      if (event.key === 'Tab') {
        if (panelRef.current?.contains(document.activeElement)) {
          event.preventDefault();
          closeMenu(true);
          return;
        }
        closeMenu(false);
        return;
      }
      if (rowCountRef.current === 0) return;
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

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={panelId}
            ref={panelRef}
            className="acrylic acrylic--raised nav-dropdown-panel"
            role="menu"
            aria-label={label}
            data-acrylic-surface
            data-variant={variant}
            data-surface={overMedia ? 'media' : 'theme'}
            data-closing={closing ? 'true' : undefined}
            style={{
              ...(panelPosition ?? { top: 0, left: 0 }),
              position: 'fixed',
              zIndex: 9999,
              visibility: panelPosition ? 'visible' : 'hidden',
            }}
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
          </div>,
          document.body,
        )}
    </div>
  );
}
