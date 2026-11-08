---
title: Notes on the Astro content pipeline
description: "How Yoru turns Markdown files into queryable posts - content collections, the Zod schema, the query layer and the renderer switch."
pubDate: 2025-05-06
category: Engineering
tags: ["astro", "typescript"]
---

## Four stages of one data flow

In Yoru a post travels from a file to a page through four stages, each doing one job:

- **Content collection**: `src/content/posts/*.md`, where the file name becomes the URL segment
- **Schema**: `src/content.config.ts` validates frontmatter with Zod and rejects unknown fields
- **Query layer**: `src/lib/blog.ts` owns sorting, draft filtering and URL generation

Translations live in `src/content/posts/<lang>/<slug>.md` with the same slug, so the
article header can offer a language switch and emit `hreflang` alternates.
