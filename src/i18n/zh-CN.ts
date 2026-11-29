// src/i18n/zh-CN.ts — canonical zh-CN UI dictionary.
import type { DeepDictionary } from './types';

export const zhCN = {
  /* --- nav --- */
  nav: {
    /** Navbar `<nav>` accessible name (components/nav/Navbar.astro). */
    mainLabel: '主导航',
    /** Overflow trigger fallback for `siteConfig.nav.moreLabel`. */
    more: '更多',
    /** Screen-reader hint appended to external nav links (components/nav/NavLink.astro). */
    externalHint: '（在新标签页打开）',
    /** Mobile drawer (components/nav/NavDrawer.tsx). */
    drawer: {
      /** Hamburger button accessible name. */
      open: '打开导航菜单',
      /** Panel `aria-label` (role="dialog"). */
      label: '导航菜单',
      /** Visible panel title. */
      title: '菜单',
      /** Close button accessible name. */
      close: '关闭导航菜单',
      /** Expand button of a parent entry; `{label}` is the entry text. */
      expand: '展开{label}',
      /** Collapse button of a parent entry; `{label}` is the entry text. */
      collapse: '收起{label}',
      /** Drawer footer label in front of the theme toggle. */
      theme: '主题',
    },
  },

  /* --- search --- */
  search: {
    /** Search trigger `aria-label` and the drawer's visible search label. */
    trigger: '搜索',
    /** Dialog `aria-label`. */
    dialogLabel: '站内搜索',
    /** Input `aria-label`. */
    inputLabel: '搜索文章',
    /** Input `placeholder`. */
    placeholder: '搜索标题、标签、分类或小标题',
    /** Close button accessible name. */
    close: '关闭搜索',
    /** Result list `aria-label` (role="listbox"). */
    listLabel: '搜索结果',
    /** Idle hint inside the dialog before a query is typed. */
    emptyHint: '输入关键词开始检索 · ↑↓ 选择 · Enter 打开',
    /** Hint shown when a query has no hits. */
    emptyResultHint: '没有匹配结果。仅检索标题、标签、分类、小标题与描述，正文不参与检索。',
    /** Visible loading message. */
    loading: '正在加载索引…',
    /** `aria-live` announcement while the index loads. */
    loadingAnnounce: '正在加载搜索索引',
    /** Visible failure message. */
    error: '索引加载失败，请检查网络后重试。',
    /** `aria-live` announcement when loading failed. */
    errorAnnounce: '搜索索引加载失败，可重试',
    /** Retry button copy. */
    retry: '重试',
    /** `aria-live` result count; `{count}` is the number of hits. */
    resultsCount: '找到 {count} 条结果',
    /** `aria-live` announcement when the query matched nothing. */
    noResults: '没有匹配结果',
  },

  /* --- home --- */
  home: {
    /** Section title of the home feed (pages/index.astro). */
    latestTitle: '最新文章',
    /** Paginated feed page title / pagination label; `{page}` is the page number. */
    pageLabel: '第 {page} 页',
    /** Mono page counter above the paginated feed (pages/page/[page].astro). */
    pageIndicator: 'page {current} / {total}',
    /** Accessible name of the author sidebar column (components/home/HomeSection.astro). */
    sidebarLabel: '站点信息',
    /** Sidebar module headings (components/home/HomeSidebar.astro). */
    sidebar: {
      topics: 'topics',
      elsewhere: 'elsewhere',
    },
    /** Pagination (components/home/Pagination.astro). */
    pagination: {
      /** `<nav>` accessible name. */
      label: '分页',
      /** Previous-page arrow accessible name. */
      prev: '上一页',
      /** Next-page arrow accessible name. */
      next: '下一页',
    },
    /** Hero copy that is not configuration (components/hero/**). */
    hero: {
      /** Secondary hero link that jumps to the feed (kept uppercase by design). */
      latest: 'LATEST',
      /** Decorative scroll hint label. */
      scroll: 'SCROLL',
      /** Play button of the hero video, used under reduced motion. */
      playVideo: '播放首屏视频',
    },
  },

  /* --- post --- */
  post: {
    /** Reading time; `{count}` is the estimated number of minutes. */
    readingTime: '{count} 分钟',
    /** Last-updated metadata; `{date}` is the formatted date. */
    updated: '更新 {date}',
    /** Accessible name of the tag list in the article header. */
    tagsLabel: '文章标签',
    /** Table of contents (components/post/PostToc.astro). */
    toc: {
      /** Rail `aria-label`. */
      label: '文章目录',
      /** Visible label shared by the rail and the mobile disclosure. */
      title: '目录',
    },
    /** Previous / next navigation (components/post/PostPrevNext.astro). */
    prevNext: {
      /** `<nav>` accessible name. */
      label: '上一篇与下一篇',
      /** Older-post label. */
      prev: '上一篇',
      /** Newer-post label. */
      next: '下一篇',
    },
    /** Comments section (components/comments/Comments.astro). */
    comments: {
      /** Section `aria-label`. */
      label: '评论',
    },
    /** Related posts section heading (components/post/PostRelated.astro). */
    related: '相关文章',
    /** Language switcher `aria-label` (components/post/LanguageSwitch.astro). */
    languageLabel: '文章语言',
    /** Themed prose media controls (src/scripts/prose-media.ts). */
    media: {
      play: '播放',
      pause: '暂停',
      seek: '播放进度',
      volume: '音量',
      fullscreen: '全屏',
    },
    /** Full-size image preview (src/scripts/prose-media.ts). */
    imagePreview: '图片预览',
    closePreview: '关闭预览',
  },

  /* --- taxonomy --- */
  taxonomy: {
    /** Section title of the detail listing shared by tag and category routes. */
    postListTitle: '文章',
    /** Caption of the first-character section index. */
    groupCaption: '首字母 / 汉字首字',
    /** Tag detail route (pages/tags/[tag].astro). */
    tag: {
      /** Document title suffix; `{name}` is the tag name. */
      documentTitle: '{name} · 标签',
      /** Mono kicker above the title. */
      kicker: 'tag',
      /** Lead paragraph / meta description; `{name}` and `{count}`. */
      description: '带有「{name}」标签的文章，共 {count} 篇。',
      /** Link back to the tag index. */
      back: '全部标签',
      /** Empty state of a tag that has no article. */
      empty: '这个标签下还没有文章。',
    },
    /** Category detail route (pages/categories/[category].astro). */
    category: {
      /** Document title suffix; `{name}` is the category name. */
      documentTitle: '{name} · 分类',
      /** Mono kicker above the title. */
      kicker: 'category',
      /** Lead paragraph / meta description; `{name}` and `{count}`. */
      description: '收录在「{name}」分类下的文章，共 {count} 篇。',
      /** Link back to the category index. */
      back: '全部分类',
      /** Empty state of a category that has no article. */
      empty: '这个分类下还没有文章。',
    },
    /** Tag index template (components/page/TagsTemplate.astro). */
    tags: {
      /** Tag cloud section title. */
      cloud: '标签云',
      /** Grouped preview section title. */
      groups: '分组预览',
      /** Section index accessible name. */
      groupLabel: '标签分组索引',
      /** Empty state of the whole tag index. */
      empty: '还没有标签。给文章 frontmatter 加 tags 即可。',
    },
    /** Category index template (components/page/CategoriesTemplate.astro). */
    categories: {
      /** Section title of the category grid. */
      all: '全部分类',
      /** Empty state of the whole category index. */
      empty: '还没有分类。给文章 frontmatter 加 category 即可。',
      /** Mono count line; `{count}` categories and `{posts}` posts. */
      meta: '{count} 分类 · {posts} 篇',
      /** Unit rendered after the padded count inside a category card. */
      postUnit: '篇',
      /** Section index accessible name. */
      groupLabel: '分类分组索引',
    },
    /** Archive template (components/page/ArchiveTemplate.astro, ArchiveYear.astro). */
    archive: {
      /** Empty state of the archive. */
      empty: '还没有文章，归档是空的。',
      /** Accessible name of the year index. */
      yearIndex: '年份索引',
      /** Mono count line; `{years}` years and `{posts}` posts. */
      meta: '{years} 年 · {posts} 篇',
      /** Suffix after the numeric month label (e.g. `04 月`). */
      monthUnit: '月',
      /** Visible caption of the year index. */
      yearCaption: '年份',
    },
  },

  /* --- footer --- */
  footer: {
    /** Accessible name of the "site pages" column. */
    siteColumn: '站点页面',
    /** Visible heading of the "site pages" column. */
    siteColumnHeading: '站点页',
    /** Accessible name of the "meta" column. */
    metaColumn: '元信息',
    /** Visible heading of the "meta" column. */
    metaColumnHeading: '元信息',
    /** Copyright line; `{years}` is `2025` or `2025–2026`, `{author}` the author name. */
    copyright: '© {years} {author}',
  },

  /* --- common --- */
  common: {
    /** Skip link of the document shell (layouts/BaseLayout.astro). */
    skipToContent: '跳到主要内容',
    /** Accessible name of the back-to-top button (components/common/BackToTop.astro). */
    backToTop: '回到顶部',
    /** Theme toggle (components/theme/ThemeToggle.tsx). */
    theme: {
      /** Toggle accessible name. */
      toggle: '切换明暗主题',
      /** Tooltip when the site is currently light. */
      toDark: '切换到深色模式',
      /** Tooltip when the site is currently dark. */
      toLight: '切换到浅色模式',
    },
    /** Counting patterns shared by more than one page. */
    counts: {
      /** `共 7 个` — tag index meta and friend-link meta; `{count}` items. */
      items: '共 {count} 个',
      /** `7 篇` — per-tag row count; `{count}` posts. */
      posts: '{count} 篇',
      /** `共 7 篇` — full-list meta; `{count}` posts. */
      postsTotal: '共 {count} 篇',
    },
    /** Empty states used outside a single template. */
    empty: {
      /** Post feed without posts (components/home/PostFeed.astro default). */
      posts: '还没有文章。',
      /** Friend-link page without entries (components/page/LinksTemplate.astro). */
      links: '还没有友链。',
      /** Where to add friend links; follows `empty.links`. */
      linksHint: '在 src/content/pages/links/config.ts 的 links 数组里添加。',
    },
    /** 404 route (pages/404.astro). */
    notFound: {
      /** Document title. */
      title: '页面不存在',
      /** Mono kicker above the heading. */
      kicker: 'not found',
      /** `<h1>` of the 404 page. */
      heading: '这一页走丢了',
      /** One-sentence explanation. */
      text: '地址可能拼错了，链接可能过期了，或者它从来就没有存在过。',
      /** Primary button back to the home page. */
      home: '返回首页',
      /** Secondary link to the archive. */
      archive: '看看归档',
    },
  },
} as const;

/** Canonical dictionary shape with literal leaves widened to `string`. */
export type Dictionary = DeepDictionary<typeof zhCN>;

export default zhCN;
