import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import siteConfig from './config/site.config';

/**
 * Content collections for Yoru.
 *
 * The glob pattern follows the configured markdown renderer: '.md' only for the
 * built-in Astro pipeline, '.md' + '.mdx' when the MDX integration is enabled.
 * Files starting with "_" are ignored (private drafts/partials).
 *
 * The schema is the single source of truth for post frontmatter; every field is
 * consumed by the content pipeline (src/lib/blog.ts, post pages, templates).
 */
const extensions = siteConfig.markdown.renderer === 'mdx' ? '{md,mdx}' : 'md';

const posts = defineCollection({
  loader: glob({
    pattern: `**/[^_]*.${extensions}`,
    base: './src/content/posts',
  }),
  schema: z
    .object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      tags: z.array(z.string()).default([]),
      category: z.string().optional(),
      // 文章首图：同时用于文章页头图与列表封面；public/ 路径或绝对 URL
      cover: z.string().optional(),
      // 首图的无障碍描述；缺省回退文章标题
      coverAlt: z.string().optional(),
      // 单篇覆盖全局封面裁切方式（siteConfig.posts.cover.fit）
      coverFit: z.enum(['cover', 'contain', 'fill']).optional(),
      draft: z.boolean().default(false),
      featured: z.boolean().default(false),
      comments: z.boolean().default(true),
    })
    .strict(),
});

export const collections = { posts };
