// src/config/site.config.ts — theme configuration: every tunable value in one place.
// Field details: docs/customization.md. Page-level overrides: src/content/pages/<folder>/config.ts.

/* --- Site ------------------------------------------------------------------ */

/** Page template identifiers. */
export type PageTemplateId = 'about' | 'links' | 'list' | 'categories' | 'tags' | 'archive';

/** Social link shown in the home sidebar. */
export interface SocialLink {
  /** Visible label. */
  label: string;
  /** Absolute URL, site path or mailto:. */
  href: string;
}

/** Author profile. */
export interface AuthorProfile {
  /** Display name (sidebar and footer). */
  name: string;
  /** One-line bio; empty string hides it. */
  bio: string;
  /** Avatar path under public/ or absolute URL. */
  avatar: string;
  /** Social links; empty array hides the section. */
  socials: SocialLink[];
}

/** Site identity: head metadata, language and icon. */
export interface SiteMeta {
  /** Deployment origin without trailing slash. */
  url: string;
  /** Site name (title suffix, nav brand, og:site_name). */
  title: string;
  /** Home subtitle. */
  subtitle: string;
  /** Default meta description. */
  description: string;
  /** `<html lang>`, og:locale and date locale. */
  lang: string;
  /** Favicon path under public/. */
  favicon: string;
  author: AuthorProfile;
}

/* --- Theme ----------------------------------------------------------------- */

/** Colour scheme the site starts in. */
export type ThemeMode = 'system' | 'light' | 'dark';

/** Title bar (fixed nav surface) colours and blur. */
export interface TitleBarConfig {
  /** Background colour; default follows the theme tokens. */
  background: string;
  /** Text colour; default follows the theme tokens. */
  textColor: string;
  /** Background opacity, 0–1. */
  opacity: number;
  /** backdrop-filter blur radius. */
  blur: string;
}

/** Appearance: default mode, brand colours, title bar material. */
export interface ThemeConfig {
  /** First-visit mode; later visits follow the stored choice. */
  defaultMode: ThemeMode;
  /** Primary colour for links, buttons and focus. */
  primaryColor: string;
  /** Accent colour for highlights and decoration. */
  accentColor: string;
  titleBar: TitleBarConfig;
}

/* --- Navigation ------------------------------------------------------------ */

/** One navigation entry; `children` renders a second-level dropdown. */
export interface NavItem {
  /** Visible label. */
  label: string;
  /** Site path or absolute URL. */
  href: string;
  /** Open in a new tab with an external marker. */
  external?: boolean;
  /** Second-level entries; one level only. */
  children?: NavItem[];
}

/** Top-level navigation and its overflow behaviour. */
export interface NavConfig {
  /** Entries in display order. */
  items: NavItem[];
  /** Label of the overflow dropdown. */
  moreLabel: string;
  /** Maximum inline entries; 0 disables the overflow. */
  moreThreshold: number;
}

/* --- Hero ------------------------------------------------------------------ */

/** Optional hero call-to-action. */
export interface HeroCta {
  label: string;
  href: string;
}

/** Hero media kind. */
export type HeroMediaType = 'image' | 'video';

/** Hero media window. */
export interface HeroMedia {
  type: HeroMediaType;
  /** Path under public/ or absolute URL; empty means no media. */
  src: string;
  /** Video poster (also the reduced-motion fallback). */
  poster?: string;
}

/** Hero readability layers; strengths are 0–1. */
export interface HeroOverlay {
  /** Full-frame ambient dim; keep ≤ 0.2. */
  ambient: number;
  /** Bottom scrim mode. */
  scrim: 'bottom' | 'none';
  /** Scrim opacity at its darkest point. */
  strength: number;
  /** Corner vignette strength. */
  vignette: number;
}

/** Hero copy, media and readability layers. */
export interface HeroConfig {
  /** Hero headline; empty renders only the subtitle. */
  title: string;
  /** Hero subtitle. */
  subtitle: string;
  media: HeroMedia;
  overlay: HeroOverlay;
  /** Optional action button; omit to render none. */
  cta?: HeroCta;
}

