/**
 * Page template system: page folders + page-level configuration become routes.
 *
 * A page is a folder under `src/content/pages/`:
 *
 * ```
 * src/content/pages/about/config.ts   // page-level configuration (this module)
 * src/content/pages/about/content.md  // optional Markdown body
 * ```
 *
 * The folder name is the route segment (`/about/`), the template decides the
 * layout, and nothing in the core code has to change to add a page: create the
 * folder, run the build, the route exists. This module is the only place that
 * reads those folders (`import.meta.glob`, eager, build time) and the only place
 * that merges a page with `siteConfig`.
 *
 * Contract (docs/feature-spec.md §8): a page folder only produces a route — it
 * never appears in the navigation by itself, and it can never shadow a real
 * route (`/page/*`, `/404`, `/posts/*`, `/tags/*`, `/categories/*`, static
 * assets). See {@link isReservedPageSlug}.
 *
 * Markdown is rendered through the project's own unified pipeline
 * (`src/lib/markdown/pipeline.ts`), so page bodies support exactly the same
 * Markdown, math delimiters and highlighting as posts — one pipeline, no drift.
 */
import { unified } from '@astrojs/markdown-remark';
import type { MarkdownRenderer } from '@astrojs/markdown-remark';

import siteConfig from '../config/site.config';
import type { HeroMedia, HeroOverlay, PageTemplateId } from '../config/site.config';
import { rehypePlugins, remarkPlugins } from './markdown/pipeline';

export type { PageTemplateId };

/* ------------------------------------------------------------------ */
/* Page-level configuration                                           */
/* ------------------------------------------------------------------ */

/** A friend link shown by the `links` template (data lives in config.ts). */
export interface FriendLink {
  /** Display name of the site or person. */
  name: string;
  /** Absolute URL; the domain is derived from it for the mono meta line. */
  url: string;
  /** One-line description; hidden when omitted. */
  description?: string;
  /** Optional 40px avatar (public path or absolute URL). */
  avatar?: string;
}

/**
 * Page-level hero: when `media` is set the standard page header is replaced by
 * a compact banner (42vh). Everything else is optional.
 */
export interface PageHeroConfig {
  /** Banner media. Images and GIFs render directly; a video needs `poster`. */
  media?: HeroMedia;
  /** Banner headline; defaults to the page title. */
  title?: string;
  /** Banner subtitle; defaults to the page description. */
  subtitle?: string;
  /** Per-page override of `siteConfig.hero.overlay` (any subset of the four). */
  overlay?: Partial<HeroOverlay>;
}

/**
 * Page-level configuration written in `src/content/pages/<folder>/config.ts`.
 *
 * Every field is optional: a folder that only contains `content.md` still
 * becomes a page (generic Markdown template, title from the template default).
 */
export interface PageConfig {
  /**
   * Layout id from the template registry; omitted = `about`, the generic
   * Markdown page. This is what makes fully custom pages possible without
   * touching the theme code.
   */
  template?: PageTemplateId;
  /** Page title (browser tab + `<h1>`); omitted = template default title. */
  title?: string;
  /** Meta description and lead paragraph; omitted = `siteConfig.site.description`. */
  description?: string;
  /**
   * Route slug; omitted = the folder name. Use `docs/intro` for a nested route.
   * Reserved slugs are ignored (see {@link isReservedPageSlug}).
   */
  slug?: string;
  /** Page-level hero (compact banner); omitted = standard page header. */
  hero?: PageHeroConfig;
  /** Friend links for the `links` template. */
  links?: FriendLink[];
  /** Mono kicker above the title; omitted = template default kicker. */
  kicker?: string;
}

/**
 * Identity helper used by every `config.ts`, exactly like `defineCollection`.
 *
 * Declared as a hoisted function on purpose: page configs are imported eagerly
 * by this module and import this helper back, so the binding must already be
 * initialized when the config module body runs (a `const` arrow would be in the
 * temporal dead zone during that cycle).
 */
