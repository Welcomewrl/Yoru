// src/lib/pages.ts — page folders and page config resolved into routes.
import { unified } from '@astrojs/markdown-remark';
import type { MarkdownRenderer } from '@astrojs/markdown-remark';

import siteConfig from '../config/site.config';
import type { AuthorProfile, HeroMedia, HeroOverlay, PageTemplateId } from '../config/site.config';
import { rehypePlugins, remarkPlugins } from './markdown/pipeline';

export type { PageTemplateId };

/* --- page configuration --- */

/** A friend link shown by the `links` template. */
export interface FriendLink {
  /** Display name of the site or person. */
  name: string;
  /** Absolute URL; its domain is shown in the mono meta line. */
  url: string;
  /** One-line description; hidden when omitted. */
  description?: string;
  /** Optional 40px avatar (public path or absolute URL). */
  avatar?: string;
}

/** Page-level hero: a compact banner replacing the standard page header. */
export interface PageHeroConfig {
  /** Banner media. Images and GIFs render directly; a video needs `poster`. */
  media?: HeroMedia;
  /** Banner headline; defaults to the page title. */
  title?: string;
  /** Banner subtitle; defaults to the page description. */
  subtitle?: string;
  /** Per-page override of `siteConfig.hero.overlay`. */
  overlay?: Partial<HeroOverlay>;
}

/** Page navigation metadata merged into the configured nav. */
export interface PageNavConfig {
  /** Nav label; defaults to the page title. */
  label?: string;
  /** Sort weight, ascending; defaults to 100. */
  order?: number;
  /** Exclude the page from the automatic merge; defaults to false. */
  hidden?: boolean;
}

/** Page-level configuration written in `src/content/pages/<folder>/config.ts`. */
export interface PageConfig {
  /** Layout id from the template registry; omitted = `about`. */
  template?: PageTemplateId;
  /** Page title (browser tab + `<h1>`); omitted = template default title. */
  title?: string;
  /** Meta description and lead paragraph; omitted = `siteConfig.site.description`. */
  description?: string;
  /** Route slug; omitted = the folder name. */
  slug?: string;
  /** Page-level hero (compact banner); omitted = standard page header. */
  hero?: PageHeroConfig;
  /** Page navigation metadata; omitted pages skip the automatic merge. */
  nav?: PageNavConfig;
  /** Friend links for the `links` template. */
  links?: FriendLink[];
  /** Mono kicker above the title; omitted = template default kicker. */
  kicker?: string;
  /** Page-level author override (about template); omitted = siteConfig.site.author. */
  author?: Partial<AuthorProfile>;
}

/** Identity helper used by every page `config.ts`. */
export function definePageConfig(config: PageConfig): PageConfig {
  return config;
}

/* --- template registry --- */

/** Metadata the page shell and the navigation need about a template. */
export interface PageTemplateDefinition {
  id: PageTemplateId;
  /** Default `<h1>` when the page config omits `title`. */
  title: string;
  /** Default mono kicker above the title. */
  kicker: string;
  /** Default meta description when the page config omits one. */
  summary: string;
}

/** Built-in layout registry: one entry per template, with its defaults. */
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

/* --- page folders to definitions --- */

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

/** Eager globs over the page folders: `config.ts` and `content.md` are both optional. */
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

/** Slugs owned by real routes and static files; a page folder may not use them. */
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

/** Routes for `[...page].astro`: valid, non-reserved, de-duplicated slugs. */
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

/* --- resolved page (config merged with siteConfig) --- */

/** Banner media after normalisation (always a still image). */
export interface ResolvedPageHero {
  media: HeroMedia;
  /** Site overlay with the page's own values merged on top. */
  overlay: HeroOverlay;
  title: string;
  subtitle: string;
}

/** Resolved navigation metadata with defaults filled in. */
export interface ResolvedPageNav {
  /** Nav label used as NavItem.label. */
  label: string;
  /** Sort weight, ascending; ties fall back to the path. */
  order: number;
  /** Whether the page is excluded from the automatic merge. */
  hidden: boolean;
}

/** Default sort weight for pages that do not declare `order`. */
export const DEFAULT_PAGE_NAV_ORDER = 100;

/** One page entry for the automatic nav merge. */
export interface PageNavItem extends ResolvedPageNav {
  slug: string;
  path: string;
  /** Page title (after the config override), equal to `label` by default. */
  title: string;
}

