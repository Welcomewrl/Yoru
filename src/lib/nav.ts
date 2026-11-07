import type { NavItem } from '../config/site.config';

/**
 * Navigation helpers (see docs/design-language.md §6.1).
 *
 * The navbar, the custom dropdown and the "more" overflow dropdown are all
 * derived from `siteConfig.nav.items` through the pure functions below, so the
 * configuration file stays the only place where navigation is declared.
 *
 * `NavEntry` is the serialisable shape handed to the React islands
 * (NavDropdown / NavDrawer): plain data only, no functions, no class instances.
 */

/** Result of splitting the configured top-level items. */
export interface NavPartition {
  /** Top-level items rendered inline in the bar. */
  visible: NavItem[];
  /** Top-level items pushed into the "more" dropdown, in configured order. */
  overflow: NavItem[];
}

/** A navigation target serialised for the interactive islands. */
export interface NavEntry {
  label: string;
  href: string;
  /** External links open in a new tab and get a visual marker. */
  external: boolean;
  /** Whether the target matches the current route. */
  active: boolean;
  /** Second level entries (never nested deeper, see NavItem.children). */
  children: NavEntry[];
}

/** One row inside a dropdown panel. */
export interface NavMenuItem {
  label: string;
  href: string;
  external: boolean;
  active: boolean;
  /** 0 = top-level entry, 1 = entry nested under it. */
  depth: 0 | 1;
}

const ABSOLUTE_URL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** True for `https://…`, `mailto:…`, `//cdn…` and any other absolute target. */
export function isExternalHref(href: string): boolean {
  return ABSOLUTE_URL.test(href);
}

/** Strip the query string / hash and the trailing slash (site-root aware). */
function normalizePath(value: string): string {
  const [pathname = ''] = value.split(/[?#]/);
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

/**
 * Whether `href` points at the current route.
 *
 * A section link such as `/posts` also matches its children (`/posts/hello`),
 * while the site root only matches itself. External targets are never active.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (isExternalHref(href) || !href.startsWith('/')) {
    return false;
  }
  const target = normalizePath(href);
  const current = normalizePath(pathname);
  if (target === '' || target === '/') {
    return current === '' || current === '/';
  }
  return current === target || current.startsWith(`${target}/`);
}

/**
 * Split the configured top-level items into inline items and overflow items.
 *
 * `threshold` is the maximum number of inline top-level entries: `0` disables
 * the overflow (everything stays inline) and a value greater than or equal to
 * the item count keeps everything inline as well. Overflow items keep their
 * configured order.
 */
export function partitionNavItems(items: readonly NavItem[], threshold: number): NavPartition {
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold >= items.length) {
    return { visible: [...items], overflow: [] };
  }
  const limit = Math.floor(threshold);
  return { visible: items.slice(0, limit), overflow: items.slice(limit) };
}

function toEntry(item: NavItem, pathname: string, allowChildren: boolean): NavEntry {
  const children = allowChildren ? (item.children ?? []).map((child) => toEntry(child, pathname, false)) : [];
  return {
    label: item.label,
    href: item.href,
    external: item.external === true,
    active: isActivePath(pathname, item.href),
    children,
  };
}

/** Serialise configured items for the islands, resolving the active state. */
export function toNavEntries(items: readonly NavItem[], pathname: string): NavEntry[] {
  return items.map((item) => toEntry(item, pathname, true));
}

/**
 * Flatten entries (plus their children) into the flat rows consumed by a
 * dropdown panel. Passing a single entry yields the entry followed by its
 * children, which is how a custom dropdown keeps `NavItem.href` reachable.
 */
export function toMenuEntries(entries: readonly NavEntry[]): NavMenuItem[] {
  const rows: NavMenuItem[] = [];
  for (const entry of entries) {
    rows.push({
      label: entry.label,
      href: entry.href,
      external: entry.external,
      active: entry.active,
      depth: 0,
    });
    for (const child of entry.children) {
      rows.push({
        label: child.label,
        href: child.href,
        external: child.external,
        active: child.active,
        depth: 1,
      });
    }
  }
  return rows;
}
