// src/lib/markdown/links.ts — external-link marks for article bodies.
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

/** Whether `href` must open in a new tab. */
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

/** Rehype plugin: mark external body links. */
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
