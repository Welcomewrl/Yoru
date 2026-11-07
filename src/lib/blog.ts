/**
 * Content query layer for the `posts` collection.
 *
 * Every page, card and template reads posts through this module instead of
 * calling `getCollection` on its own, so ordering, draft handling and URL
 * generation stay identical everywhere. The functions are pure with respect to
 * their arguments: they never mutate the arrays returned by `getCollection`
 * (`sortPostsDesc` copies before sorting) and only read data.
 *
 * Drafts are filtered in production builds; `astro dev` keeps them visible so
 * authors can preview them, matching the behaviour of the post route.
 */
import { getCollection, type CollectionEntry } from 'astro:content';

import siteConfig from '../config/site.config';
import { formatYear, getYear } from './date';
import { getReadingStats, type ReadingStats } from './reading-time';

export { getReadingStats };
export type { ReadingStats };

/** A post entry as stored in the content collection. */
export type PostEntry = CollectionEntry<'posts'>;

/** Card/list projection of a post: everything a listing needs, no renderer. */
export interface PostSummary {
  /** Collection id, also the URL segment (`markdown-showcase`). */
  slug: string;
  /** Root-relative post path (`/posts/markdown-showcase/`). */
  url: string;
  title: string;
  description: string;
  /** Publication date at UTC midnight of the authored day. */
  pubDate: Date;
  /** Last edit date, or `null` when the post was never updated. */
  updatedDate: Date | null;
  tags: string[];
  category: string | null;
  /** Cover image path (public folder), or `null` for text-only cards. */
  cover: string | null;
  featured: boolean;
  draft: boolean;
  /** Whether the comment section may render for this post. */
  comments: boolean;
  /** Estimated reading time in whole minutes. */
  readingTime: number;
  /** Word units: CJK characters + Latin words. */
  wordCount: number;
}

/** A tag with the number of published posts carrying it. */
export interface TagCount {
  name: string;
  count: number;
}

/** A category with the number of published posts filed under it. */
export interface CategoryCount {
  name: string;
  count: number;
}

/** Posts of one calendar year, for the archive page. */
export interface ArchiveGroup {
  /** UTC calendar year. */
  year: number;
  /** Localized year label (`2025年`), ready for a heading. */
  label: string;
  /** Posts of that year, newest first. */
  posts: PostEntry[];
}

/** Adjacent posts around the current one; `null` at the boundaries. */
export interface PrevNextPosts {
  /** Older post (published before the current one), `null` when oldest. */
  prev: PostEntry | null;
  /** Newer post, `null` when newest. */
  next: PostEntry | null;
}

/** Root path segment all post URLs live under. */
const POSTS_BASE_PATH = '/posts';

/** Post URLs are `/{POSTS_BASE_PATH}/{id}/`, matching `build.format: 'directory'`. */
export function getPostUrl(entry: PostEntry): string {
  return `${POSTS_BASE_PATH}/${entry.id}/`;
}

/**
 * Whether an entry can be shown to visitors.
 * Drafts are excluded from production builds and kept in `astro dev` for preview.
 */
function isPublishedEntry(entry: PostEntry): boolean {
  return import.meta.env.PROD ? !entry.data.draft : true;
}

/**
 * Newest-first sort. Returns a new array; the collection cache is untouched.
 * Equal dates fall back to the id so the order is deterministic.
 */
export function sortPostsDesc(posts: readonly PostEntry[]): PostEntry[] {
  return [...posts].sort((a, b) => {
    const byDate = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
  });
}

/** All visible posts, newest first. */
export async function getPublishedPosts(): Promise<PostEntry[]> {
  const posts = await getCollection('posts', isPublishedEntry);
  return sortPostsDesc(posts);
}

/** One post by its collection id (the URL segment); `null` when unknown or hidden. */
export async function getPostBySlug(slug: string): Promise<PostEntry | null> {
  const normalized = slug.replace(/^\/+|\/+$/g, '');
  const posts = await getCollection('posts', isPublishedEntry);
  return posts.find((entry) => entry.id === normalized) ?? null;
}

/** Older/newer neighbours of a post, used by the article footer. */
export async function getPrevNext(entry: PostEntry): Promise<PrevNextPosts> {
  const posts = await getPublishedPosts();
  const index = posts.findIndex((candidate) => candidate.id === entry.id);
  if (index === -1) {
    return { prev: null, next: null };
  }
  return {
    prev: posts[index + 1] ?? null,
    next: posts[index - 1] ?? null,
  };
}

function countValues(values: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function toSortedCounts(counts: Map<string, number>): Array<{ name: string; count: number }> {
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, siteConfig.site.lang));
}

/** Every tag used by visible posts, most used first (ties sorted by name). */
export async function getAllTags(): Promise<TagCount[]> {
  const posts = await getPublishedPosts();
  const counts = countValues(posts.flatMap((post) => post.data.tags));
  return toSortedCounts(counts);
}

/** Every category used by visible posts, most used first (ties sorted by name). */
export async function getAllCategories(): Promise<CategoryCount[]> {
  const posts = await getPublishedPosts();
  const categories = posts
    .map((post) => post.data.category)
    .filter((category): category is string => category !== undefined);
  return toSortedCounts(countValues(categories));
}

/** Visible posts carrying exactly `tag`, newest first. */
export async function getPostsByTag(tag: string): Promise<PostEntry[]> {
  const posts = await getPublishedPosts();
  return posts.filter((post) => post.data.tags.includes(tag));
}

/** Visible posts filed under exactly `category`, newest first. */
export async function getPostsByCategory(category: string): Promise<PostEntry[]> {
  const posts = await getPublishedPosts();
  return posts.filter((post) => post.data.category === category);
}

/** Visible posts grouped by publication year: years newest first, posts within a year too. */
export async function getArchiveGroups(): Promise<ArchiveGroup[]> {
  const posts = await getPublishedPosts();
  const byYear = new Map<number, PostEntry[]>();
  for (const post of posts) {
    const year = getYear(post.data.pubDate);
    const group = byYear.get(year);
    if (group) {
      group.push(post);
    } else {
      byYear.set(year, [post]);
    }
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, groupPosts]) => ({
      year,
      label: formatYear(new Date(Date.UTC(year, 0, 1))),
      posts: groupPosts,
    }));
}

/** Visible posts marked `featured: true`, newest first; the home page leads with these. */
export async function getFeaturedPosts(): Promise<PostEntry[]> {
  const posts = await getPublishedPosts();
  return posts.filter((post) => post.data.featured);
}

/** Project an entry to the card shape; reading time comes from the raw Markdown body. */
export function toPostSummary(entry: PostEntry): PostSummary {
  const stats = getReadingStats(entry.body ?? '');
  return {
    slug: entry.id,
    url: getPostUrl(entry),
    title: entry.data.title,
    description: entry.data.description,
    pubDate: entry.data.pubDate,
    updatedDate: entry.data.updatedDate ?? null,
    tags: [...entry.data.tags],
    category: entry.data.category ?? null,
    cover: entry.data.cover ?? null,
    featured: entry.data.featured,
    draft: entry.data.draft,
    comments: entry.data.comments,
    readingTime: stats.readingTime,
    wordCount: stats.wordCount,
  };
}