export function definePageConfig(config: PageConfig): PageConfig {
  return config;
}

/* ------------------------------------------------------------------ */
/* Template registry                                                  */
/* ------------------------------------------------------------------ */

/** Everything the page shell and the navigation need to know about a template. */
export interface PageTemplateDefinition {
  id: PageTemplateId;
  /** Default `<h1>` when the page config omits `title`. */
  title: string;
  /** Default mono kicker above the title. */
  kicker: string;
  /** Default meta description when the page config omits one. */
  summary: string;
}

/**
 * Template registry: the single list of built-in layouts and their defaults.
 *
 * The rendered components live in `src/components/page/<Name>Template.astro`
 * and are dispatched by `src/components/page/PageTemplate.astro`; this table is
 * the metadata half (titles, kickers, descriptions) so a page config only has
 * to say `template: 'archive'`.
 */
export const PAGE_TEMPLATES: Record<PageTemplateId, PageTemplateDefinition> = {
  about: {
    id: 'about',
    title: '关于',
    kicker: 'about',
    summary: '关于这个站点与它的作者。',
  },
  links: {
    id: 'links',
    title: '友链',
    kicker: 'links',
    summary: '一路同行的人们。',
  },
  list: {
    id: 'list',
    title: '全部文章',
    kicker: 'posts',
    summary: '按发布时间倒序排列的全部文章。',
  },
  categories: {
    id: 'categories',
    title: '分类',
    kicker: 'categories',
    summary: '按主题归档的全部文章。',
  },
  tags: {
    id: 'tags',
    title: '标签',
    kicker: 'tags',
    summary: '全部标签与它们的文章。',
  },
  archive: {
    id: 'archive',
    title: '归档',
    kicker: 'archives',
    summary: '按年份与月份排列的时间轴。',
  },
};

/** Template used when a page folder does not name one (generic Markdown page). */
export const DEFAULT_PAGE_TEMPLATE: PageTemplateId = 'about';

/** Runtime guard so a mistyped template in a page config falls back safely. */
export function isPageTemplateId(value: unknown): value is PageTemplateId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PAGE_TEMPLATES, value);
}

/* ------------------------------------------------------------------ */
/* Page folders → definitions                                         */
/* ------------------------------------------------------------------ */

/** A page folder after the eager glob, before merging with `siteConfig`. */
export interface PageDefinition {
  /** Directory under `src/content/pages/`. */
  folder: string;
  /** Route slug (`about`, `docs/intro`). */
  slug: string;
  /** Root-relative path with trailing slash (`/about/`). */
  path: string;
  config: PageConfig;
  /** Raw Markdown body, empty when the folder has no `content.md`. */
  content: string;
}

/** Page routes exposed by `[...page].astro`. */
export interface PageRoute {
  slug: string;
  path: string;
}

interface PageConfigModule {
  default?: PageConfig;
}

/**
 * Eager globs: the page folders are read at build time, so a new folder is a
 * new route without any registry to update. Both files are optional on their
 * own — a folder with only `content.md` still renders.
 */