/** Query options for {@link getPageNavItems}. */
export interface PageNavQuery {
  /** Include pages marked `hidden: true`; defaults to false. */
  includeHidden?: boolean;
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
  /** Navigation metadata; `null` when the page declares no `nav`. */
  nav: ResolvedPageNav | null;
  links: FriendLink[];
  /** Author card data: site default merged with the page override. */
  author: AuthorProfile;
  /** Raw Markdown body; render it with {@link renderPageContent}. */
  content: string;
}

/** Compact banners never autoplay: a video degrades to its poster. */
function toBannerMedia(media: HeroMedia): HeroMedia | null {
  if (media.type === 'image') {
    const src = media.src.trim();
    return src.length > 0 ? { type: 'image', src } : null;
  }
  const poster = (media.poster ?? '').trim();
  return poster.length > 0 ? { type: 'image', src: poster } : null;
}

/** Effective template and title of a page folder. */
interface PageIdentity {
  template: PageTemplateId;
  /** True when the page folder named its own template. */
  explicitTemplate: boolean;
  title: string;
}

function resolvePageIdentity(definition: PageDefinition): PageIdentity {
  const { config } = definition;
  const template: PageTemplateId = isPageTemplateId(config.template)
    ? config.template
    : DEFAULT_PAGE_TEMPLATE;
  const explicitTemplate = template === config.template;
  const title =
    config.title?.trim() || (explicitTemplate ? PAGE_TEMPLATES[template].title : definition.folder);
  return { template, explicitTemplate, title };
}

/** Fill in the nav defaults: label from the title, order 100, hidden false. */
function resolvePageNav(config: PageNavConfig | undefined, title: string): ResolvedPageNav {
  const order = config?.order;
  return {
    label: config?.label?.trim() || title,
    order: typeof order === 'number' && Number.isFinite(order) ? order : DEFAULT_PAGE_NAV_ORDER,
    hidden: config?.hidden === true,
  };
}

/** Pages that opted into the automatic nav merge, sorted by order then path. */
export function getPageNavItems(query: PageNavQuery = {}): PageNavItem[] {
  const includeHidden = query.includeHidden === true;
  const definitions = new Map(getPageDefinitions().map((definition) => [definition.slug, definition]));
  const items: PageNavItem[] = [];

  for (const route of getPageRoutes()) {
    const definition = definitions.get(route.slug);
    if (!definition?.config.nav) {
      continue;
    }
    const { title } = resolvePageIdentity(definition);
    const nav = resolvePageNav(definition.config.nav, title);
    if (nav.hidden && !includeHidden) {
      continue;
    }
    items.push({ ...nav, slug: route.slug, path: route.path, title });
  }

  return items.sort(
    (a, b) => a.order - b.order || a.path.localeCompare(b.path, siteConfig.site.lang),
  );
}

/** Merge a page folder with the site configuration; `null` for an unknown slug. */
export async function resolvePageConfig(slug: string): Promise<ResolvedPageConfig | null> {
  const definition = getPageDefinition(slug);
  if (!definition || !definition.slug || isReservedPageSlug(definition.slug)) {
    return null;
  }

  const { config } = definition;
  const { template, explicitTemplate, title } = resolvePageIdentity(definition);
  const templateDefaults = PAGE_TEMPLATES[template];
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
    nav: config.nav ? resolvePageNav(config.nav, title) : null,
    links: config.links ? [...config.links] : [],
    author: { ...siteConfig.site.author, ...(config.author ?? {}) },
    content: definition.content,
  };
}

/* --- markdown body --- */

let rendererPromise: Promise<MarkdownRenderer> | null = null;

/** Lazily created shared renderer: one pipeline and one highlighter for all pages. */
function getMarkdownRenderer(): Promise<MarkdownRenderer> {
  rendererPromise ??= unified({ remarkPlugins, rehypePlugins }).createRenderer({});
  return rendererPromise;
}

/** Render a page Markdown body to HTML with the site's Markdown pipeline. */
export async function renderPageContent(markdown: string): Promise<string> {
  if (markdown.trim().length === 0) {
    return '';
  }
  const renderer = await getMarkdownRenderer();
  const { code } = await renderer.render(markdown);
  return code;
}
