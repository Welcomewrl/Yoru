/**
 * English UI dictionary.
 *
 * Annotated with `Dictionary` (derived from `./zh-CN.ts`), so this object must
 * contain exactly the same keys: a missing key — or a typo — fails `tsc`.
 * Values are copy, not types, so they may differ in length and punctuation.
 *
 * The hero labels `LATEST` / `SCROLL` are design marks and stay uppercase in
 * both languages; the archive month suffix is empty in English because the
 * numeric label (`04`) already reads as a month.
 */
import type { Dictionary } from './zh-CN';

export const en: Dictionary = {
  nav: {
    mainLabel: 'Main navigation',
    more: 'More',
    externalHint: '(opens in a new tab)',
    drawer: {
      open: 'Open navigation menu',
      label: 'Navigation menu',
      title: 'Menu',
      close: 'Close navigation menu',
      expand: 'Expand {label}',
      collapse: 'Collapse {label}',
      theme: 'Theme',
    },
  },

  search: {
    trigger: 'Search',
    dialogLabel: 'Site search',
    inputLabel: 'Search posts',
    placeholder: 'Search titles, tags, categories or headings',
    close: 'Close search',
    listLabel: 'Search results',
    emptyHint: 'Type to search · ↑↓ to select · Enter to open',
    emptyResultHint:
      'No matches. Only titles, tags, categories, headings and descriptions are searched — body text is not indexed.',
    loading: 'Loading the index…',
    loadingAnnounce: 'Loading the search index',
    error: 'The index failed to load. Check your connection and try again.',
    errorAnnounce: 'The search index failed to load; you can retry',
    retry: 'Retry',
    resultsCount: '{count} results',
    noResults: 'No matches',
  },

  home: {
    latestTitle: 'Latest posts',
    pageLabel: 'Page {page}',
    pageIndicator: 'page {current} / {total}',
    sidebarLabel: 'Site information',
    sidebar: {
      topics: 'topics',
      elsewhere: 'elsewhere',
    },
    pagination: {
      label: 'Pagination',
      prev: 'Previous page',
      next: 'Next page',
    },
    hero: {
      latest: 'LATEST',
      scroll: 'SCROLL',
      playVideo: 'Play the hero video',
    },
  },

  post: {
    readingTime: '{count} min read',
    updated: 'Updated {date}',
    tagsLabel: 'Post tags',
    toc: {
      label: 'Table of contents',
      title: 'Contents',
    },
    prevNext: {
      label: 'Previous and next posts',
      prev: 'Previous',
      next: 'Next',
    },
    comments: {
      label: 'Comments',
    },
  },

  taxonomy: {
    postListTitle: 'Posts',
    tag: {
      documentTitle: '{name} · tag',
      kicker: 'tag',
      description: 'Posts tagged “{name}” — {count} in total.',
      back: 'All tags',
      empty: 'No posts under this tag yet.',
    },
    category: {
      documentTitle: '{name} · category',
      kicker: 'category',
      description: 'Posts filed under “{name}” — {count} in total.',
      back: 'All categories',
      empty: 'No posts in this category yet.',
    },
    tags: {
      cloud: 'Tag cloud',
      groups: 'Grouped preview',
      empty: 'No tags yet. Add tags to a post’s frontmatter.',
    },
    categories: {
      all: 'All categories',
      empty: 'No categories yet. Add a category to a post’s frontmatter.',
      meta: '{count} categories · {posts} posts',
      postUnit: 'posts',
    },
    archive: {
      empty: 'No posts yet — the archive is empty.',
      yearIndex: 'Year index',
      meta: '{years} years · {posts} posts',
      // The numeric label already reads `04`; English needs no suffix.
      monthUnit: '',
    },
  },

  footer: {
    siteColumn: 'Site pages',
    siteColumnHeading: 'Site',
    metaColumn: 'Meta',
    metaColumnHeading: 'Meta',
    copyright: '© {years} {author}',
  },

  common: {
    skipToContent: 'Skip to main content',
    backToTop: 'Back to top',
    theme: {
      toggle: 'Toggle light and dark theme',
      toDark: 'Switch to dark mode',
      toLight: 'Switch to light mode',
    },
    counts: {
      items: '{count} in total',
      posts: '{count} posts',
    },
    empty: {
      posts: 'No posts yet.',
      links: 'No friend links yet.',
      linksHint: 'Add them to the links array in src/content/pages/links/config.ts.',
    },
    notFound: {
      title: 'Page not found',
      kicker: 'not found',
      heading: 'This page wandered off',
      text: 'The address may be misspelled, the link may have expired, or it never existed.',
      home: 'Back to home',
      archive: 'Browse the archive',
    },
  },
};

export default en;
