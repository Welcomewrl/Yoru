---
title: Hello World
description: 认识 Yoru：一个以配置驱动、带液态玻璃质感的 Astro 博客主题。
pubDate: 2025-01-12
category: 入门
tags: ["astro", "yoru"]
featured: true
---

## 欢迎来到 Yoru

Yoru 是一个可配置的 Astro 博客主题：

- 设计 token 统一管理颜色、圆角、阴影与动效；
- 导航、首页、页面模板、评论与插件注入都由 `src/config/site.config.ts` 驱动；
- 支持明暗主题与局部液态玻璃质感。

阅读正文时请保持专注，因为这里**永远不会**把正文做成玻璃质感。

```ts
const theme: 'light' | 'dark' = 'dark';
```

> 夜色为纸，代码为光。
