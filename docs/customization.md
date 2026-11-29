# 二次开发指引

本文档面向「用 Yoru 搭自己的博客」的人：先说清楚每一处定制**改哪个文件、写什么字段、会影响哪里、怎么验证**，再给出进阶机制。

约定：

- 所有命令都在仓库根目录执行。本仓库的开发环境建议在构建前设置 `$env:ASTRO_TELEMETRY_DISABLED='1'`（原因见 [README](../README.md#本环境注意事项)）。
- 产物检查示例使用 Windows PowerShell；macOS / Linux 把 `Select-String` 换成 `grep -R`、`Test-Path` 换成 `test -e` 即可。
- 配置的唯一入口是 [`src/config/site.config.ts`](../src/config/site.config.ts)；内容入口是 `src/content/**`。组件与 `src/lib/**` 属于底层，正常定制不需要改。
- 「验证方式」里的构建产物命令都假定先跑过 `npm run build`（产物在 `dist/`）。

章节目录：

- [一、常用定制](#一常用定制)：15 项，覆盖 90% 的需求
- [二、进阶定制](#二进阶定制)：设计 token、主题、导航、布局、数学、SEO、多语言、无障碍、注入、模板图标、音乐播放器与内嵌媒体、故障排查

---

## 一、常用定制

### 1. 网站图标

**改哪个文件**：`src/config/site.config.ts`；图标文件放进 `public/`。

**字段**：

```ts
site: {
  // 默认 "/favicon.svg"；换成自己放进 public/ 的文件路径
  favicon: '/favicon.svg',
}
```

**影响范围**：`BaseLayout` 输出的 `<link rel="icon">`，所有页面共用；不参与 CSS，不影响主题色。

**验证方式**：

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build
Test-Path dist\favicon.svg
```

换成 `public/icon.png` + `favicon: '/icon.png'` 后，`Test-Path dist\icon.png` 为 `True`。

### 2. 网站名

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
site: {
  title: 'Yoru', // 默认值
}
```

**影响范围**：浏览器标题后缀（`页面标题 · Yoru`）、导航左上角品牌文案、`og:site_name`、RSS 的 channel 标题、`WebSite` JSON-LD 的 `name`。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern '<title>','og:site_name'
```

### 3. 副标题

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
site: {
  subtitle: '夜色为纸，代码为光。', // 默认值
}
```

**影响范围**：首页 `<title>` 的后半段（`Yoru · 夜色为纸，代码为光。`）、导航品牌右侧的 mono 元信息（`aria-hidden`，纯装饰）；`footer.text` 留空时作为页脚口号的兜底。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern '<title>','nav-brand-meta'
```

### 4. 站点描述与语言

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
site: {
  description: 'Yoru 是一个可配置的 Astro 博客主题……', // 默认一段中文介绍
  lang: 'zh-CN',
}
```

**影响范围**：

- `description`：页面 `<meta name="description">` 的默认值（页面/文章可用自身 `description` 覆盖）、`og:description`、`twitter:description`、RSS channel 描述、`WebSite` JSON-LD。
- `lang`：`<html lang>`、`og:locale`（`-` 会换成 `_`）、RSS 的 `<language>`、日期本地化（[`src/lib/date.ts`](../src/lib/date.ts) 用 `Intl.DateTimeFormat`），以及文章级多语言的默认语言（见进阶 G）。界面文案来自 `src/i18n/<lang>.ts` 词典：文章页、导航（含移动端抽屉与搜索弹窗）、明暗切换、首页、页脚、分页、Hero、404、分类/标签/归档页、列表与友链的空状态、跳过链接均已接线；新增界面文案时请加词典键并用 `t('...')` 取用，避免硬编码中文。

**注意**：`lang` 不会翻译文章内容；它只影响上面这些产物与日期格式。界面文案字典位于 `src/i18n/`（zh-CN / en 两套，缺 key 会编译失败）。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern '<html lang','og:locale','name="description"'
```

### 5. 博主名称与信息

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
site: {
  author: {
    name: 'Yoru',
    bio: '记录夜色里的代码、光与文字。', // 留空则不渲染这一行
    socials: [
      { label: 'GitHub', href: 'https://github.com/' },
      { label: '邮箱', href: 'mailto:hello@example.com' },
    ], // 空数组 [] 则社交链接区域整体不渲染
  },
}
```

**影响范围**：首页侧栏的作者模块（头像 + 昵称 + 简介 + 社交胶囊）、关于页顶部的身份薄片、页脚版权行的署名、RSS item 的 `author`。站外链接自动 `target="_blank"` + `rel="noopener noreferrer"`。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'sidebar-name','sidebar-social','footer-copyright'
```

### 6. 博主头像

**改哪个文件**：`src/config/site.config.ts`；图片放进 `public/images/`。

**字段**：

```ts
site: {
  author: {
    avatar: '/images/avatar.svg', // 默认值；也可写绝对 URL
  },
}
```

**影响范围**：首页侧栏 72px 圆形头像、关于页 56px 圆形头像；两处共用同一字段，不会出现「侧栏和关于页头像不一致」。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'sidebar-avatar'
Select-String -Path dist\about\index.html -Pattern 'about-avatar'
```

### 7. 首屏 Hero

**改哪个文件**：`src/config/site.config.ts`（首页）与页面级 `config.ts`（compact banner，见第 11 节）。

**字段**：

```ts
hero: {
  title: 'Yoru',
  subtitle: '把夜色写成光。',
  media: {
    type: 'image',                        // 'image' 走 <img>，静态图与 GIF 都适用
    src: '/images/hero/demo-photo.jpg',   // 换图/换 GIF 只改这一行；空字符串则退回渐变底
    // type: 'video' 时还必须给 poster：
    // poster: '/images/hero/poster.jpg',
  },
  overlay: {
    ambient: 0.12,   // 全幅环境压暗，建议 ≤ 0.2
    scrim: 'bottom', // 'bottom' | 'none'
    strength: 0.55,  // 底部渐变最深处的不透明度
    vignette: 0.25,  // 四角暗角
  },
  cta: { label: '开始阅读', href: '/posts' }, // 删除该字段即不渲染按钮
}
```

**影响范围**：首页首屏（媒体铺满、不模糊不缩放；可读性靠 ambient / 底部渐变 / 暗角三层）。`type: 'video'` 时渲染静音循环 `<video>`，仅在可见时播放，`prefers-reduced-motion` 下只显示 `poster` 并出现可聚焦的播放按钮。首屏的 `LATEST` 链接固定跳到首页文章区（`#latest`）。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'data-hero-media','hero-media-object'
# 视频时额外看：
Select-String -Path dist\index.html -Pattern 'data-hero-video','hero-media-poster','data-hero-play'
```

### 8. 页脚

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
footer: {
  text: 'Yoru · 在夜色里写字。', // 留空则用 site.subtitle
  links: [
    { label: '关于', href: '/about' },
    { label: '友链', href: '/links' },
  ],
  showCopyright: true,
  since: 2025, // 当前年份更大时显示区间，如 2025–2026
}
```

**影响范围**：页脚的主口号、两列链接与版权行。左列自动列出 `nav.items` 的顶级项；右列自动列出 `nav.items` 的二级项（归档/分类/标签）加 `footer.links`，并按 href 去重，所以同一个目标不会出现两次。版权行形如 `© 2025–2026 <作者名>`，作者名取 `site.author.name`。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'footer-link','footer-copyright'
```

把 `showCopyright` 改成 `false` 后重新构建，`footer-copyright` 应消失。

### 9. 文章内容与 frontmatter

**改哪个文件**：在 `src/content/posts/` 新建 `*.md`；字段 schema 在 [`src/content.config.ts`](../src/content.config.ts)（zod `.strict()`，写错字段名会直接构建失败）。

**字段**：

```yaml
---
title: 我的第一篇文章          # 必填：列表标题、页面 <h1>、<title>
description: 一句话摘要。      # 必填：列表摘要、meta description、RSS
pubDate: 2026-01-01            # 必填：排序、显示、RSS、归档分组
updatedDate: 2026-01-05        # 可选：文章页「更新 …」元信息
tags: [Astro, CSS]             # 默认 []：标签与 /tags/<slug>/ 路由
category: 前端                  # 可选：/categories/<slug>/ 路由
cover: /images/posts/demo.svg  # 可选：文章页头图 + 列表封面（同一张）
coverAlt: 示意图                # 可选：首图 alt，缺省回退 title
coverFit: contain              # 可选：单篇覆盖 posts.cover.fit
draft: false                   # 默认 false：true 时生产构建不输出
featured: false                # 默认 false：首页第一张卡片使用强调样式
comments: true                 # 默认 true：单篇评论开关
toc: false                     # 可选：单篇目录开关，缺省用 posts.toc.enabled
related: 0                     # 可选：单篇相关文章数量，0 关闭，缺省用 posts.relatedPosts
readingProgress: false         # 可选：单篇阅读进度条，缺省用 posts.readingProgress
imageZoom: false               # 可选：单篇图片点击放大，缺省用 posts.imageZoom
---
正文从这里开始，支持 GFM、表格与 `$…$` / `$$…$$` 数学公式。
```

**影响范围**：文章列表（首页、`/posts/`、分类与标签详情页）、文章页、RSS、搜索索引与归档。生产构建（`npm run build`）会排除 `draft: true` 的文章，`npm run dev` 仍可预览；`_` 开头的文件被 glob 忽略，可作为私有片段。文章 URL 由文件名派生（`hello-world.md` → `/posts/hello-world/`）。`toc` / `related` / `readingProgress` / `imageZoom` 是文章级覆盖：写出即覆盖站点默认值，适合长文关目录、短讯关相关推荐这类差异。

**验证方式**：

```powershell
Test-Path dist\posts\hello-world\index.html
```

把同一篇改成 `draft: true` 再构建，该目录应消失。

### 10. 列表封面行为

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
posts: {
  cover: {
    fit: 'cover',     // 'cover' | 'contain' | 'fill'：文章页头图与列表封面
    position: 'center', // 'center' | 'top' | 'bottom'
    effect: 'zoom',   // 仅列表卡片：'zoom' | 'parallax' | 'none'
  },
}
```

**影响范围**：`fit` / `position` 对应 `object-fit` / `object-position`；`effect` 只作用于列表卡片的封面框——`zoom` 悬停放大到 1.03，`parallax`（需显式开启，移动端自动退回 `none`）让图片随指针反向位移 ≤8px，`none` 完全静止。三者都尊重 `prefers-reduced-motion`。单篇文章可用 frontmatter 的 `coverFit` 覆盖 `fit`。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'data-effect="zoom"'
```

或 `npm run dev` 后把指针移到首张卡片封面上观察放大/位移。

### 11. 页面内容与页面级覆盖

**改哪个文件**：`src/content/pages/<folder>/config.ts`（可选）与 `content.md`（可选）。两个文件都缺时目录不成为页面。

**字段**：`config.ts` 用 `definePageConfig()` 包一层，字段全部可选：

```ts
import { definePageConfig } from '../../../lib/pages';

export default definePageConfig({
  template: 'links',            // 模板 id，缺省 about
  title: '友链',                 // 浏览器标题与 <h1>，缺省用模板默认标题
  description: '一路同行的人们。', // meta description 与页头 lead
  slug: 'docs/intro',           // 路由 slug，缺省用目录名；可写多段得到嵌套路由
  kicker: 'links',              // 标题上方的 mono 小字，缺省用模板默认 kicker
  hero: {                       // 页面级 compact banner（42vh），缺省用标准页头
    media: { type: 'image', src: '/images/hero/demo-photo.jpg' },
    subtitle: '一路同行的人们。',
    overlay: { strength: 0.5 }, // 只覆盖需要改的字段，其余沿用 siteConfig.hero.overlay
  },
  links: [],                    // 仅 links 模板使用：FriendLink[]（name/url/description?/avatar?）
  author: {                     // 仅 about 模板使用：页面级作者卡覆盖，缺省用 siteConfig.site.author
    name: '志乃 葵',
    bio: '14 岁，九年级。',
    avatar: '/images/avatar.svg',
  },
});
```

`author` 只覆盖写出的字段，`socials` 等未写字段继续沿用全局配置；导入页/独立作者页可用它避免改全局站点信息。

内置模板（`template` 取值与默认文案）：

| 模板 id | 默认标题 | 默认 kicker | 用途 |
| :-- | :-- | :-- | :-- |
| `about` | 关于 | `about` | 通用 Markdown 正文页（缺省模板） |
| `links` | 友链 | `links` | 友链墙（两列薄片卡） |
| `list` | 全部文章 | `posts` | 全部已发布文章列表 |
| `categories` | 分类 | `categories` | 分类总览（薄片网格 + 计数） |
| `tags` | 标签 | `tags` | 标签云 + 分组预览 |
| `archive` | 归档 | `archives` | 年份 + 月份时间轴 |

**影响范围**：目录自动成为 `/<目录名>/`（或 `slug` 指定的路径）。会与真实路由冲突的 slug（`posts`、`tags`、`categories`、`page`、`404`、`images`、`media` 等，完整列表见 `src/lib/pages.ts` 的 `RESERVED_SLUGS`）会被跳过，不会破坏站点。页面只负责生成路由，导航仍由 `siteConfig.nav.items` 配置（见进阶 C）；声明 `nav` 后会自动并入导航。

**验证方式**：

```powershell
Test-Path dist\links\index.html
Select-String -Path dist\links\index.html -Pattern 'page-banner'
```

### 12. 分类、标签与归档

**改哪个文件**：不需要配置。三者都由已发布文章的 frontmatter 自动生成。

**入口与路由**：

| 路由 | 内容 |
| :-- | :-- |
| `/categories/` | 分类总览（名称 + 计数，点击进入详情） |
| `/categories/<slug>/` | 单分类文章列表（复用 `PostCard`） |
| `/tags/` | 标签云（三档尺寸）+ 分组预览 |
| `/tags/<slug>/` | 单标签文章列表 |
| `/archives/` | 年份索引 + 按月分组的时间轴 |

默认导航的「文章」下拉已经指向 `/archives`、`/categories`、`/tags`。

**slug 规则**：统一由 [`src/lib/taxonomy.ts`](../src/lib/taxonomy.ts) 的 `toTaxonomySlug()` 派生——NFKC → 去首尾空白 → 小写 → 空白转 `-` → 去掉 `/ ? # % \` 与首尾点，保留中文；结果为空时回退 `item`。因此 `前端工程` → `/tags/前端工程/`，`AI Tools` → `/tags/ai-tools/`。链接与路由用同一个函数，不会出现死链；没有任何文章使用的分类/标签不生成路由。

**验证方式**：

```powershell
Test-Path dist\tags\index.html
Test-Path dist\archives\index.html
Get-ChildItem dist\tags -Directory | Select-Object -ExpandProperty Name
```

### 13. 站内搜索

**改哪个文件**：不需要配置。

**入口与行为**：导航栏搜索按钮、移动端抽屉底部的「搜索」、键盘 `Ctrl`/`Cmd + K` 或 `/`（输入框内不劫持）。索引是构建期静态端点 `/search-index.json`，字段为 `url / title / description / tags / category / date / headings / lang`，只收录已发布文章，匹配范围是标题、标签、分类、小标题与描述（正文不参与检索）。查询做小写 + NFKC 归一化并分词，120ms 防抖，最多展示 12 条结果。索引在首次打开对话框时懒加载并缓存，失败时给出可重试的错误态。

**注意**：索引是构建期产物，文章改动后要重新 `npm run build` 才刷新；`npm run dev` 下每次请求都读最新内容。

**验证方式**：

```powershell
Test-Path dist\search-index.json
(Get-Content dist\search-index.json -Raw | ConvertFrom-Json)[0].title
```

### 14. 评论

**改哪个文件**：`src/config/site.config.ts`；单篇开关在文章 frontmatter 的 `comments`。

**字段**（判别联合，`provider` 决定其余字段）：

```ts
// 关闭（默认）：零容器、零脚本、零请求
comments: { provider: 'none' },

// GitHub Discussions（参数在 https://giscus.app 生成）
comments: {
  provider: 'giscus',
  repo: 'owner/repo',
  repoId: 'R_kgDOxxxxxxx',
  category: 'Announcements',
  categoryId: 'DIC_kwDOxxxxxxx',
  mapping: 'pathname',            // 可选值见 giscus 文档；博客建议 pathname
  lang: 'zh-CN',                  // 可选，默认 zh-CN
  theme: 'preferred_color_scheme',// 可选，默认跟随系统明暗
  reactionsEnabled: true,         // 可选，默认 true
  inputPosition: 'bottom',        // 可选，'top' | 'bottom'，默认 bottom
},

// 自建 Waline
comments: {
  provider: 'waline',
  serverURL: 'https://waline.example.com',
  lang: 'zh-CN',   // 可选
  dark: 'auto',    // 可选：boolean 或 CSS 选择器 / 'auto'
  reaction: true,  // 可选
},
```

**影响范围**：只有文章页挂载评论区；`provider: 'none'` 或单篇 `comments: false` 时不输出容器、脚本与请求。评论与 `injections` 是两套独立机制、不会去重：启用 provider 后不要再通过 `injections` 注入同一个脚本。站点若启用严格 CSP，需要自行放行 provider 域名与内联初始化脚本。

**验证方式**：

```powershell
# 默认 none：产物里不应出现任何 provider 字样
Get-ChildItem -Recurse dist -Filter *.html | Select-String -Pattern 'giscus|waline'
```

启用 giscus 后，文章页应出现 `giscus.app/client.js`；启用 Waline 后应出现 `waline.js`。

### 15. 渲染器：astro 与 mdx

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
markdown: {
  renderer: 'astro', // 'astro' | 'mdx'
}
```

**影响范围**：`'astro'` 用 Astro 内置 Markdown 管线，内容集合只接受 `.md`；`'mdx'` 启用 `@astrojs/mdx` 集成（依赖已在 `package.json`），内容集合同时接受 `.md` 与 `.mdx`。两种模式共用同一套 remark/rehype 管线与页面组件，页面与文章渲染结果一致。切到 `'mdx'` 后必须重启 `npm run dev`（集成在配置加载时决定）。

**验证方式**：

```powershell
# 1) 把 renderer 改成 'mdx'，新建 src/content/posts/mdx-demo.mdx（frontmatter 同上）
# 2) 重启 dev / 重新构建
$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build
Test-Path dist\posts\mdx-demo\index.html
Select-String -Path dist\posts\mdx-demo\index.html -Pattern 'data-pipeline="mdx"'
```

---

## 二、进阶定制

### A. 设计 token：配色、材质、圆角与动效

**改哪个文件**：配色优先改 `src/config/site.config.ts`；基础背景与薄片底色改 [`src/config/theme.config.ts`](../src/config/theme.config.ts)；材质/圆角/动效/间距/字号改 [`src/styles/tokens.css`](../src/styles/tokens.css)；工具类别名在 [`uno.config.ts`](../uno.config.ts)。

**字段**：

```ts
theme: {
  primaryColor: '#5b74e8', // 注入 --color-primary：链接、按钮、焦点环、当前导航项
  accentColor: '#8f7cf2',  // 注入 --color-accent：渐变、高光、选中态
}
```

`theme.config.ts`（明暗两套，由 `BaseLayout` 注入为 `--color-bg` / `--sheet-bg` / `--sheet-border`）：

```ts
export const themeColors = {
  light: { bg: '#f8fafc', sheetBg: '#e0e7ff', sheetBorder: '#cbd5e1' },
  dark: { bg: '#020617', sheetBg: '#1e293b', sheetBorder: '#334155' },
};
```

`tokens.css` 的变量分组（所有组件的样式只允许引用这些变量）：

| 分组 | 变量（节选） | 作用 |
| :-- | :-- | :-- |
| 底层与内容面 | `--color-bg`、`--color-text`、`--color-line`、`--color-surface` | L0 背景与 L1 内容面，明暗各一套 |
| 品牌色 | `--color-primary`、`--color-accent`、`--color-focus`、`--color-selection-bg` | 由 `theme` 注入覆盖 |
| 亚克力薄片 | `--sheet-blur`、`--sheet-alpha`、`--sheet-fill`、`--sheet-edge-width`、`--shadow-float` | 局部液态玻璃的填充、模糊、单一发丝描边与阴影 |
| 圆角 | `--radius-sheet`、`--radius-sheet-sm`、`--radius-raised`、`--radius-button`、`--radius-dropdown`、`--radius-pill` | 各层薄片的圆角 |
| 动效 | `--motion-1`…`--motion-5`、`--motion-enter`、`--ease-out`、`--ease-magnet` | 时间尺与缓动，组件不得写裸时长 |
| 磁力场 | `--magnet-perspective`、`--magnet-tilt`、`--magnet-depth`、`--press-scale`、`--press-sink` | 指针跟随、按压回弹与层级增益 |
| 排版与节奏 | `--text-*`、`--leading-*`、`--tracking-*`、`--space-*`、`--layout-max`、`--gutter` | 字号阶梯、阅读宽度与段落节奏 |

**影响范围**：全局。`theme.primaryColor` / `accentColor` 由 `BaseLayout` 以 `:root` 内联样式注入，会覆盖 `tokens.css` 里的同名默认值；`uno.config.ts` 把这些变量映射成 `bg-bg`、`text-fg`、`rounded-sheet`、`focus-ring`、`page-container` 等工具类，组件不写裸色值。`prefers-reduced-transparency` 与不支持 `backdrop-filter` 的环境会自动抬高 `--sheet-alpha` 并去掉模糊。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern '--color-primary','--color-accent'
Get-ChildItem dist\_astro -Filter *.css | Select-String -Pattern '--sheet-alpha'
```

### B. 明暗主题与标题栏

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
theme: {
  defaultMode: 'system', // 'system' | 'light' | 'dark'，仅首次访问（无 localStorage 记录）时生效
  titleBar: {
    background: 'var(--color-titlebar-bg)',
    textColor: 'var(--color-titlebar-text)',
    opacity: 0.72,   // 标题栏薄片不透明度
    blur: '14px',    // backdrop-filter 模糊半径
  },
}
```

**影响范围**：`defaultMode` 由 `<head>` 里的内联脚本在首屏绘制前应用（无闪烁），用户手动切换后记入 `localStorage` 的 `yoru-theme-mode`，此后以用户选择为准；`<meta name="theme-color">` 会跟随当前主题的 `--color-bg`。`titleBar` 只影响顶部导航这张薄片的取色、透明度与模糊；`background` 默认引用 tokens 里按明暗分别定义的变量，所以自动跟随主题。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'yoru-theme-mode','--titlebar-opacity','data-theme'
```

浏览器里清掉 `yoru-theme-mode` 后刷新，页面应按 `defaultMode` 呈现。

### C. 导航

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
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
    { label: 'GitHub', href: 'https://github.com/', external: true }, // 新标签页 + 外链标记
  ],
  moreLabel: '更多',    // 溢出下拉的触发文案
  moreThreshold: 3,     // 顶级项超过 3 项时，其余进入「更多」；0 表示不启用
}
```

**影响范围**：桌面导航、移动端抽屉（收集全部顶级项）、页脚的两列链接。带 `children` 的项渲染为下拉；溢出项进入「更多」面板，其中的分组可折叠（`grid-template-rows` 过渡），带键盘与 ARIA 模型。当前路径对应的项自动获得 `aria-current="page"` 与主色胶囊。小于 768px 时内联链接整体换成抽屉。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'data-variant="more"','nav-link','aria-current'
```

把 `moreThreshold` 改成 `0` 后重新构建，`data-variant="more"` 应消失（自定义下拉 `data-variant="custom"` 仍保留）。

### D. 布局、分页与文章机制

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
layout: {
  maxWidth: '70rem',        // 注入 --layout-max，导航/正文/页脚统一宽度
  showSidebar: true,        // false 时首页单栏
  sidebarPosition: 'right', // 'right' | 'left'，仅在 ≥768px 且 showSidebar 时生效
},
posts: {
  perPage: 6,             // 每页文章数，决定是否生成 /page/2 …
  showPrevNext: true,     // 文章页上一篇/下一篇
  readingProgress: true,  // 文章页顶部阅读进度条
  relatedPosts: 3,        // 文末相关文章数量，0 关闭
  imageZoom: true,        // 点击正文图片打开大图预览
  toc: { enabled: true }, // 目录：桌面 sticky 右栏 + 移动端折叠
  cover: { /* 见「常用 · 10」 */ },
},
```

**影响范围**：`maxWidth` 影响所有 `page-container`；`showSidebar` / `sidebarPosition` 只影响首页与分页页的作者侧栏（文章页 TOC 侧栏不受影响）；`perPage` 决定分页路由数量（第一页是 `/`，其余是 `/page/N/`）；`showPrevNext` 关掉后文章页不再输出上下篇卡片；`readingProgress` 关掉后不输出顶部进度条；`relatedPosts` 按标签/分类相似度排序，不足时用同语言最新文章补齐，设为 0 不输出；`imageZoom` 关掉后正文图片不再可点击放大；`toc.enabled` 关掉后文章页不输出目录容器与脚本。

**验证方式**：

```powershell
Test-Path dist\page\2\index.html          # perPage 小于文章总数时存在
Select-String -Path dist\index.html -Pattern '--layout-max','home-side'
```

### E. 数学公式

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
math: {
  enabled: true,     // false：不加载任何数学插件与样式
  engine: 'katex',   // 'katex' | 'mathjax'，仅在 enabled 为 true 时生效
}
```

**影响范围**：`katex` 在构建期输出 KaTeX HTML + MathML，并且只有在启用 KaTeX 时才引入 KaTeX 样式与字体；`mathjax` 在构建期输出自带字形定义的内联 SVG（无 CDN、无字体注入、无额外样式表）。关闭数学后，remark/rehype 的数学插件列表为空，产物里不出现 KaTeX 的 CSS/字体/JS。公式语法为 `$…$`（行内）与 `$$…$$`（块级）。

**验证方式**：

```powershell
# 启用 KaTeX 时（示例文章含公式）
Get-ChildItem -Recurse dist -Filter *.html | Select-String -Pattern 'class="katex' | Select-Object -First 1
# 关闭后重新构建，应为空：
Get-ChildItem -Recurse dist -Filter *.css | Select-String -Pattern 'katex'
```

### F. SEO 产物：sitemap、RSS 与 robots.txt

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
site: { url: 'https://yoru.example.com' }, // 部署前必须换成真实域名（canonical/OG/sitemap 的基准）
seo: {
  sitemap: true,      // 生成 sitemap-index.xml + sitemap-0.xml，并在 robots.txt 追加 Sitemap 行
  feed: true,         // 生成 rss.xml，并在 <head> 输出订阅 link
  feedMaxItems: 20,   // RSS 最多包含多少篇
},
```

**影响范围**：`site.url` 决定 canonical、`og:url`、sitemap 与 RSS 的绝对地址。`sitemap` 由 `src/pages/sitemap-0.xml.ts` 在构建期枚举全部可索引路由（首页、分页、页面文件夹、文章、分类/标签详情、多语言首页），文章条目输出 `lastmod = updatedDate ?? pubDate`，静态页不输出；`false` 时构建结束删除 `sitemap-index.xml` / `sitemap-0.xml`；`feed` 为 `false` 时构建结束会删除 `rss.xml`，`<head>` 也不再输出 `alternate` 订阅链接；`robots.txt` 始终生成，只有 `sitemap: true` 时才带 `Sitemap:` 行。每个页面还有 `WebSite` JSON-LD、Open Graph 与 Twitter 卡片。

**验证方式**：

```powershell
Test-Path dist\sitemap-index.xml
Test-Path dist\rss.xml
Get-Content dist\robots.txt
(Select-String -Path dist\rss.xml -Pattern '<item>' -AllMatches).Matches.Count
```

### G. 文章级多语言（可选）

**改哪个文件**：`src/config/site.config.ts`；翻译稿放进 `src/content/posts/<code>/`。

**字段**：

```ts
site: { lang: 'zh-CN' }, // 默认语言
i18n: {
  languages: [
    { code: 'zh-CN', label: '中文' }, // 第一项是默认语言，必须与 site.lang 一致
    { code: 'en', label: 'EN' },      // 删除这一项即关闭多语言，回到单语言形态
  ],
},
```

**翻译稿的位置**：`src/content/posts/en/<与默认语言同名的文件>.md`。例如 `src/content/posts/content-pipeline-notes.md` 对应 `src/content/posts/en/content-pipeline-notes.md`；文件名（不含扩展名）就是配对 slug。

**影响范围**：

- 默认语言走无前缀路由 `/posts/<slug>/`；其他语言走 `/<code>/posts/<slug>/`。
- 只有同一 slug 存在 ≥2 个语言版本时，文章页才出现语言切换器与 `hreflang`（含 `x-default`）；没有翻译的文章不产生额外路由。
- 首页、`/posts/`、分类、标签、归档只列默认语言；搜索索引收录全部语言，链接指向各自语言的地址。
- 关闭多语言（只留一项）时：不生成额外路由、无切换器、无 `hreflang`；内容目录里的语言子目录会被忽略，便于保留译稿。
- 首段目录只有匹配 `i18n.languages` 的 code 时才视为译文；其它目录作为普通嵌套路径进入 slug（如 `src/content/posts/notes/foo.md` → `/posts/notes/foo/`）。因此可用子文件夹组织内容；若目录名恰好是语言 code，会被当作该语言译文。

**注意**：这是**文章内容**级别的多语言，与界面文案字典（`src/i18n/`）是两件独立的事；内容不会自动翻译。

**验证方式**：

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build
Test-Path dist\en\posts\content-pipeline-notes\index.html
Select-String -Path dist\en\posts\content-pipeline-notes\index.html -Pattern 'hreflang','language-switch'
```

删除 `en` 项后重新构建，`dist\en` 应消失。

### H. 无障碍与降级

**改哪个文件**：不需要改；自定义组件时遵守下面的约定。

**已内建**：

- 跳过链接（`跳到主要内容` → `#main`）、`header` / `nav` / `main` / `footer` 地标、每页唯一 `<h1>`。
- 所有图标按钮都有 `aria-label`；当前导航项用 `aria-current`；对话框与搜索是 `role="dialog"` + combobox/listbox 模型（焦点圈定、Esc 关闭并还焦）。
- `:focus-visible` 焦点环统一取 `--color-focus`；可点击目标不小于 44×44px（分页、返回顶部、导航项等）。
- `prefers-reduced-motion`：动效时长收敛到 1ms、关闭平滑滚动/入场编排/磁力跟随；视频只显示 poster 并给播放按钮。
- `prefers-reduced-transparency` 与不支持 `backdrop-filter`：薄片不透明度抬到 ≥0.94 并去掉模糊。

**自定义时的注意事项**：不要用 `div` 冒充按钮；保留可见焦点；颜色请从 token 里取（明暗两套都满足对比度）；给媒体写 `alt`（装饰图用 `alt=""`）；新增交互要同时处理键盘与 reduced-motion。

**验证方式**：`npm run dev` 后只用键盘 Tab/Shift+Tab 走一遍（跳过链接 → 导航 → 内容 → 页脚），在 DevTools 的 Rendering 面板勾选 `prefers-reduced-motion: reduce` 与 `prefers-reduced-transparency: reduce` 各看一次。

### I. 插件注入

**改哪个文件**：`src/config/site.config.ts`。

**字段**：

```ts
injections: [
  // head：</head> 前，原样插入
  { type: 'inline', position: 'head', content: '<script>window.__YORU__ = { demo: true };</script>' },
  // body-start / body-end：外链模块脚本
  { type: 'module', position: 'body-end', src: 'https://example.com/widget.js', attributes: { defer: 'true' } },
  // footer：把已安装包里的文件原样内联（.css → <style>，其余 → <script>）
  { type: 'npm', position: 'footer', package: 'katex', file: 'dist/katex.min.css' },
],
```

**影响范围**：四个挂载点 `head` / `body-start` / `body-end` / `footer`；三种方式 `inline` / `module` / `npm`。`inline` 不做转义，片段要自己闭合；`module` 生成 `<script type="module" src="…">`，`attributes` 追加额外属性（`src` / `type` 由方式决定，不要重复写）；`npm` 从 `node_modules/<package>/<file>` 读取文件原样内联，**不打包、不解析 import/require**——含模块语法的文件会在构建期报错并给出版本与路径提示；省略 `file` 时按包 `module → browser → main` 解析入口。默认 `injections: []`，四个挂载点都不输出任何节点。注入与评论系统互相独立、不会去重；严格 CSP 站点需自行放行。

**验证方式**：

```powershell
Select-String -Path dist\index.html -Pattern 'window.__YORU__'
```

把 `injections` 清空后重新构建，`dist/index.html` 里不应出现该片段。

### J. 页面模板与图标

**改哪个文件**：`src/config/site.config.ts`（模板 → 图标名）与 [`src/config/page-icons.ts`](../src/config/page-icons.ts)（图标名 → 组件）。

**字段**：

```ts
pages: {
  templateIcons: {
    about: 'user',
    links: 'link',
    list: 'list',
    categories: 'folder',
    tags: 'tag',
    archive: 'archive',
  },
}
```

**影响范围**：页面标准页头（`PageHead`）标题上方的小图标；带页面级 hero 的 compact banner 使用同一个图标。图标名是 kebab-case 的 lucide 名称，必须存在于 `page-icons.ts` 的 `PAGE_ICONS` 注册表（当前注册：`user`、`link`、`list`、`folder`、`tag`、`archive`、`file-text`、`book-open`、`rss`）；未注册的名称会回退到 `file-text`，不会破坏构建。模板组件本体在 `src/components/page/*Template.astro`，由 `PageTemplate.astro` 分发。

**验证方式**：

```powershell
Select-String -Path dist\about\index.html -Pattern 'page-head-icon'
```

### K. 全局音乐播放器与文章内嵌媒体

**改哪个文件**：`src/config/site.config.ts` 的 `player` 段。

**字段**：

```ts
player: {
  enabled: true,                 // 关闭时不渲染容器、不加载播放器库，构建产物也不含播放器资源
  provider: 'aplayer',           // 'aplayer' 用 audio 列表；'meting' 用 Meting API
  position: 'bottom-left',       // 固定面板角落：bottom-left / bottom-right
  mini: false,                   // true = 只显示封面小条
  volume: 0.7,
  theme: '#5b74e8',              // 进度条与列表高亮色
  storageKey: 'yoru-player',     // 音量与列表状态写入 localStorage 的键
  audio: [
    {
      name: '本地音频',
      artist: 'Yoru',
      url: '/media/demo-audio.wav',          // /public 相对路径
      cover: '/images/posts/liquid-glass-math.svg',
    },
    {
      name: '外链音频',
      artist: 'Yoru',
      url: 'https://example.com/track.mp3',  // 外部 HTTP(S)
    },
  ],
}
```

`provider: 'meting'` 时改用 `meting` 段（忽略 `audio`）：

```ts
player: {
  enabled: true,
  provider: 'meting',
  meting: {
    server: 'netease',   // netease / tencent / kugou / xiami / baidu
    type: 'playlist',    // playlist / song / album / search / artist
    id: '12345678',
    // api: 'https://your-meting-api.example.com/api', // 自建 Meting API 时填写
    auto: '',
  },
  // 其余字段同上
}
```

**影响范围**：`BaseLayout` 在 `<body>` 末尾挂载固定面板；APlayer 与 MetingJS 只在 `enabled: true` 时运行时按需加载（`aplayer` / `meting` 依赖），皮肤走 `src/components/player/player.css` 的 token 配色（薄片背景、发丝描边、主色进度条、列表高亮）。音频地址支持 `/public` 相对路径与外部 HTTP(S)。MetingJS 需要可用的 Meting API；默认公共 API 可被限流。

**文章内嵌媒体**：Markdown 正文允许原始 HTML 与内联脚本，直接写即可：

```md
<video controls src="/media/demo-video.mp4"></video>

<audio controls src="https://example.com/track.mp3"></audio>

<iframe src="https://www.youtube.com/embed/ID" title="视频" loading="lazy"></iframe>

<script>/* 外部播放器初始化 */</script>
```

`video` / `audio` 的 `controls` 会由 `src/scripts/prose-media.ts` 接管，替换为与主题一致的播放条（播放/进度/时间/音量/全屏，样式见 `src/styles/prose-media.css`）；`iframe` 内部样式由第三方页面决定。内联 `<script>` 原样输出并执行，仅对可信内容开放，不要贴入未经审核的第三方脚本。

**支持平台与限制**：`server` 可选 `netease`（网易云）、`tencent`（QQ 音乐）、`kugou`（酷狗）、`baidu`（百度）、`xiami`（虾米，已停服）。MetingJS 只负责把这些平台交给 Meting API 解析成音频直链，能否播放取决于 API 与曲目权限：VIP/版权、地区限制、平台反爬都会导致无直链；公共 API 可能限流或下线，正式站点建议自建 Meting API（Vercel / Docker）并填写 `api`。已实测 `netease` 歌单可列出 544 首、`tencent` 歌单可列出曲目；播放需要用户手势（浏览器自动播放策略）。拿不到直链的曲目可改用 `provider: 'aplayer'` 直接填 `audio[].url`（任何平台的直链或自托管文件）。

**验证方式**：

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build
Select-String -Path dist\index.html -Pattern 'data-yoru-player'
Select-String -Path dist\posts\embed-media\index.html -Pattern 'prose-media','<video','<audio','<iframe'
```

关闭 `player.enabled` 后重新构建，`dist/index.html` 不应出现 `data-yoru-player` 容器。

### L. 故障排查

| 症状 | 原因 | 处理 |
| :-- | :-- | :-- |
| 构建/启动时报 `require is not defined` | 沙箱里 Vite 的 Windows `net use` 探测抛 `EPERM`，CommonJS 包被内联 | 用 `npm run dev` / `npm run build` 等脚本（已预加载 `scripts/vite-windows-sandbox-shim.cjs`），不要直接 `node node_modules/astro/bin/astro.mjs` |
| 构建提示 telemetry / `AppData` 写入失败 | 沙箱拒绝写用户目录 | 构建前设置 `$env:ASTRO_TELEMETRY_DISABLED='1'` |
| `npm install` 因缓存目录报 `EPERM` | 缓存指向工作区外 | `npm install --cache .tmp/npm-cache`（`.tmp/` 已 gitignore） |
| 切到 MDX 后文章消失或报扩展名错误 | `astro` 模式只收 `.md`，集成在配置加载时决定 | 把文章改成 `.mdx`，并重启 `npm run dev` |
| 新建的页面目录没生成路由 | slug 与真实路由/静态文件冲突（`posts`、`tags`、`categories`、`page`、`404`、`images` 等） | 换目录名或写 `config.slug`；构建不会因此失败，只是跳过该页 |
| 注入 npm 包时报 `contains import/export/require` | `npm` 注入只做原样内联，不打包 | 改用 UMD/IIFE 产物或 CSS 文件，或用 `type: 'module'` 指向 CDN |
| 内容子目录没生成预期路由 | 首段目录若等于 `i18n.languages` 的 code，会被当作译文；否则作为 slug 一部分 | 换目录名，或把该语言从 `i18n.languages` 移除；普通子目录会得到 `/posts/<目录>/<slug>/` |
| 文章页日期格式不对 | 日期由 `site.lang` 的 `Intl` 格式化决定 | 改 `site.lang`，不要改组件 |
| `npm run check` 通过但 `npx tsc --noEmit` 报错（或反之） | `astro check` 会检查 `.astro` 文件与类型，`tsc` 只检查纯 TS | 两个都跑；提交前至少跑 `npm run check` |

---

## 字段索引

| `siteConfig` 顶层键 | 作用 | 相关小节 |
| :-- | :-- | :-- |
| `site` | 站点信息、语言、作者与头像 | 常用 1–6、进阶 F/G |
| `hero` | 首页首屏文案、媒体与可读性层次 | 常用 7 |
| `markdown` | 渲染器（astro / mdx） | 常用 15 |
| `footer` | 页脚文案、链接与版权 | 常用 8 |
| `comments` | 评论 provider 与参数 | 常用 14 |
| `player` | 全局音乐播放器（APlayer / MetingJS） | 进阶 K |
| `theme` | 品牌色、明暗默认值、标题栏薄片 | 进阶 A/B |
| `nav` | 导航项、下拉、外溢「更多」 | 进阶 C |
| `layout` | 内容宽度与作者侧栏 | 进阶 D |
| `posts` | 分页、上下篇、目录、封面行为 | 常用 10、进阶 D |
| `math` | 数学公式开关与引擎 | 进阶 E |
| `injections` | 四位置插件注入 | 进阶 I |
| `pages` | 页面模板图标 | 进阶 J |
| `seo` | sitemap / RSS / robots 产物 | 进阶 F |
| `i18n` | 文章级多语言语言列表 | 进阶 G |

