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

/* ------------------------------------------------------------------ */
/* Page-provided entries (feature-spec §8)                            */
/* ------------------------------------------------------------------ */

/**
 * Minimal shape of a page that opted into the navigation.
 * `src/lib/pages.ts` produces `PageNavItem`, which is structurally compatible;
 * keeping the type here avoids pulling the page loader (and its content glob)
 * into the client bundles that import this module.
 */
export interface PageNavLink {
  label: string;
  /** Root-relative page path (`/links/`). */
  path: string;
}

/**
 * Append page-provided entries to the configured navigation.
 *
 * The explicit `siteConfig.nav.items` always wins: a page whose path already
 * exists in the configuration (trailing slash and query ignored) is skipped, so
 * no target renders twice. Page entries keep the order they arrive in — the
 * page loader already sorts them by `order` and then by path.
 */
export function mergeNavItems(
  configured: readonly NavItem[],
  pageLinks: readonly PageNavLink[],
): NavItem[] {
  const seen = new Set(configured.map((item) => normalizePath(item.href)));
  const merged: NavItem[] = [...configured];

  for (const link of pageLinks) {
    const key = normalizePath(link.path);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push({ label: link.label, href: link.path });
  }

  return merged;
}

/* ------------------------------------------------------------------ */
/* "More" panel groups (feature-spec §13)                             */
/* ------------------------------------------------------------------ */

/**
 * One overflow entry rendered as a collapsible group in the "more" panel.
 * The group's own page stays reachable as its first row, so an overflow item
 * with children never loses its `href`.
 */
export interface NavMenuGroup {
  label: string;
  href: string;
  external: boolean;
  active: boolean;
  /** Second level entries, in configured order. */
  children: NavMenuItem[];
}

/** Turn overflow entries into panel groups (one per top-level entry). */
export function toMenuGroups(entries: readonly NavEntry[]): NavMenuGroup[] {
  return entries.map((entry) => ({
    label: entry.label,
    href: entry.href,
    external: entry.external,
    active: entry.active,
    children: entry.children.map((child) => ({
      label: child.label,
      href: child.href,
      external: child.external,
      active: child.active,
      depth: 1 as const,
    })),
  }));
}

/** A focusable row inside an expanded group. */
export interface MorePanelRow {
  /** Position in DOM focus order across the whole panel. */
  index: number;
  item: NavMenuItem;
}

/** A rendered row of the "more" panel: a plain link or a collapsible group. */
export type MorePanelNode =
  | { kind: 'link'; index: number; item: NavMenuItem }
  | {
      kind: 'group';
      /** Index of the group trigger. */
      index: number;
      group: NavMenuGroup;
      expanded: boolean;
      /** DOM id of the group container (`aria-controls` target). */
      groupId: string;
      /** Rows inside the group; the first one is the group's own page. */
      rows: MorePanelRow[];
    };

/**
 * Build the renderable "more" panel rows and their DOM focus order.
 *
 * Pure on purpose: the panel and its keyboard model must agree on exactly which
 * rows are focusable, so indices are assigned in render order (trigger first,
 * then the group page, then the children) and the total count is returned with
 * the nodes.
 */
export function buildMorePanelNodes(
  groups: readonly NavMenuGroup[],
  expandedLabel: string | null,
  idPrefix: string,
): { nodes: MorePanelNode[]; rowCount: number } {
  const nodes: MorePanelNode[] = [];
  let cursor = 0;

  for (const group of groups) {
    const groupId = `${idPrefix}-group-${cursor}`;
    const triggerIndex = cursor;

    if (group.children.length === 0) {
      nodes.push({
        kind: 'link',
        index: cursor,
        item: {
          label: group.label,
          href: group.href,
          external: group.external,
          active: group.active,
          depth: 0,
        },
      });
      cursor += 1;
      continue;
    }

    cursor += 1; // the trigger row
    const expanded = expandedLabel === group.label;
    const rows: MorePanelRow[] = [];

    if (expanded) {
      rows.push({
        index: cursor,
        item: {
          label: group.label,
          href: group.href,
          external: group.external,
          active: group.active,
          depth: 0,
        },
      });
      cursor += 1;
      for (const child of group.children) {
        rows.push({ index: cursor, item: child });
        cursor += 1;
      }
    }

    nodes.push({ kind: 'group', index: triggerIndex, group, expanded, groupId, rows });
  }

  return { nodes, rowCount: cursor };
}

