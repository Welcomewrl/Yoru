# Yoru 主题开发手册（交接版）

> 面向接手开发者。目标：读完这一份就能理解全部架构、运行方式、每个文件的职责、当前实现逻辑与尚未完成的部分。所有路径相对仓库根目录。

---

## 0. 快速开始与本地环境

```powershell
# 1) 安装依赖（本机/沙箱的 npm 缓存不可写 D:\13，必须指到仓库内）
$env:npm_config_cache = Join-Path (Get-Location) '.tmp\npm-cache'
$env:npm_config_logs_dir = Join-Path (Get-Location) '.tmp\npm-logs'
npm install

# 2) 开发（Astro 7；仓库脚本已内置 Windows 沙箱 shim）
npm run dev          # http://localhost:4321
npm run build
npm run check        # astro check（类型 + 模板）
npm run preview
```

**必须知道的三个环境事实**

1. **沙箱 shim**：`scripts/vite-windows-sandbox-shim.cjs` 通过 `node --require` 预加载。原因：Vite 在 Windows 上会调用 `exec("net use")` 探测映射盘；受限环境带管道子进程直接 EPERM，Vite 会静默跳过依赖 externalize，导致 `require is not defined`。`package.json` 的所有 astro 脚本都已带 shim，不要移除。
2. **telemetry**：无网络写权限时 `astro` 会尝试写 AppData；构建命令请带 `$env:ASTRO_TELEMETRY_DISABLED='1'`。
3. **临时构建产物**：只能写到 `.tmp/build-<task>/` 并删除；不要写到 `src/`、`public/` 或仓库根（用户会跑 dev，watcher 会被打扰）。**注意：`.tmp` 尚未加入 Vite watch 忽略列表（见 TODO D1）**。

---

## 1. 技术栈与版本（package.json 为准）

| 依赖 | 版本 | 用途 |
|---|---|---|
| astro | ^7.4.7 | 路由、内容集合、静态构建、集成 |
| @astrojs/markdown-remark | ^7.3.0 | 让 Astro 走 `unified()` 处理器（默认 Sätteri 不跑 remark/rehype） |
| @astrojs/mdx | ^8.1.3 | `markdown.renderer: 'mdx'` 时才注册 |
| @astrojs/react / react / react-dom | ^6 / ^19 | 仅交互岛（下拉、抽屉、主题、搜索、语言？见组件表） |
| @astrojs/sitemap / @astrojs/rss | ^3.7 / ^4.0 | sitemap、RSS |
| unocss + @unocss/reset | ^66 | 唯一样式引擎（Tailwind 已移除） |
| katex / rehype-katex / remark-math | ^0.16 / ^7 / ^6 | 公式引擎一 |
| mathjax-full / rehype-mathjax | ^3.2 / ^7.1 | 公式引擎二（构建期 SVG） |
| rehype-raw | ^7 | 正文内联 HTML |
| lucide-astro | ^0.556 | 图标（页面模板 icon 注册表等） |
| typescript / @astrojs/check | ^5.9 / ^0.9 | 类型检查（TS 7 与 check 不兼容） |

无第三方搜索库、无 Playwright、无 CSS 框架运行时。

---

## 2. 架构总览（一次请求如何在构建期被拼出来）

```text
src/content/posts/*.md ──┐
src/content/pages/*/ ────┤
                          ▼
              src/content.config.ts（posts 集合 schema，glob 加载）
                          ▼
     src/lib/blog.ts（查询：默认语言/全语言、tags/categories/archive/prev-next/translations）
                          ▼
   src/lib/renderer.ts → src/lib/markdown/pipeline.ts（remark/rehype 插件数组）
                          ▼
  astro.config.ts: markdown.processor = unified({ remarkPlugins, rehypePlugins })
                   syntaxHighlight: shiki 双主题 + codeMetaTransformer
                   vite.plugins: UnoCSS；define: __YORU_PLAYER_ENABLED__ / __YORU_MATH_ENABLED__
                          ▼
        Astro 页面（src/pages/**）→ 组件（src/components/**）→ BaseLayout
                          ▼
   dist/（静态 HTML/CSS/JS）+ sitemap + rss.xml + robots.txt + /search-index.json
```

运行时（浏览器）：

```text
theme-init（head 内联，首帧前写 data-theme）
acrylic.ts（磁力/按压/滚动/will-change 生命周期）
reveal.ts（首屏编排 + 滚动显现）
code-copy.js（代码复制，rehype 注入）
prose-images.ts（正文图片加载淡入）
lightbox.ts（正文图片灯箱）
SearchDialog.tsx（命令面板，懒加载索引）
NavDropdown/NavDrawer/ThemeToggle（React 岛）
```

---

## 3. 目录结构与每个文件的职责