const configModules = import.meta.glob<PageConfigModule>('../content/pages/*/config.ts', {
  eager: true,
});
const contentModules = import.meta.glob<string>('../content/pages/*/content.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

/** `…/pages/<folder>/(config.ts|content.md)` → `<folder>`. */
const FOLDER_PATTERN = /\/content\/pages\/([^/]+)\/(?:config\.ts|content\.md)$/;

function folderFromPath(path: string): string | null {
  const match = FOLDER_PATTERN.exec(path);
  return match ? match[1] : null;
}

/** Lower-case, dash-separated slug; keeps CJK, drops path-breaking characters. */
function normalizePageSlug(raw: string): string {
  return raw
    .normalize('NFKC')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map((segment) =>
      segment
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[/?#%\\]/g, ''),
    )
    .filter((segment) => segment.length > 0)
    .join('/');
}

/** Root-relative path of a page slug; always ends with a slash. */
export function toPagePath(slug: string): string {
  return `/${slug}/`;
}

/**
 * Slugs owned by real routes and static files; a page folder may not use them.
 *
 * - `page/*` is the paginated home feed, `posts/*` the article route,
 *   `tags/*` / `categories/*` the taxonomy detail routes;
 * - the rest are static endpoints/assets that must never be shadowed.
 */
const RESERVED_SLUGS = new Set([
  '404',
  'page',
  'images',
  'media',
  'fonts',
  'assets',
  'favicon.ico',
  'favicon.svg',
  'robots.txt',
  'rss.xml',
  'search',
  'search-index.json',
  'sitemap-index.xml',
  'sitemap-0.xml',
]);

/** Prefixes whose whole subtree belongs to another route. */
const RESERVED_PREFIXES = ['page/', 'posts/', 'tags/', 'categories/'] as const;

/** Whether a page slug would shadow a real route (and must be skipped). */
export function isReservedPageSlug(slug: string): boolean {
  if (slug.length === 0) {
    return true;
  }
  if (RESERVED_SLUGS.has(slug)) {
    return true;
  }
  return RESERVED_PREFIXES.some((prefix) => slug.startsWith(prefix));
}

let definitionsCache: PageDefinition[] | null = null;

function buildDefinitions(): PageDefinition[] {
  const folders = new Set<string>();
  for (const path of Object.keys(configModules)) {
    const folder = folderFromPath(path);
    if (folder) {
      folders.add(folder);
    }
  }
  for (const path of Object.keys(contentModules)) {
    const folder = folderFromPath(path);
    if (folder) {
      folders.add(folder);
    }
  }

  const definitions: PageDefinition[] = [];
  for (const folder of folders) {
    const configPath = Object.keys(configModules).find((path) => folderFromPath(path) === folder);
    const config = (configPath ? configModules[configPath]?.default : undefined) ?? {};
    const content = Object.entries(contentModules).find(
      ([path]) => folderFromPath(path) === folder,
    )?.[1];
    const slug = normalizePageSlug(config.slug ?? folder);

    definitions.push({
      folder,
      slug,
      path: toPagePath(slug),
      config,
      content: typeof content === 'string' ? content : '',
    });
  }

  return definitions.sort((a, b) => a.slug.localeCompare(b.slug, siteConfig.site.lang));
}

/** Every page folder, sorted by slug (slug may still be empty/reserved). */
export function getPageDefinitions(): PageDefinition[] {
  definitionsCache ??= buildDefinitions();
  return definitionsCache;
}

/**
 * Routes for `[...page].astro`: valid, non-reserved, de-duplicated slugs.
 *
 * Reserved slugs and empty slugs are dropped here instead of throwing, so a
 * stray folder can never break the build or shadow `/posts/…`.
 */
export function getPageRoutes(): PageRoute[] {
  const seen = new Set<string>();
  const routes: PageRoute[] = [];

  for (const definition of getPageDefinitions()) {
    if (!definition.slug || isReservedPageSlug(definition.slug) || seen.has(definition.slug)) {
      continue;
    }
    seen.add(definition.slug);
    routes.push({ slug: definition.slug, path: definition.path });
  }

  return routes;
}

/** One page folder by its route slug; `null` when the slug is unknown. */
export function getPageDefinition(slug: string): PageDefinition | null {
  const normalized = normalizePageSlug(slug);
  return getPageDefinitions().find((definition) => definition.slug === normalized) ?? null;
}

/* ------------------------------------------------------------------ */
/* Resolved page (config merged with siteConfig)                      */
/* ------------------------------------------------------------------ */

/** Banner media after normalisation (always a still image, see below). */
export interface ResolvedPageHero {
  media: HeroMedia;
  /** Site overlay with the page's own values merged on top. */
  overlay: HeroOverlay;
  title: string;
  subtitle: string;
}

/** A page ready to render: config merged with `siteConfig` defaults. */
export interface ResolvedPageConfig {
  slug: string;
  path: string;
  template: PageTemplateId;
  title: string;
  description: string;
  kicker: string;
  /** Icon name from `siteConfig.pages.templateIcons` (see src/config/page-icons.ts). */
  iconName: string;
  /** Banner model, or `null` for the standard page header. */
  hero: ResolvedPageHero | null;
  links: FriendLink[];
  /** Raw Markdown body; render it with {@link renderPageContent}. */
  content: string;
}

/**
 * Compact banners are still windows: they never autoplay, never carry controls
 * and never animate (§10.2 keeps them quieter than the home hero), so a video
 * degrades to its poster. Without a poster there is nothing honest to show and
 * the page falls back to the standard header.
 */
function toBannerMedia(media: HeroMedia): HeroMedia | null {
  if (media.type === 'image') {
    const src = media.src.trim();
    return src.length > 0 ? { type: 'image', src } : null;
  }
  const poster = (media.poster ?? '').trim();
  return poster.length > 0 ? { type: 'image', src: poster } : null;
}

/**
 * Merge a page folder with the site configuration.
 *
 * Precedence is always page → template default → site default, and the
 * returned object is a new plain object: callers never mutate the eager glob.
 *
 * @returns `null` for an unknown or reserved slug.
 */
export async function resolvePageConfig(slug: string): Promise<ResolvedPageConfig | null> {
  const definition = getPageDefinition(slug);
  if (!definition || !definition.slug || isReservedPageSlug(definition.slug)) {
    return null;
  }

  const { config } = definition;
  /**
   * A page that names its template inherits that template's copy (the archives
   * page is titled 「归档」 without writing it down); a page that does not is a
   * free-form custom page, so it falls back to its own folder name instead of
   * borrowing the about template's title.
   */
  const template: PageTemplateId = isPageTemplateId(config.template)
    ? config.template
    : DEFAULT_PAGE_TEMPLATE;
  /** True when the page folder named its own template (see the copy below). */
  const explicitTemplate = template === config.template;
  const templateDefaults = PAGE_TEMPLATES[template];
  const title = config.title?.trim() || (explicitTemplate ? templateDefaults.title : definition.folder);
  const description =
    config.description?.trim() ||
    (explicitTemplate ? templateDefaults.summary : siteConfig.site.description);

  const bannerMedia = config.hero?.media ? toBannerMedia(config.hero.media) : null;
  const hero: ResolvedPageHero | null = bannerMedia
    ? {
        media: bannerMedia,
        overlay: { ...siteConfig.hero.overlay, ...(config.hero?.overlay ?? {}) },
        title: config.hero?.title?.trim() || title,
        subtitle: config.hero?.subtitle?.trim() || description,
      }
    : null;

  return {
    slug: definition.slug,
    path: definition.path,
    template,
    title,
    description,
    kicker: config.kicker?.trim() || (explicitTemplate ? templateDefaults.kicker : 'page'),
    iconName: siteConfig.pages.templateIcons[template],
    hero,
    links: config.links ? [...config.links] : [],
    content: definition.content,
  };
}

/* ------------------------------------------------------------------ */
/* Markdown body                                                      */
/* ------------------------------------------------------------------ */

let rendererPromise: Promise<MarkdownRenderer> | null = null;

/** Lazily created shared renderer: one pipeline, one highlighter for all pages. */
function getMarkdownRenderer(): Promise<MarkdownRenderer> {
  rendererPromise ??= unified({ remarkPlugins, rehypePlugins }).createRenderer({});
  return rendererPromise;
}

/**
 * Render a page Markdown body to HTML with the site's Markdown pipeline.
 *
 * Page bodies deliberately share the post pipeline (math delimiters, GFM,
 * build-time highlighting), so an author can paste the same Markdown into a
 * page or a post and get the same result.
 *
 * @returns `''` for an empty body, so templates can skip the container.
 */
export async function renderPageContent(markdown: string): Promise<string> {
  if (markdown.trim().length === 0) {
    return '';
  }
  const renderer = await getMarkdownRenderer();
  const { code } = await renderer.render(markdown);
  return code;
}