/* --- Layout ---------------------------------------------------------------- */

/** Content width and sidebar placement. */
export interface LayoutConfig {
  /** Content max width (CSS length). */
  maxWidth: string;
  /** Sidebar side on desktop. */
  sidebarPosition: 'right' | 'left';
  /** Render the home sidebar. */
  showSidebar: boolean;
}

/* --- Posts ----------------------------------------------------------------- */

/** Cover behaviour shared by cards and the article header. */
export interface PostCoverConfig {
  /** object-fit for cover frames. */
  fit: 'cover' | 'contain' | 'fill';
  /** object-position for cover frames. */
  position: 'center' | 'top' | 'bottom';
  /** Pointer effect on list covers. */
  effect: 'parallax' | 'zoom' | 'none';
}

/** Pagination, article footer and TOC. */
export interface PostConfig {
  /** Posts per page. */
  perPage: number;
  /** Render previous/next links. */
  showPrevNext: boolean;
  /** Show the reading-progress bar on article pages. */
  readingProgress: boolean;
  /** Related-post count under an article; 0 disables the section. */
  relatedPosts: number;
  /** Click a prose image to open the full-size preview. */
  imageZoom: boolean;
  toc: {
    /** Render the article TOC. */
    enabled: boolean;
  };
  cover: PostCoverConfig;
}

/* --- Markdown -------------------------------------------------------------- */

/** Markdown renderer: built-in pipeline or MDX. */
export type MarkdownRenderer = 'astro' | 'mdx';

/** Renderer selection. */
export interface MarkdownConfig {
  renderer: MarkdownRenderer;
}

/* --- Math ------------------------------------------------------------------ */

/** Math engine: KaTeX HTML or MathJax SVG. */
export type MathEngine = 'katex' | 'mathjax';

/** Math switches. */
export interface MathConfig {
  /** Mount the math plugins at build time. */
  enabled: boolean;
  /** Engine, read only when enabled. */
  engine: MathEngine;
}

/* --- Comments -------------------------------------------------------------- */

/** giscus discussion mapping. */
export type GiscusMapping = 'pathname' | 'url' | 'title' | 'og:title' | 'specific' | 'number';

/** giscus built-in themes. */
export type GiscusTheme =
  | 'light'
  | 'dark'
  | 'dark_dimmed'
  | 'dark_high_contrast'
  | 'preferred_color_scheme'
  | 'transparent_dark';

/** Comments disabled: no container, script or request. */
export interface NoCommentsConfig {
  provider: 'none';
}

/** giscus (GitHub Discussions) comments. */
export interface GiscusCommentsConfig {
  provider: 'giscus';
  /** Repository as "owner/repo". */
  repo: string;
  /** Repository id. */
  repoId: string;
  /** Discussion category name. */
  category: string;
  /** Category id. */
  categoryId: string;
  mapping: GiscusMapping;
  /** UI language; default "zh-CN". */
  lang?: string;
  /** Client theme; default "preferred_color_scheme". */
  theme?: GiscusTheme;
  /** Show reaction buttons; default true. */
  reactionsEnabled?: boolean;
  /** Input position; default "bottom". */
  inputPosition?: 'top' | 'bottom';
}

/** Waline comments. */
export interface WalineCommentsConfig {
  provider: 'waline';
  /** Waline server URL. */
  serverURL: string;
  /** UI language; default "zh-CN". */
  lang?: string;
  /** Dark mode flag, selector, or "auto". */
  dark?: boolean | string;
  /** Show reactions; default true. */
  reaction?: boolean;
}

/** Comment provider selection. */
export type CommentsConfig = NoCommentsConfig | GiscusCommentsConfig | WalineCommentsConfig;

/* --- Injections ------------------------------------------------------------ */

/** Injection mount point. */
export type InjectionPosition = 'head' | 'body-start' | 'body-end' | 'footer';