```text
.
├─ astro.config.ts            # 集成、unified 处理器、Shiki、UnoCSS、math 虚拟模块、sitemap/feed guard
├─ uno.config.ts              # UnoCSS 主题 token 映射 + shortcuts（acrylic*）
├─ tsconfig.json              # strict（astro/tsconfigs/strict），jsx react-jsx
├─ package.json               # 脚本均带 vite shim
├─ scripts/
│  ├─ vite-windows-sandbox-shim.cjs   # net use EPERM 兜底（见 §0）
│  └─ qa/audit.mjs*           # QA 产物审计（42KB；支持 --allow-pending，输出 .tmp/qa-audit.json）
│  └─ qa/README.md            # 脚本用法
├─ docs/
│  ├─ design-language.md      # ★设计契约：§0 总纲 v3、§12 动效总表、§13 磁力场/层级/激活
│  ├─ feature-spec.md         # ★功能边界与二次定死（代码块/图片/搜索/注入/SEO/RSS）
│  ├─ customization.md        # 二次开发指南（常用/进阶，面向用户）
│  ├─ directory-structure.md  # 目录说明（面向用户）
│  └─ screenshots/            # 视觉基线（部分为早期截图）
├─ src/
│  ├─ config/
│  │  ├─ site.config.ts       # ★唯一配置契约（约 42KB，常用 + 进阶，每字段中文 JSDoc）
│  │  └─ page-icons.ts        # 模板 icon 名称 → lucide 组件注册表
│  ├─ content.config.ts       # posts 集合：glob 按 renderer 决定是否含 .mdx；schema 见 §5
│  ├─ content/
│  │  ├─ posts/*.md           # 默认语言文章；en/ 子目录 = 该语言翻译（同一 slug 配对）
│  │  └─ pages/<dir>/         # 页面文件夹：config.ts（definePageConfig）+ content.md（可单独存在）
│  ├─ layouts/BaseLayout.astro# head/meta/JSON-LD/theme-init/脚本引入/Navbar/Footer/注入挂载点
│  ├─ pages/                  # 路由（表见 §7）
│  ├─ components/             # 组件（见 §8）
│  ├─ lib/                    # 数据与工具（见 §6）
│  ├─ lib/markdown/           # Markdown 管线（见 §6.2）
│  ├─ i18n/                   # 类型化 UI 字典（zh-CN/en；t() 插值；见 §12）
│  ├─ scripts/                # 浏览器端脚本（acrylic/reveal/code-copy/lightbox/prose-images）
│  ├─ styles/
│  │  ├─ tokens.css           # ★所有颜色/材质/圆角/动效/磁力/间距 token（明暗两套）
│  │  └─ global.css           # reset、排版、prose、.acrylic 基元、view transition、降级
│  └─ public/                 # favicon、avatar、hero 素材、文章封面、demo 视频
```

**关键文件大小参考**（便于判断复杂度）：`site.config.ts` 42KB、`lib/pages.ts` 21KB、`scripts/acrylic.ts` 17KB、`blog.ts` 11.6KB、`search.ts` 9.3KB、`chrome.css` 20KB、`NaV*/Search*` 组件 8–12KB、`docs/design-language.md` 54KB。

---

## 4. 配置系统（src/config/site.config.ts）

单文件、纯类型 + 默认对象、无运行时逻辑。`SiteConfig` 由多个 `interface` 组成，**按「一、常用配置」/「二、进阶配置」分区**：

| 分区 | 字段 | 影响 |
|---|---|---|
| 常用 | `site.{url,title,subtitle,description,lang,favicon,author{name,bio,avatar,socials}}` | 标题/SEO/导航 Logo/侧栏/页脚 |
| 常用 | `hero.{title,subtitle,media{type,src,poster?},overlay{ambient,scrim,strength,vignette},cta?}` | 首屏媒体与可读性四层 |
| 常用 | `markdown.renderer` | `'astro'` 内置管线 / `'mdx'` 启用 MDX 集成 |
| 常用 | `footer.{text,links,showCopyright,since}` | 页脚 |
| 常用 | `comments`（判别联合 `none/giscus/waline`） | 评论；`none` = 零容器零脚本 |
| 进阶 | `theme.{defaultMode,primaryColor,accentColor,titleBar{background,textColor,opacity,blur}}` | 主题与标题栏 |
| 进阶 | `nav.{items(label,href,external?,children?),moreLabel,moreThreshold}` | 导航与溢出阈值（阈值按**数量**） |
| 进阶 | `layout.{maxWidth,sidebarPosition,showSidebar}` | 首页网格 |
| 进阶 | `posts.{perPage,showPrevNext,toc{enabled},cover{fit,position,effect}}` | 分页/前后篇/TOC/封面 |
| 进阶 | `math.{enabled,engine:'katex'|'mathjax'}` | 公式 |
| 进阶 | `seo.{sitemap,feed,feedMaxItems}` | sitemap/RSS/robots |
| 进阶 | `injections: InjectionEntry[]` | 四位置注入（inline/module/npm） |
| 进阶 | `i18n.{languages:[{code,label}]}` | 文章级多语言（第一项 = `site.lang`；单语言 = 关闭） |
| 进阶 | `pages.templateIcons` | 模板默认 icon 名 |

配置消费方式：组件/构建文件直接 `import siteConfig from '../config/site.config'`；`BaseLayout` 把 `theme.primaryColor/accentColor/titleBar` 注射为根 CSS 变量；`astro.config.ts` 读 `markdown/seo/site`。

**页面级配置**：`src/content/pages/<dir>/config.ts` 用 `definePageConfig({...})`，类型见 `src/lib/pages.ts`：`template`（about/links/list/categories/tags/archive）、`title/description/slug/kicker/hero(media+overlay+cta)/links(friend links)/nav?{label,order,hidden}`。解析：`resolvePageConfig` 三级回退（页面 → 模板默认 → 站点默认），`hero` 部分合并。**页面存在 ≠ 导航可见**：只有带 `nav` 的页面会被 t18 的合并逻辑吸收；显式 `nav.items` 优先、同 href 去重、`hidden` 只影响自动合并。

---

## 5. 内容模型

`src/content.config.ts`：

```ts
posts = defineCollection({
  loader: glob({ pattern: `**/[^_]*.${renderer==='mdx'?'{md,mdx}':'md'}`, base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    category: z.string().optional(),
    cover: z.string().optional(),        // 文章首图 + 列表封面
    coverAlt: z.string().optional(),     // 缺省回退 title
    coverFit: z.enum(['cover','contain','fill']).optional(), // 覆盖 posts.cover.fit
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    comments: z.boolean().default(true),
  }).strict(),
});
```

