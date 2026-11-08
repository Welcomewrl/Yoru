/**
 * Comments resolution (docs/feature-spec.md §6).
 *
 * `siteConfig.comments` is a discriminated union:
 * - 'none'   → nothing at all is rendered: no container, no script, no request;
 * - 'giscus' → GitHub Discussions client (script + data-* attributes);
 * - 'waline' → self-hosted Waline server (CDN client + init script).
 *
 * Comments are only mounted by the post page, and a single post can opt out
 * with `comments: false` in its frontmatter. The `injections` system is
 * independent and never deduplicated: when a provider is active here, do not
 * inject the same provider script through `siteConfig.injections`.
 *
 * No nonce is generated for the inline scripts; strict CSP sites must allow the
 * provider origins and the inline init themselves.
 */
import siteConfig from '../config/site.config';
import type { GiscusCommentsConfig, WalineCommentsConfig } from '../config/site.config';

/** A provider that actually renders something ('none' is filtered out). */
export type ActiveComments = GiscusCommentsConfig | WalineCommentsConfig;

/**
 * The active provider for one post, or `null` when comments are off globally or
 * for that post.
 */
export function resolveComments(postEnabled: boolean): ActiveComments | null {
  if (!postEnabled || siteConfig.comments.provider === 'none') {
    return null;
  }
  return siteConfig.comments;
}

/** `data-*` attributes for the official giscus client script. */
export function getGiscusAttributes(config: GiscusCommentsConfig): Record<string, string> {
  return {
    'data-repo': config.repo,
    'data-repo-id': config.repoId,
    'data-category': config.category,
    'data-category-id': config.categoryId,
    'data-mapping': config.mapping,
    'data-strict': '0',
    'data-reactions-enabled': config.reactionsEnabled === false ? '0' : '1',
    'data-emit-metadata': '0',
    'data-input-position': config.inputPosition ?? 'bottom',
    'data-theme': config.theme ?? 'preferred_color_scheme',
    'data-lang': config.lang ?? 'zh-CN',
    'data-loading': 'lazy',
  };
}

/** Options for `Waline.init()`; omitted values fall back to Waline defaults. */
export interface WalineInitOptions {
  serverURL: string;
  lang: string;
  dark?: boolean | string;
  reaction?: boolean;
}

export function getWalineOptions(config: WalineCommentsConfig): WalineInitOptions {
  return {
    serverURL: config.serverURL,
    lang: config.lang ?? 'zh-CN',
    dark: config.dark,
    reaction: config.reaction,
  };
}
