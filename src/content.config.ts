// src/content.config.ts — content collection schema and loader.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import siteConfig from './config/site.config';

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
      cover: z.string().optional(),
      coverAlt: z.string().optional(),
      coverFit: z.enum(['cover', 'contain', 'fill']).optional(),
      draft: z.boolean().default(false),
      featured: z.boolean().default(false),
      comments: z.boolean().default(true),
      /** Per-post TOC switch; omitted = siteConfig.posts.toc.enabled. */
      toc: z.boolean().optional(),
      /** Per-post related-post count; 0 disables; omitted = siteConfig.posts.relatedPosts. */
      related: z.number().int().min(0).optional(),
      /** Per-post reading-progress switch; omitted = siteConfig.posts.readingProgress. */
      readingProgress: z.boolean().optional(),
      /** Per-post image-zoom switch; omitted = siteConfig.posts.imageZoom. */
      imageZoom: z.boolean().optional(),
    })
    .strict(),
});

export const collections = { posts };