/** Injection kind. */
export type InjectionType = 'inline' | 'module' | 'npm';

interface InjectionEntryBase {
  position: InjectionPosition;
}

interface ScriptInjectionBase extends InjectionEntryBase {
  attributes?: Record<string, string>;
}

/** Raw HTML fragment. */
export interface InlineInjectionEntry extends InjectionEntryBase {
  type: 'inline';
  content: string;
}

/** External module script. */
export interface ModuleInjectionEntry extends ScriptInjectionBase {
  type: 'module';
  src: string;
}

/** File inlined from node_modules (.css → <style>, other → <script>). */
export interface NpmInjectionEntry extends ScriptInjectionBase {
  type: 'npm';
  package: string;
  /** File inside the package; defaults to its module/browser/main entry. */
  file?: string;
}

/** One injection entry. */
export type InjectionEntry = InlineInjectionEntry | ModuleInjectionEntry | NpmInjectionEntry;

/* --- Player ---------------------------------------------------------------- */

/** Music player provider. */
export type PlayerProvider = 'aplayer' | 'meting';

/** One APlayer track; `url` accepts an absolute URL or a /public path. */
export interface PlayerAudio {
  name: string;
  artist?: string;
  url: string;
  cover?: string;
  lrc?: string;
}

/** MetingJS playlist source (server/type/id are the Meting API fields). */
export interface PlayerMeting {
  /** Meting API endpoint; omit for the public API. */
  api?: string;
  /** Music platform: netease, tencent, kugou, xiami, baidu. */
  server: string;
  /** Playlist kind: playlist, song, album, search, artist. */
  type: string;
  /** Platform id (playlist id, song id, …). */
  id: string;
  /** `auto` lets Meting expand the response into a track list. */
  auto?: string;
}

/** Site-wide fixed music player. */
export interface PlayerConfig {
  /** Mount the player (libraries load only when true). */
  enabled: boolean;
  provider: PlayerProvider;
  /** Fixed corner of the mini player. */
  position: 'bottom-right' | 'bottom-left';
  /** Start collapsed to the mini bar. */
  mini: boolean;
  /** Initial volume, 0–1. */
  volume: number;
  /** Accent colour for APlayer controls. */
  theme: string;
  /** localStorage key for volume and playlist state. */
  storageKey: string;
  /** Tracks for provider `aplayer`; ignored by meting. */
  audio: PlayerAudio[];
  /** Playlist source for provider `meting`. */
  meting?: PlayerMeting;
}

/* --- Footer ---------------------------------------------------------------- */

/** Footer link. */
export interface FooterLink {
  label: string;
  href: string;
}

/** Footer copy, links and copyright. */
export interface FooterConfig {
  /** Footer line; empty hides it. */
  text: string;
  /** Footer links; empty array hides the row. */
  links: FooterLink[];
  /** Render the copyright line. */
  showCopyright: boolean;
  /** Copyright start year. */
  since: number;
}

/* --- Pages ----------------------------------------------------------------- */

/** Per-template icons, resolved by src/config/page-icons.ts. */
export interface PagesConfig {
  templateIcons: Record<PageTemplateId, string>;
}

/* --- SEO ------------------------------------------------------------------- */

/** Build-time sitemap, feed and robots switches. */
export interface SeoConfig {
  sitemap: boolean;
  feed: boolean;
  feedMaxItems: number;
}

/* --- i18n ------------------------------------------------------------------ */

/** One article translation language. */
export interface I18nLanguage {
  /** BCP 47 code, used as content directory and URL segment. */
  code: string;
  /** Label shown in the language switch. */
  label: string;
}

/** Optional per-article translations. */
export interface I18nConfig {
  /** First entry is the default language; one entry disables i18n. */
  languages: I18nLanguage[];
}

/* --- Aggregate ------------------------------------------------------------- */

