# Hexo → Yoru migration

Script: `hexo-blogupon.mjs`. It reads a Hexo `source/` tree and writes Yoru content into new folders only:

- `src/content/posts/blogupon/*.md` — nested post folder, routed as `/posts/blogupon/<slug>/`
- `public/images/blogupon/...` — copied post images
- `src/content/pages/blogupon-about/` — about page folder

What it does **not** touch:

- the Hexo repository (except reading): no `.git`, `node_modules`, `themes`, `public`, `_config*.yml`, `db.json`
- existing demo posts, pages, site config or metadata

Run:

```powershell
node migration/hexo-blogupon.mjs "C:/Users/ixa/Desktop/blogupon/source"
```

Transformations: Hexo frontmatter → Yoru schema (description, pubDate, tags, category, cover), `/imag/` → `/images/blogupon/`, `@[TOC]` removed, `mdui-note` divs → blockquotes, broken local image paths dropped, duplicate drafts skipped.

Post URLs use a nested folder. The theme resolves any non-language first directory as part of the slug; only directories listed in `siteConfig.i18n.languages` are treated as translations.