- **草稿**：`draft: true` 在 `import.meta.env.PROD` 下被 blog.ts 过滤；dev 可见。
- **多语言约定**：默认语言文章放 `src/content/posts/<slug>.md`；某语言翻译放 `src/content/posts/<lang-code>/<slug>.md`（如 `en/foo.md`），**同 slug 配对**。`blog.ts` 只在首段目录命中 `i18n.languages` 时识别为译文，其它目录作为普通子路径进入 slug（`notes/foo.md` → `/posts/notes/foo/`）。默认语言无前缀、其它语言走 `/<code>/posts/<slug>/`。列表页只列默认语言；搜索索引含全语言；`hreflang` 由 `BaseLayout` 的 `alternates` prop 输出。
- **日期**：`pubDate` 以 UTC 零点解析（`src/lib/date.ts`），格式化按 `site.lang`。
- **taxonomy slug**：`src/lib/taxonomy.ts` 的 `toTaxonomySlug`（NFKC → trim → 小写 → 空白转 `-` → 去 `/ ? # % \` → 保中文）；路由与链接必须同源。

---

## 6. 数据层与工具（src/lib）

### 6.1 导出清单（`src/lib/blog.ts`）

| 函数 | 用途 |
|---|---|
| `getAllPublishedPosts()` | 全语言已发布，降序 |
| `getDefaultLangPosts()` / `getPublishedPosts()` | 默认语言列表（首页/分页用） |
| `getPostBySlug(slug)` / `getPostByLangSlug(lang, slug)` | 文章页路由取数 |
| `getPrevNext(entry)` | 同语言前/后篇 |
| `getTranslations(entry)` | 同 slug 其它语言 Map（语言切换器用） |
| `getAllTags()` / `getAllCategories()` | 计数降序 |
| `getPostsByTag(tag)` / `getPostsByCategory(name)` | 详情页 |
| `getArchiveGroups()` | `{year,label,posts}` 降序分组 |
| `getFeaturedPosts()` | 首页精选 |
| `toPostSummary(entry)` / `sortPostsDesc(entries)` | 摘要/排序（复制数组，不改缓存） |
| `getPostLang/getPostSlug/getPostUrl` | 语言/路径推导（列表、索引、hreflang 都靠它） |

其它：
- `date.ts`：`parseISODate`、`toISODateString`、`formatDate(style,timeZone='UTC')`、`formatYear`。
- `reading-time.ts`：剥离 Markdown 后 CJK 300 字/分、英文 200 词/分；`getReadingStats`。
- `nav.ts`：`partitionNavItems`、`isActivePath`、`toNavEntries/toMenuEntries/toMenuGroups/buildMorePanelNodes`（more 面板行/分组/焦点索引的唯一数据来源）。
- `pages.ts`：页面配置加载（`import.meta.glob` eager）、`resolvePageConfig`、`getPageRoutes`、`PAGE_TEMPLATES`、`isReservedPageSlug`、`PageNavConfig`。
- `renderer.ts`：`renderPost(entry)` 唯一渲染入口，返回 `{Content, headings}`；再导出 `MARKDOWN_PIPELINE`。
- `toc.ts`：headings → 嵌套树/扁平列表（h2–h4）。
- `theme.ts` / `theme-init.ts`：主题模式、localStorage、无闪烁内联脚本。
- `taxonomy.ts`：slug/path。
- `search.ts`：`normalizeQuery/tokenize/extractHeadings/parseSearchIndex/highlightSegments/searchIndex`（纯函数，客户端与服务端共用）。
- `comments.ts`：评论 provider 参数清洗/校验。
- `injections.ts`：读取 `siteConfig.injections` → 四位置片段；npm 模式从 `node_modules/<pkg>/<file>` 读取并内联；文件缺失或 ESM `import/export/require(` 直接构建报错。

### 6.2 Markdown 管线（`src/lib/markdown/`）

`pipeline.ts` 汇总并导出给 `astro.config.ts`：

- `remarkPlugins`：`remark-math`（math.enabled）+ 其它（见文件；prose 相关修复 `prose.ts`）。
- `rehypePlugins`（顺序有意义）：`rehype-katex` / `rehype-mathjax`（按 engine）→ `rehype-raw`（内联 HTML）→ `headings`（锚点）→ `links`（外链 target/rel 判定）→ `images`（lazy/decoding/尺寸/lazy 淡入）→ `footnotes` → `tables`（包滚动容器）→ `task-lists`（checkbox disabled）→ `labels`（语言标签）→ `code-block`（包裹 + 注入样式/脚本，每页一次）。
- `math.ts`：`siteConfig.math` → 插件数组；**关闭时数组为空**。KaTeX 样式由 `components/math/MathStyles.astro` 用 `?url` 导入，按文章内容（`hasMathContent`）条件输出 `<link>`；`__YORU_MATH_ENABLED__` 让 Rollup 在关闭数学时整段 tree-shake，产物无 katex CSS/字体/JS。
- `code-block.ts`：`CODE_THEMES`、`codeMetaTransformer()`（Shiki transformer，解析 fence meta）、`rehypeCodeBlocks()`（把 `<pre>` 包成 `figure.code-block`，注入 header、行号/高亮/diff 类、每页一次的 `<style>` + `<script>`）。`code-meta.ts` 解析 `title="..."`、`{1,4-6}`、`diff`、`showLineNumbers/noLineNumbers`。
- `walk.ts`：hast 遍历/class/文本工具（被多个插件复用）。`images.ts` 还负责 `<img>` 的 `=宽x高` title 约定与 alt 规则。
- `MathStyles.astro`：按页条件输出 KaTeX 样式表链接；只有含公式的页面才请求 28KB KaTeX CSS（无公式文章不再加载）。

**代码块复制**：`src/scripts/code-copy.js`（IIFE、无模块语法、`window.__yoruCodeCopy` 幂等、document 事件委托 `[data-code-copy]`）；行号由 CSS 生成、不写入 DOM，因此 `code.textContent` 即纯代码。

---

## 7. 路由表（src/pages）

| 路由 | 文件 | 说明 |
|---|---|---|
| `/` | `index.astro` | 首页（Hero + 信息流 + 侧栏 + 分页入口） |
| `/page/[page]/` | `page/[page].astro` | 首页分页（第 2..N 页；第 1 页即 `/`） |
| `/posts/[slug]/` | `posts/[slug].astro` | 默认语言文章页（renderPost + TOC + 前後篇 + 评论挂载） |
| `/[lang]/posts/[slug]/` | `[lang]/posts/[slug].astro` | 其它语言文章页（同管线；hreflang/切换器） |
| `/[...page]/` | `[...page].astro` | 页面文件夹自动路由（保留路径过滤；未知 404） |
| `/categories/` `/tags/` | 由页面文件夹（content/pages/categories|tags）生成 | 总览模板 |
| `/categories/[category]/` `/tags/[tag]/` | `categories/[category].astro` / `tags/[tag].astro` | 详情（getStaticPaths 只产真实项；不产空路由） |
| `/archives/` `/about/` `/links/` `/posts/` | 页面文件夹 | 模板页（ListTemplate 等） |
| `/404.html` | `404.astro` | 自定义 404（非模板） |
| `/search-index.json` | `search-index.json.ts` | 构建期搜索索引（`{url,title,description,tags,category,date,headings,lang}`） |
| `/rss.xml` | `rss.xml.ts` | `@astrojs/rss`；`seo.feed=false` 时由 `feedGuard` 删除产物 |
| `/robots.txt` | `robots.txt.ts` | sitemap 开启时带 `Sitemap:` 行 |
| `/sitemap-index.xml` | @astrojs/sitemap | filter 排除 404/search-index/rss/robots |

**页面文件夹 = 路由**：`src/content/pages/<dir>/` 里 `config.ts` 与 `content.md` 可单独存在；`template` 省略默认 about（通用 Markdown 页），标题回退文件夹名；保留路径（`page/*`、`posts/*`、`tags/*`、`categories/*`、`404`、`images`、`search`、`en/*`…）不可占用。

---

## 8. 组件清单（src/components）

### nav/
- `Navbar.astro`（6.2KB）：导航壳；**两态**：Hero 页 = 顶部绝对定位透明条，随 Hero 滚出；Hero 离屏后固定居中圆角条滑入；非 Hero 页首帧即浮动条。读取 `heroOverlay` prop / `[data-hero]` 自动检测；合并 `siteConfig.nav.items` + 页面 nav 元数据（t18）、`partitionNavItems` 溢出。
- `NavLink.astro`：单个顶级链接（active 判定、外链标记）。
- `NavDropdown.tsx`（11KB）：下拉/「更多」两个独立实例；键盘（Enter/Space/↑↓/Home/End/Esc/Tab）、外点关闭、ARIA；more 面板支持分组折叠（`NavMenuRows.tsx` + `lib/nav.ts` 的 `buildMorePanelNodes`）。**注意：面板当前绝对定位在导航内，backdrop blur 采不到页面背景（TODO D3）**。
- `NavDrawer.tsx`：移动端抽屉（滚动锁、焦点圈定、子项展开、主题切换、搜索入口跨岛事件 `yoru:search-open`）。
- `icons.tsx`：导航图标（React）。
- `ThemeToggle.tsx`：light/dark 切换；`useSyncExternalStore` 以 `data-theme` 为唯一源；同步 localStorage 与 `meta[name=theme-color]`。

### home/
- `Hero.astro`：全屏透明媒体窗口；kicker/大标题/副标题/CTA/SCROLL；四层可读性（ambient、底部渐变、暗角、文字阴影）全部来自配置；`--hero-on-media` 文字色。
- `HeroMedia.astro`：`<img>`（静态/GIF）或 `<video autoplay muted loop playsinline preload=metadata poster>`；`IntersectionObserver` 可见播放/离屏暂停；reduced-motion 只显示 poster + 播放按钮；媒体不模糊/不缩放。
- `HomeSection.astro`（8/4 栏）、`PostFeed.astro`（列表）、`Pagination.astro`（44px、当前页主色 12%、边界惰性 span）、`HomeSidebar.astro`（博主/Topics/Elsewhere）。

### post/
- `PostCard.astro`：L2 卡片；封面（fit/position/effect + coverAlt + 失败渐变占位）、meta、标题、摘要、标签；`data-acrylic` + `data-magnet="card"`；外层 `.post-card-item` 承担 `--levitate`；整卡拉伸链接 + focus ring。
- `PostHeader.astro` / `PostCover.astro` / `PostBody.astro` / `PostToc.astro` / `TocList.astro` / `PostPrevNext.astro` / `LanguageSwitch.astro`：文章页结构；TOC sticky + 滚动高亮 + `aria-current`；`LanguageSwitch` 仅在有翻译时渲染。
- `Lightbox.astro` + `lightbox.css` + `src/scripts/lightbox.ts`：正文图 `<dialog>` 放大。
- `code-block.css` / `prose.css` / `post.css`：代码块、正文、文章页样式。
- `PostCard` 的封面视差使用共享引擎的 `--px/--py`（±1，`-8px` 系数，`scale(1.06)`）。

### common/
`Button.astro`（primary/secondary/ghost，44px）、`Tag.astro`（pill，可 href，count）、`SectionHeader.astro`（[01] 序号 + 标题 + 发丝线 + 链接）、`MetaLabel.astro`、`Rule.astro`、`BackToTop.astro`（180ms 淡入 + 8px）、`chrome.css`（导航/下拉/抽屉/页脚样式与响应式）。

### page/
模板组件（每个 ≤200 行）：`AboutTemplate`、`LinksTemplate`（友链两列薄片卡）、`ListTemplate`、`CategoriesTemplate`、`TagsTemplate` + `TagCloud`/`TagGroups`、`ArchiveTemplate` + `ArchiveYear` + `archive-tree.ts`、`PageTemplate`/`PageHeader`/`PageHead`/`PageBanner`（compact banner 42vh，静态媒体，video 只取 poster）、`SectionIndex`/`group-index.ts`（字母/首字分组锚点）、`PostList`。

### search/
`SearchDialog.tsx`（13KB）：portal 对话框、combobox + `aria-activedescendant`、↑↓/Enter/Esc、焦点圈定、滚动锁、懒加载索引、AbortController、120ms 防抖、三态（加载/无结果「正文不参与检索」/可重试失败）、`aria-live` 播报；`SearchResult.tsx`、`search-index-client.ts`、`search-events.ts`、`search.css`。

### comments/、injections/、seo/、math/
- `Comments.astro` 按 provider 渲染 giscus/waline；`none`/`comments:false` → null（零节点）。
- `HeadInjections/BodyStartInjections/BodyEndInjections/FooterInjections.astro`：空数组不输出节点；footer 注入经 `Footer.astro` 的 `<slot name="footer-extra" />` 落在 `<footer>` 内。
- `seo/JsonLd.astro`：`<script type="application/ld+json">`（`<` → `\u003c`）。
- `math/katex-layout.css`：仅随 KaTeX 虚拟模块进入产物。

### layouts/BaseLayout.astro
html lang、title 模板、canonical/OG/Twitter、favicon、theme-color 双 meta、theme-init、WebSite JSON-LD（`jsonLd` prop 可附加）、Navbar/Footer、脚本引入（acrylic/reveal）、四位置注入。**注意：当前没有 Article/BreadcrumbList JSON-LD（TODO D2）**。

---

## 9. 设计系统与动效引擎（底层实现）

### 9.1 Token（src/styles/tokens.css）

- 颜色：`--color-bg/bg-deep/surface/surface-strong/text/text-soft/text-muted/border/edge/edge-soft/shadow/primary/accent/titlebar-bg/titlebar-text/on-overlay`（明暗两套；primary/accent 会被配置覆盖）。
- 材质：`--sheet-alpha` 明 .46 / 暗 .40；raised .58/.52；`--sheet-fill(-raised)`；`--sheet-blur` 14/18px；`--sheet-saturate`；`--sheet-press-mix`；`--sheet-edge-width`；`--shadow-float`（几乎不可见）。
- 动效：`--motion-1..5` 120/160/200/240/280ms、`--motion-enter` 560ms、`--ease-out`、`--ease-in-out`、`--ease-magnet`（cubic-bezier(.55,0,.85,.2)）。
- 磁力/弹簧：`--spring-stiffness 520`、`--spring-damping 43`、`--spring-press-stiffness 700`、`--spring-press-damping 42`、`--magnet-perspective 800px`、`--magnet-tilt 4deg`（卡片 1.5deg）、`--magnet-depth 3.2px`、`--magnet-sink .6px`、`--press-scale .992`、`--press-sink 1.6px`、`--press-tilt 0deg`。
- 降级：`prefers-reduced-motion` 时间尺→1ms、倾斜/磁力→0；`prefers-reduced-transparency` α→.94、模糊→0；`@supports not (backdrop-filter)` 兜底。字体/字号/间距/圆角/z-index 同文件。

### 9.2 基元（src/styles/global.css）

`.acrylic`：填充 + `color-mix` 按压透色 + **单条 1px 发丝线** `color-mix(edge-soft 70%, transparent)` + `--shadow-float` + `backdrop-filter`；`::before` 折射渐变（方向随 `--magnet-angle`）；`.acrylic--raised` 抬升层；`.acrylic--interactive` 组合 `perspective + rotateX/Y×(1-press) + translateY(sink) + scale`（每一帧由引擎写变量，**不设 transition**）；`[data-acrylic-surface]` 零 transform，`:has()` 仅 5% 主色 `box-shadow` 反射；嵌套 `[data-acrylic] [data-acrylic]` 关闭 backdrop（防接缝）。另有 `@view-transition` 页面过渡、排版/prose、selection/scrollbar/focus。

> 2026-11 修复记录：已移除纯白顶线与高亮描边（"黑白边"根因），卡片移除 `data-acrylic-surface`、封面内环、静态 `will-change`。**尚未实现**：`--sheet-tint` 叠色模型与磁力颜色平滑（见 TODO D4）。

### 9.3 磁力引擎（src/scripts/acrylic.ts，17KB）

- **单枢轴**：`closest('[data-acrylic]')` 只命中最内层；全局唯一 `activeSheet`；激活前先 deactivate（移除 inline `will-change`、清变量、停 follow rAF）。
- **场计算**：`d=hypot(px,py)`、`P=0.45+0.55(1-d)`、`D=3.2px×P×d`、`tilt=atan2(D, 0.5×min(w,h))`（上限控件 4°/卡片 1.5°，量化 0.05°）、`sink=.6×P`、`transmit=D/1.4px`；`data-magnet-depth` 衰减 2→.6、3→.5、≥4→.4。
- **弹簧**：hover 跟随 k=700/c=42；按下 k=700/c=42；释放 k=520/c=43；半隐式积分、dt 上限 32ms、restDelta 0.001/0.0005 停帧；`WeakMap` 状态。
- **生命周期**：pointermove/pointerover 激活；pointerout 未按下清理；pointerdown `setPointerCapture`；pointerup/cancel 清理；document pointerleave / window blur / visibilitychange(hidden) clearAll。
- **滚动**：passive+rAF；无按压立即 deactivate；停止 120ms 后 `elementFromPoint` 重激活一张；按压中不换目标。
- **降级**：reduced-motion / coarse pointer 不激活场、不写 will-change（press 仍生效）。
- **状态机**：rest → hover（倾斜+透色，不缩放）→ press（`tilt×(1-press)` 压平、sink+1.6px、scale .992、整体更透、边缘光减弱）→ release（仍在控件上回 hover，否则 rest）。

### 9.4 其它运行时脚本

- `reveal.ts`：`[data-enter]` 首屏编排（70ms 交错、最多 6 个、620ms）与 `[data-reveal]` 滚动显现（40ms 交错、480ms、只触发一次）；reduced-motion 直接终态。
- `lightbox.ts`：正文图 `<dialog>`（Esc/遮罩关闭、焦点圈定/还焦、关闭动画时长从 CSS 读）。
- `prose-images.ts`：图片 load 后淡入（220ms）。
- `theme-init.ts`（`src/lib`）：head 内联，首帧前写 `data-theme` + `color-scheme`，无闪烁。

### 9.5 导航两态（Navbar + chrome.css）

- Hero 页：`.nav-shell[data-nav-state='auto'|'overlay']` 为 absolute，`.nav-bar` 全宽透明，随 Hero 滚出；Hero 全离屏后中屏固定条滑入（`min(60rem,100%-32px)`、22px、`-16px→10px`、220ms、无回弹）。
- 非 Hero 页：首帧即浮动条。
- 移动端：≤767px 隐藏内联链接/搜索/主题，只留汉堡（`NavDrawer`），≥768px 隐藏抽屉槽。

---

## 10. 搜索实现

- 索引：`/search-index.json`（构建期，`getAllPublishedPosts`；含 `lang`；headings 为 h2/h3 纯文本，跳过 fenced code）。
- 算法：`src/lib/search.ts`；权重 title 5 / tags 3 / headings 2 / description 1（每词每字段计一次）；多词 AND；CJK 子串；分数+日期降序；最多 12 条；`highlightSegments` 返回分段（禁 innerHTML）。
- UI：`SearchDialog.tsx` 入口（导航按钮、Ctrl/Cmd+K、`/`、抽屉事件），只首次打开 fetch 并模块缓存；`aria-activedescendant` 焦点留在输入框。

---

## 11. 评论与注入

- `Comments.astro`：`provider='none'` 或 `comments:false` → 不渲染任何节点；giscus（repo/repoId/category/categoryId/mapping/theme/lang/reactionsEnabled/inputPosition）、waline（serverURL/lang/dark/reaction）；只在文章页挂载（`[slug].astro`，前后篇之后）。
- `injections.ts`：四位置（head/body-start/body-end/footer）× inline/module/npm；npm 解析 `node_modules/<pkg>/<file>`（file 缺省 module→browser→main），文件缺失或含 ESM 语法 → **构建期报错**；空数组零节点；与评论不做自动去重（文档警告）。

---

## 12. i18n（当前状态：字典已就绪，**接线未完成**）

- `src/i18n/{index,types,zh-CN,en}.ts`：`Lang='zh-CN'|'en'`；`zh-CN` 为 `as const` 规范形状，`en` 标注 `Dictionary`（缺 key 编译失败）；`t(key, params?)` 支持 `{name}` 插值；语言 = `siteConfig.site.lang`，未知回退 zh-CN；89 key/7 组。
- **现状**：仅 `LanguageSwitch.astro` 引用 i18n；导航/搜索/页脚/文章页/模板页/404 仍为硬编码中文（TODO D5）。日期本地化已走 `site.lang`。
- 文章级多语言（独立）：目录约定见 §5；`/[lang]/posts/[slug]`、`LanguageSwitch`、`hreflang` 已实现。

---

## 13. SEO 与站点产物

- `BaseLayout`：canonical、title 模板、description、OG/Twitter、favicon、theme-color 双 meta（JS 同步切换）、WebSite JSON-LD、RSS `rel=alternate`（仅 feed 开启）。
- sitemap：`seo.sitemap` 时注册 `@astrojs/sitemap`，filter 排除 `/404`、`/search-index.json`、`/rss.xml`、`/robots.txt`。
- RSS：`rss.xml.ts` 用 `getPublishedPosts`，`feedMaxItems` 截断，`pubDate` 为 RFC 822（RSS 2.0 规范）；`seo.feed=false` 时 `feedGuard` 删除产物且不输出 head link。
- robots：`robots.txt.ts`，sitemap 开启时带 `Sitemap:` 行。
- **缺口**：Article/BlogPosting + BreadcrumbList JSON-LD 未实现（TODO D2）。

---

## 13.5 收尾修复记录（2026-11-08，交接前最后一轮）

| 修复 | 细节 |
|---|---|
| `node_modules` 被清空 | 重新 `npm install`（530 包）；dev 报 `@astrojs/react/server.js` 缺失即此原因 |
| 4 个 TS 错误 | `code-block.ts` 的 hast `raw` 节点 + `className` 收窄；用 `rawNode()` 与 `as unknown as ElementContent` 修掉 |
| 卡片黑白边 | `.acrylic` 收敛为单条 `edge-soft 70%` 发丝线，删纯白 inset 顶线；`PostCard` 去掉 `data-acrylic-surface`、封面内环、静态 `will-change`；surface `:has` 反射改为 5% 主色 shadow |
| Hero 导航透明 | overlay 态去掉 sheet/边框/阴影/blur 与激活胶囊，改为白字 + 2px 发丝下划线；图标按钮透明；hover 才出现 10% 白底 |
| 下拉面板"实心板" | `NavDropdown` 改 `createPortal(document.body)` + fixed 坐标（trigger rect；scroll/resize rAF 更新）；over hero 用深色玻璃（`--color-overlay` 58% + 模糊 + 浅色文字），不再被 transformed nav 截断 backdrop |
| 文章点不开（关键 bug） | 引擎对 `[data-acrylic]` 调 `setPointerCapture` 会吞掉卡片 click；已移除 capture，按压状态改由 document 级 `pointerup` 收尾。CDP 实测卡片点击可跳转文章 |
| 滚回顶部导航消失 | `Navbar` 的 sync 在 `hiding` 状态仍 `clearTimeout`，每次滚动取消切换；改为只有 `floating` 才启动退出计时。CDP 实测回顶后 `state=overlay`、可见 |
| 浮动导航"白条" | `theme.titleBar.opacity` 0.72→0.55、`blur` 14→18px；`.nav-bar::before` 顶线纯白→32% |

截图：`docs/screenshots/hero-nav-transparent.png`、`hero-dropdown-portal.png`、`article-floating-nav.png`。

## 14. 当前完成度矩阵

| 模块 | 状态 | 证据/文件 |
|---|---|---|
| 配置契约（常用/进阶、逐字段中文） | ✅ | `src/config/site.config.ts` |
| 设计 token/明暗/主题切换 | ✅ | `tokens.css`、`theme-init`、`ThemeToggle` |
| 磁力引擎 + 单枢轴 + will-change 生命周期 | ✅ | `acrylic.ts`（CDP 实测 1/0/1/0） |
| 导航（下拉/更多分组/抽屉/两态/页面 nav 合并） | ✅ | `nav/*`、`lib/nav.ts`、`nav` 元数据 |
| 首页 Hero（图/GIF/视频 + 四层可读性）+ 信息流/侧栏/分页 | ✅ | `hero/*`、`home/*` |
| 文章管线（渲染器切换、KaTeX/MathJax、TOC、前后篇、封面） | ✅ | `renderer`、`markdown/*`、`post/*` |
| 代码块（Shiki 双主题/文件名/行号/diff/行高亮/复制） | ✅ | `markdown/code-block.ts`、`code-copy.js` |
| 正文图片（lazy/尺寸/alt/灯箱）+ MD 细节（锚点/外链/脚注/表格/任务列表） | ✅ | `markdown/images|links|footnotes|tables|task-lists`、`Lightbox` |
| 搜索（索引/命令面板/ARIA/缓存） | ✅ | `search-index.json.ts`、`lib/search.ts`、`SearchDialog` |
| 页面模板 + 页面文件夹 + 详情路由 + icon 注册表 + 404 | ✅ | `lib/pages.ts`、`pages/*`、`components/page/*` |
| 评论（giscus/waline/none 零渲染） | ✅ | `comments/*`、`lib/comments.ts` |
| 四位置注入（inline/module/npm） | ✅ | `lib/injections.ts`、`injections/*` |
| SEO（sitemap/RSS/robots/WebSite JSON-LD/theme-color） | ✅（文章 JSON-LD 缺） | `rss.xml.ts`、`robots.txt.ts`、`astro.config.ts` |
| 文章级多语言 + hreflang + 切换器 | ✅ | `[lang]/posts/[slug].astro`、`LanguageSwitch` |
| i18n 字典 | ✅ | `src/i18n/*` |
| 叠色 tint 模型 + hover 颜色平滑 | 🟡 部分 | 黑白边已修；`--sheet-tint`/压力弹簧平滑未做 |
| 下拉面板 portal 玻璃化 | ✅ | portal + hero 深色玻璃；见 §13.5 |
| 阅读进度/相关文章/分享 | ❌ | 无组件 |
| i18n 全站接线 + 无障碍加固 | ❌ | 仅 LanguageSwitch 使用字典 |
| QA 报告（12 项 + 截图证据） | ❌ | `scripts/qa/audit.mjs` 已有，报告未产出 |
| 文档定稿（README/指南/目录树已初稿） | 🟡 | `README.md`、`docs/customization.md`、`docs/directory-structure.md` |

---

## 15. TODO（按优先级；每项含涉及文件与验收）

**D1 开发环境：忽略 `.tmp` 监听**
- 文件：`astro.config.ts`（`vite.server.watch.ignored: ['**/.tmp/**']`）。
- 验收：成员/脚本在 `.tmp` 构建时 dev 不重启；HMR 正常。

**D2 文章 JSON-LD**
- 文件：`BaseLayout.astro`（`jsonLd` prop 已存在）、`posts/[slug].astro`、`[lang]/posts/[slug].astro`、`components/seo/JsonLd.astro`。
- 内容：`Article`/`BlogPosting`（headline/description/datePublished/dateModified/author/url/mainEntityOfPage/image/inLanguage）+ `BreadcrumbList`（首页 → 文章列表 → 标题）；模板页 `WebPage` + Breadcrumb；每页一个 JSON-LD 数组。
- 验收：每页 JSON-LD `JSON.parse` 成功、WebSite 仅一份、Article 日期格式 ISO。

**D3 下拉面板 portal + 玻璃材质（已完成 2026-11-08）**
- 实现见 §13.5：`createPortal(document.body)` + fixed 坐标 + hero 媒体上深色玻璃；后续只需明暗/移动端回归。

**D4 叠色 tint 模型 + hover 颜色平滑**
- 文件：`tokens.css`（`--sheet-tint`、`--sheet-tint-strong`）、`global.css`（填充叠加 tint）、`acrylic.ts`（`--magnet-pressure/transmit/sink` 与倾斜共用 follow 弹簧）。
- 规则见 `docs/design-language.md` §0.7：hover 注入 5–8% 主色 tint、press 再叠 ≤8% `--color-bg`；不引入不透明白；高光 α ≤18%（hover ≤24%）。
- 验收：hover 进入/离开颜色连续（贴 3 帧 background-color 值）；明暗卡片无白圈/深边。

**D5 i18n 全站接线 + a11y**
- 文件：所有 `src/components/**`、`src/pages/**`。
- 用 `t()` 替换 UI 硬编码（nav/search/home/post/taxonomy/footer/common 组）；用户配置文案不翻译；补 `post.share.*`/`post.related.*` 于 D6 落地后。
- a11y：landmarks、唯一 h1、icon 按钮 aria、aria-current、skip link、表格 thead、img alt 回退、focus-visible、reduced-motion/transparency、对比度（正文/按钮 ≥4.5、大标题 ≥3）。
- 验收：`site.lang='en'` 构建 UI 全英文且无缺 key；键盘全流程；对比度表。

**D6 阅读进度 / 相关文章 / 分享**
- 文件：新增 `components/post/ReadingProgress.astro`（fixed top 2px、rAF）、`RelatedPosts.astro`、`ShareButton.astro`（navigator.share → 复制回退）；`blog.ts` 加 `getRelatedPosts`；`site.config.ts` 加 `posts.related`；挂到 `posts/[slug].astro`（F 开头顺序：正文后、前后篇前）。
- 验收：相关排序（共享 tag → 同分类 → 最新，0 条隐藏）；进度条随滚动；分享复制成功提示。

**D7 QA 报告**
- 用 `scripts/qa/audit.mjs`（`--allow-pending` 可跳过未完成组）+ CDP 截图（`.tmp/edge-profile`；Edge 需在可用环境中运行）；产出 `docs/acceptance-report.md`（12 项清单 + 设计 §8 + 截图表 + git 审计）。
- 注意：`audit.mjs` 42KB，分组检查；先在 `--allow-pending` 下跑通再收紧。

**D8 文档定稿**
- `README.md`、`docs/customization.md`、`docs/directory-structure.md` 已有初稿；补 D1–D7 后的一致性、命令验证、截图链接；把本手册的"当前状态/待办"同步进去。

---

## 16. 开发约定（硬性）

1. 代码标识符/注释用英文；面向用户配置注释与文档用中文；站点文案走配置。
2. **只用 UnoCSS**，禁止 Tailwind；颜色/圆角/阴影/动效必须来自 `tokens.css` 或 `uno.config` 主题；组件内不写裸色值/裸时长。
3. TypeScript strict，禁止 `any` 泛滥；组件 ≤200 行（`NavDropdown` 曾拆出 `NavMenuRows`），单一职责；Astro 静态优先，React 仅交互岛。
4. **磁力层级**（`docs/design-language.md` §13.4）：`data-acrylic` = 原子控件（整体动）；`data-acrylic-surface` = 容器（零 transform）；`data-magnet="card"` 卡片；`data-magnet-depth` 衰减；文字/图标随外壳整体动，禁止独立 transform；带 transform 容器内禁 `backdrop-filter`。
5. **Git**：Conventional Commits、逐逻辑单元提交、只 `git add` 自己路径、`index.lock` 等 2 秒重试、不提交 `dist/.astro/.tmp/.agent-teams`（详见 `AGENTS.md`）。
6. 验证构建用 `.tmp/build-<task>/`，结束后删除。

---

## 17. 已知坑（踩过）

- **LightningCSS** 会把 `backdrop-filter` + `-webkit-backdrop-filter` 成对声明合并成只剩前缀版；只写标准属性（已在 `global.css` 修复）。
- **Astro CSS 收集**：条件渲染组件仍会收集其静态 import 的 CSS；KaTeX 样式改用「CSS `?url` + `define` 门控 + 条件 `<link>`」才做到按页加载（`MathStyles.astro`）。
- **hast `raw` 节点**：类型不在 `RootContent` 的常规联合里；`code-block.ts` 用 `rawNode()` + `as unknown as …`，改动时注意保持。
- **backdrop-filter 嵌套**：transformed 祖先会截断 backdrop 根（下拉面板"实心板"的原因）；容器内层禁用 backdrop。
- **草稿**：过滤依赖 `import.meta.env.PROD`，dev 可见；分页/列表取数统一走 `getDefaultLangPosts`。
- **时区**：日期以 UTC 解析，避免本地时区漂移。
- **页面保留路径**：新增页面文件夹不要与 `/page`、`/posts`、`/tags`、`/categories`、`/search`、`/en` 等冲突。
- **i18n 未知语言**：`resolveLang` 回退 zh-CN；文章目录只有命中 `i18n.languages` 的 code 才当作译文，其余目录作为嵌套 slug。
- **不要对 `[data-acrylic]` 调 `setPointerCapture`**：会把卡片/链接的合成 click 目标改成捕获元素，导致"文章点不开"。按压状态用 document 级 `pointerup` 收尾即可（已修复）。
- **Navbar 状态机**：`hiding` 状态下不要 `clearTimeout`，否则每次滚动都会取消"回到 overlay"的定时器，滚回顶部后导航不可见（已修复）。
- **dev 与 build 并发**：共享 `.astro` 缓存可能瞬时抖动，重跑即可；截图前先等 build 完成（曾出现截图时资源缺失的假象）。
- **无头截图**：需要可用环境启动 Edge；用独立 `--user-data-dir=.tmp/...`；截前等 `readyState/fonts/images`，否则会截到入场动画中间帧。

---

## 18. 验收清单映射（原始 12 项）

| 验收项 | 现状 |
|---|---|
| 液态/亚克力 + 扁平混合，明暗切换正常 | ✅（材质已收敛为发丝边） |
| 导航下拉与「更多」同时存在且互不冲突 | ✅（还支持溢出分组折叠） |
| 移动端导航/Hero/卡片/下拉可用 | ✅（下拉移动端由抽屉承载） |
| Hero 在二次元图与摄影图上文字清晰 | ✅（素材 + 四层可读性） |
| 博主侧栏桌面在列表右侧 | ✅ |
| 评论关闭零渲染零加载 | ✅（构建产物 grep 验证） |
| 数学公式可开关/可切换，关闭零注入 | ✅（含 CSS/字体 gate） |
| Markdown 渲染器可配置切换 | ✅（astro/mdx，`.mdx` 目录约定） |
| 页面模板一键新建 + icon 集中可改 | ✅ |
| 插件注入四位置生效 | ✅（含 npm 内联与错误行为） |
| 所有可调参数集中配置 + 注释 | ✅ |
| 无死代码/无 any 泛滥/无超大组件 | 🟡（存在未接线 i18n 字典、未用到的 tint 计划；无大组件） |

---

## 19. 交接时的团队状态

- 本仓库的开发由 AgentTeams 多成员并行完成；**成员会话已因账户额度（ACCOUNT_QUOTA）全部中断**，当前工作由主会话（captain）完成收尾。`node_modules` 曾被清空，已重新安装。
- 已提交的关键提交（从旧到新）：`9157d39` 多语言、`377621a` 切换器、`d069b43` hreflang、`45aa468` 页面导航合并、`45bf8cd` README、`cf66289` rehype-raw、`5e6c782` 代码块、`e0fd6e6` 正文图片/灯箱、`6e45535` 文档、`82bc418` QA 工具、`62cf089` AGENTS、`5bbaefe` 发丝边修复、`34f2df6` 截图。
- 继续开发走正常 git 流程即可；如需恢复团队协作，先确认额度可用，再按 `docs/feature-spec.md` 的 DAG 重派 D1–D8。

---

**最后更新**：2026-11-08。若文档与代码冲突，以代码 + `docs/design-language.md` + `docs/feature-spec.md` 为准，并顺手修正本文。