/** Every configuration section. */
export interface SiteConfig {
  site: SiteMeta;
  theme: ThemeConfig;
  nav: NavConfig;
  hero: HeroConfig;
  layout: LayoutConfig;
  posts: PostConfig;
  markdown: MarkdownConfig;
  math: MathConfig;
  comments: CommentsConfig;
  injections: InjectionEntry[];
  player: PlayerConfig;
  footer: FooterConfig;
  pages: PagesConfig;
  seo: SeoConfig;
  i18n: I18nConfig;
}

const siteConfig: SiteConfig = {
  site: {
    url: 'https://yoru.example.com',
    title: 'Yoru',
    subtitle: '夜色为纸，代码为光。',
    description:
      'Yoru 是一个可配置的 Astro 博客主题：悬浮亚克力质感、明暗主题、配置驱动的导航与首页、内容管线、页面模板、评论与插件注入。',
    lang: 'zh-CN',
    favicon: '/favicon.svg',
    author: {
      name: 'Yoru',
      bio: '记录夜色里的代码、光与文字。',
      avatar: '/images/avatar.svg',
      socials: [
        { label: 'GitHub', href: 'https://github.com/' },
        { label: '邮箱', href: 'mailto:hello@example.com' },
      ],
    },
  },

  hero: {
    title: 'Yoru',
    subtitle: '把夜色写成光。',
    media: {
      type: 'image',
      src: '/images/hero/demo-photo.jpg',
    },
    overlay: {
      ambient: 0.12,
      scrim: 'bottom',
      strength: 0.55,
      vignette: 0.25,
    },
    cta: {
      label: '开始阅读',
      href: '/posts',
    },
  },

  markdown: {
    renderer: 'astro',
  },

  footer: {
    text: 'Yoru · 在夜色里写字。',
    links: [
      { label: '关于', href: '/about' },
      { label: '友链', href: '/links' },
    ],
    showCopyright: true,
    since: 2025,
  },

  // Provider templates: docs/customization.md (comments section).
  comments: {
    provider: 'none',
  },

  // Example setup: docs/customization.md (player section).
  player: {
    enabled: false,
    provider: 'aplayer',
    position: 'bottom-left',
    mini: false,
    volume: 0.7,
    theme: '#5b74e8',
    storageKey: 'yoru-player',
    audio: [],
  },

  theme: {
    defaultMode: 'system',
    primaryColor: '#5b74e8',
    accentColor: '#8f7cf2',
    titleBar: {
      background: 'var(--color-titlebar-bg)',
      textColor: 'var(--color-titlebar-text)',
      opacity: 0.55,
      blur: '18px',
    },
  },

  nav: {
    items: [
      { label: '首页', href: '/' },
      {
        label: '文章',
        href: '/posts',
        children: [
          { label: '归档', href: '/archives' },
          { label: '分类', href: '/categories' },
          { label: '标签', href: '/tags' },
        ],
      },
      { label: '友链', href: '/links' },
      { label: '关于', href: '/about' },
    ],
    moreLabel: '更多',
    moreThreshold: 5,
  },

  layout: {
    maxWidth: '70rem',
    sidebarPosition: 'right',
    showSidebar: true,
  },

  posts: {
    perPage: 6,
    showPrevNext: true,
    readingProgress: true,
    relatedPosts: 3,
    imageZoom: true,
    toc: {
      enabled: true,
    },
    cover: {
      fit: 'cover',
      position: 'center',
      effect: 'zoom',
    },
  },

  math: {
    enabled: true,
    engine: 'katex',
  },

  // Injection examples: docs/customization.md (injections section).
  injections: [],

  pages: {
    templateIcons: {
      about: 'user',
      links: 'link',
      list: 'list',
      categories: 'folder',
      tags: 'tag',
      archive: 'archive',
    },
  },

  seo: {
    sitemap: true,
    feed: true,
    feedMaxItems: 20,
  },

  i18n: {
    languages: [
      { code: 'zh-CN', label: '中文' },
      { code: 'en', label: 'EN' },
    ],
  },
};

export default siteConfig;
