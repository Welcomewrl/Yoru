---
title: Astro 内容管线笔记
description: 记录 Yoru 如何把 Markdown 文件变成可查询的文章：内容集合、Zod schema、查询层与渲染器切换各负责什么。
pubDate: 2025-05-06
category: 工程
tags: ["astro", "typescript"]
---

## 一条数据流的四段

Yoru 的文章从文件到页面只经过四个环节，每一段只做一件事：

- **内容集合**：`src/content/posts/*.md`，文件名决定 URL 段
- **Schema**：`src/content.config.ts` 用 Zod 校验 frontmatter，多余字段直接报错
- **查询层**：`src/lib/blog.ts` 统一排序、过滤草稿、生成链接
- **渲染**：文章页消费查询结果，换渲染器不影响其他三段

### 为什么要有查询层

如果每个页面自己调用集合查询，就会出现三套排序规则、两套草稿判断，以及永远对不齐的日期格式。把逻辑收进 `src/lib/blog.ts` 之后，首页、归档、标签页与文章页拿到的是同一份结果。

```ts
import { getPublishedPosts, toPostSummary } from '../lib/blog';

const summaries = (await getPublishedPosts()).map(toPostSummary);
```

### Schema 是唯一的字段契约

frontmatter 只允许 schema 里声明的字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 卡片与页面标题 |
| `description` | string | 摘要，同时用于 SEO |
| `pubDate` | date | 发布时间，纯日期按 UTC 解析 |
| `tags` | string[] | 标签，用于标签页 |
| `draft` | boolean | 生产构建时过滤 |

> 字段少一点，模板就稳一点。需要新字段时先改 schema，再改模板。

### 渲染器是开关，不是分支

`siteConfig.markdown.renderer` 决定两件事：集合是否接受 `.mdx` 文件，以及构建时是否启用 MDX 集成。页面代码不需要知道当前用的是哪一个渲染器。

### 草稿的处理

草稿在生产构建中被过滤，在开发预览中保留。这样写作时可以随时看到半成品，而线上永远不会泄露。
