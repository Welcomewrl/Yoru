/**
 * External-link marks for article bodies (docs/feature-spec.md §3, §13
 * "Markdown": 外链判定).
 *
 * Rule: a link is external only when it is an absolute `http(s)` URL whose host
 * differs from `siteConfig.site.url`. Everything else — `mailto:`, `tel:`,
 * `#anchor`, relative paths, protocol-relative `//host/…` and absolute URLs on
 * the site's own host — stays untouched, so internal navigation keeps its
 * router semantics and never opens a new tab.
 *
 * External links additionally get `rel="noopener noreferrer"` (merging any
 * author-provided `rel` tokens) and the `prose-external-link` class, which
 * renders the ↗ marker from post/prose.css. Heading anchors added by
 * headings.ts are skipped explicitly: they are internal hash links by
 * construction and must not be treated as external even if a slug looks like
 * a URL.
 */
import type { Root } from 'hast';

import siteConfig from '../../config/site.config';
import { addClass, hasOwn, walkElements } from './walk';

/** Class that carries the visual "opens elsewhere" marker. */
export const EXTERNAL_LINK_CLASS = 'prose-external-link';

/** Host of the configured site origin; `undefined` when the URL is invalid. */
function resolveSiteHost(): string | undefined {
  try {
    return new URL(siteConfig.site.url).host;
  } catch {
    return undefined;
  }
}

const SITE_HOST = resolveSiteHost();

/**
 * Whether `href` must open in a new tab.
 *
 * Only `http`/`https` are considered: `mailto:`/`tel:` are handled by the OS,
 * `#hash` never leaves the page and relative paths belong to the site.
 */
export function isExternalHref(href: string, siteHost: string | undefined = SITE_HOST): boolean {
  if (!/^https?:\/\//i.test(href)) {
    return false;
  }
  try {
    const url = new URL(href);
    return url.host !== siteHost;
  } catch {
    return false;
  }
}

/** Add `target="_blank"` and the merged `rel` tokens to one link element. */
function markExternal(properties: Record<string, unknown>): void {
  properties.target = '_blank';
  const existing = typeof properties.rel === 'string' ? properties.rel.split(/\s+/).filter(Boolean) : [];
  const tokens = new Set([...existing, 'noopener', 'noreferrer']);
  properties.rel = [...tokens].join(' ');
}

/**
 * Rehype plugin: mark external body links.
 *
 * Runs after the heading-anchor plugin so anchor links already carry
 * `data-prose-anchor` and are skipped; internal links are left byte-identical.
 */
export function rehypeProseLinks() {
  return function rehypeProseLinksTransform(tree: Root): void {
    walkElements(tree, (element) => {
      if (element.tagName !== 'a') {
        return undefined;
      }
      const properties = element.properties ?? {};
      if (hasOwn(properties, 'dataProseAnchor')) {
        return undefined;
      }
      const href = properties.href;
      if (typeof href !== 'string' || !isExternalHref(href)) {
        return undefined;
      }
      markExternal(properties as Record<string, unknown>);
      addClass(element, EXTERNAL_LINK_CLASS);
      return undefined;
    });
  };
}

export default rehypeProseLinks;
