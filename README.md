# Yoru

> **状态：不可用。项目仍有很多 BUG，请勿用于生产环境。**
>
> Status: not usable — many known bugs remain. Do not use it in production.

> 夜色为纸，代码为光。

Yoru 是一个配置驱动的 Astro 博客主题：悬浮亚克力薄片（局部液态玻璃）、磁力交互、明暗主题、克制的排版节奏，以及一套「改配置就能用」的导航 / 首页 / 内容管线 / 页面模板 / 评论 / 插件注入机制。

主题只有一份配置契约 `src/config/site.config.ts`：站点信息、首屏、页脚、主题色与材质、导航、布局、文章机制、数学公式、评论、注入、页面图标、SEO 全部收敛在这一处；改配置即可换肤和换结构，不需要动组件。

- **框架**：Astro 7（静态输出）+ React 岛（导航下拉、移动端抽屉、搜索、主题切换）
- **样式**：UnoCSS，工具类与组件样式全部映射到 `src/styles/tokens.css` 的 CSS 变量
- **内容**：Markdown（可选 MDX），frontmatter 由 `src/content.config.ts` 的 zod schema 校验
- **产物**：纯静态文件，无运行时数据库、无第三方搜索服务、无图标字体

## 特性

以下均为当前代码已实现的能力（对应实现见 `docs/directory-structure.md`）。

- **亚克力材质与磁力交互**：薄片的填充、模糊、单一发丝描边、阴影与磁力参数集中在 `src/styles/tokens.css`；`src/scripts/acrylic.ts` 是唯一的指针/按压引擎，写入 `--px` / `--py` / `--magnet-*` / `--press`，任意时刻只有一张薄片带 `will-change`；`prefers-reduced-motion` 与触摸设备自动降级为无色偏、无倾斜的按压回弹。
- **明暗主题**：`theme.defaultMode`（`system` / `light` / `dark`）决定首次访问的外观，首屏内联脚本在绘制前写入 `data-theme`（无闪烁），用户手动切换后记入 `localStorage`（键 `yoru-theme-mode`），`<meta name="theme-color">` 跟随当前主题的 `--color-bg`。
- **配置驱动导航**：`nav.items` 支持普通链接、二级下拉（`children`）与外链标记（`external`）；顶级项超过 `nav.moreThreshold` 时其余项进入「更多」下拉并支持分组折叠；小于 768px 自动切换为移动端抽屉（焦点圈定、Esc 关闭、滚动锁定）。
- **Hero 图片 / 视频 / GIF**：`hero.media` 支持静态图、GIF 与静音循环视频；视频仅在可见时播放，`prefers-reduced-motion` 下只显示 `poster` 并提供可聚焦的播放按钮；`hero.overlay` 用 ambient / 底部渐变 / 暗角三层保证文字可读。
- **文章渲染器切换与数学公式**：`markdown.renderer` 在 `astro` 与 `mdx` 之间切换（切到 MDX 需重启 dev）；`math.enabled` / `math.engine` 支持 KaTeX 与 MathJax，关闭数学时产物中不出现任何 KaTeX CSS/字体/JS。
- **目录（TOC）**：`posts.toc.enabled` 控制；桌面为 sticky 右栏，移动端折叠为 `<details>`，滚动高亮由 IntersectionObserver 触发、几何判定定序，选择标题后自动收起。
- **阅读辅助与图片预览**：`posts.readingProgress` 顶部进度条、`posts.relatedPosts` 文末相关文章（标签/分类相似度排序，不足时补同语言最新）、`posts.imageZoom` 正文图片大图预览（Esc / 背景关闭、背景 inert 与焦点圈定）；四项均可由文章 frontmatter 的 `toc` / `related` / `readingProgress` / `imageZoom` 单篇覆盖。
- **分类 / 标签 / 归档与详情路由**：`/categories/`、`/categories/<slug>/`、`/tags/`、`/tags/<slug>/`、`/archives/` 全部从已发布文章自动生成，slug 由 `src/lib/taxonomy.ts` 统一派生（NFKC → 小写 → 空白转 `-` → 去掉 URL 危险字符，保留中文）。
- **页面文件夹 + 页面配置**：`src/content/pages/<folder>/{config.ts,content.md}` 自动成为 `/<folder>/`；6 个内置模板（`about` / `links` / `list` / `categories` / `tags` / `archive`），页面级可覆盖标题、描述、kicker、首屏、友链数据、导航元数据与 about 作者卡（`author`，未写字段沿用全局）；会与真实路由冲突的 slug 自动跳过。
- **嵌套内容目录**：`src/content/posts/<folder>/<slug>.md` 会成为 `/posts/<folder>/<slug>/`（首段目录命中 `i18n.languages` 时才视为译文），便于按主题或来源组织文章。
- **评论**：`comments.provider` 取 `none` / `giscus` / `waline`；`none` 时零容器、零脚本、零请求；单篇文章可用 frontmatter 的 `comments: false` 关掉。
- **插件注入**：`injections` 支持 `head` / `body-start` / `body-end` / `footer` 四个挂载点 × `inline` / `module` / `npm` 三种方式；`npm` 方式从 `node_modules` 读取文件原样内联（不打包），无注入时不输出任何节点。
- **站内搜索**：构建期生成 `/search-index.json`（只含已发布文章的标题、标签、分类、小标题与描述）；`Ctrl`/`Cmd + K` 或 `/` 打开命令面板，120ms 防抖、最多 12 条结果，索引按需懒加载并缓存。
- **SEO 基础设施**：canonical / Open Graph / Twitter 卡片、`sitemap-index.xml`、`rss.xml`、`robots.txt` 与 `WebSite` JSON-LD；sitemap 文章条目带 `lastmod`（`updatedDate ?? pubDate`），三者的开关都在 `seo` 配置里。
- **文章级多语言（可选）**：`siteConfig.i18n.languages` 声明语言列表（第一项是默认语言），译文放在 `src/content/posts/<code>/`，自动生成 `/<code>/posts/<slug>/`、语言切换器与 `hreflang`；只有一种语言时整项功能关闭，列表/归档只列默认语言。
- **类型化 UI 字典**：`src/i18n` 提供 zh-CN（`as const` 规范形状）与 en 两套文案，`t(key, params?)` 支持 `{name}` 插值；en 缺 key 会编译失败。
- **全局音乐播放器（可选）**：`player` 支持 APlayer 曲目列表与 MetingJS 歌单；音频地址可用 `/public` 相对路径或外部 HTTP(S)，皮肤走主题 token；库文件按需加载，关闭时不渲染且产物不含播放器资源。
- **文章内嵌媒体与脚本**：Markdown 正文可直接写 `<video>` / `<audio>` / `<iframe>` 与内联 `<script>`；视频与音频的 `controls` 由主题接管为主题化播放条（播放、进度、时间、音量、全屏）。
- **加载与导航优化**：首屏进度条、`prefetch`（悬停预取）、播放器与数学样式按需加载（无公式文章不请求 KaTeX CSS）、本地图片构建期探测固有尺寸避免 CLS、`prefers-reduced-motion` 降级。
- **无障碍与降级**：跳过链接、`header`/`nav`/`main`/`footer` 地标、`:focus-visible` 焦点环、≥44px 触控目标、`prefers-reduced-motion` 与 `prefers-reduced-transparency` 的完整降级。
- **其他**：404 页面、`/page/2` 起的首页分页（`posts.perPage`）、文章上一篇/下一篇、返回顶部按钮。

## 快速开始

环境要求：Node.js ≥ 22.12.0（见 `package.json` 的 `engines`）与 npm。

```sh
npm install
npm run dev
```

开发服务器默认在 <http://localhost:4321>。首次运行前请读一眼下面的「本环境注意事项」。

## 脚本

| 命令 | 作用 |
| :-- | :-- |
| `npm run dev` | 启动开发服务器（默认 <http://localhost:4321>，HMR） |
| `npm run build` | 构建静态站点到 `dist/`（按配置产出 `rss.xml`、`robots.txt`、`search-index.json`、sitemap 等） |
| `npm run preview` | 本地预览 `dist/` 产物 |
| `npm run check` | Astro 模板与类型检查（`astro check`） |
| `npm run check:style` | 源码规范检查（文件头、注释长度、TODO/emoji、尾随空格），规则见 [`CODE_STYLE.md`](CODE_STYLE.md) |
| `npm run qa` | 构建产物审计（开关、搜索索引、RSS、robots、sitemap、JSON-LD、h1） |
| `npm run verify` | `check` + `check:style` + `build` + `qa` 一次跑完 |
| `npx tsc --noEmit` | 纯 TypeScript 类型检查（不经过 Astro 编译器） |
| `npm run astro -- <args>` | 直接调用 Astro CLI，例如 `npm run astro -- --version` |

`dev` / `build` / `preview` / `check` 都通过 `node --require ./scripts/vite-windows-sandbox-shim.cjs` 预加载一个兼容 shim，原因见下。

## 目录概览

```text
.
├── astro.config.ts          # Astro / MDX / sitemap / UnoCSS / 数学产物接线，全部读 siteConfig
├── uno.config.ts            # 设计 token → UnoCSS 工具类（颜色、圆角、字体、时长、快捷类）
├── src/
│   ├── config/              # site.config.ts（唯一配置契约）+ theme.config.ts（基础颜色）+ page-icons.ts（图标注册表）
│   ├── content.config.ts    # 文章 frontmatter schema
│   ├── content/posts/       # 文章（Markdown / MDX；en/ 为译稿）
│   ├── content/pages/       # 页面文件夹（config.ts + content.md）
│   ├── layouts/             # BaseLayout：<head>、SEO、主题引导、导航、页脚
│   ├── components/          # 导航 / 搜索 / 首屏 / 首页 / 文章 / 页面模板 / 评论 / 注入 / 通用
│   ├── pages/               # 路由：首页、分页、文章、分类、标签、404 与三个静态端点
│   ├── lib/                 # 数据查询、日期、页面解析、导航、分类法、搜索、TOC、评论、注入
│   ├── i18n/                # 类型化 UI 字典（zh-CN / en）
│   ├── styles/              # tokens.css（设计 token 单一来源）+ global.css
│   └── scripts/             # acrylic（材质/磁力引擎）、reveal（滚动显现）、prose-media（正文媒体）
├── public/                  # 静态资源：favicon、头像、Hero 素材、文章封面、演示视频
├── docs/                    # customization / directory-structure / feature-spec / design-language
└── scripts/                 # Windows 沙箱兼容 shim
```

完整的目录树、每个目录的职责与「用户常改 vs 底层不改」标注见 [`docs/directory-structure.md`](docs/directory-structure.md)。

## 配置入口

**所有可调参数都在 [`src/config/site.config.ts`](src/config/site.config.ts)**；每个字段的含义、可选值与影响范围见 [`docs/customization.md`](docs/customization.md)。基础颜色另有 [`src/config/theme.config.ts`](src/config/theme.config.ts)（明暗背景下发为 CSS 变量）。

| 我想改 | 字段 | 常用 / 进阶 |
| :-- | :-- | :-- |
| 站名、副标题、描述、语言 | `site.title` / `site.subtitle` / `site.description` / `site.lang` | 常用 |
| 图标、头像、作者信息 | `site.favicon` / `site.author.avatar` / `site.author.name`、`bio`、`socials` | 常用 |
| 首屏文案、图片/视频、压暗层次 | `hero.title`、`hero.subtitle`、`hero.media`、`hero.overlay`、`hero.cta` | 常用 |
| 页脚文案、链接、版权 | `footer.text`、`footer.links`、`footer.showCopyright`、`footer.since` | 常用 |
| 文章列表机制 | `posts.perPage`、`posts.showPrevNext`、`posts.toc.enabled`、`posts.cover` | 常用 + 进阶 |
| 渲染器、数学公式 | `markdown.renderer`、`math.enabled`、`math.engine` | 常用 + 进阶 |
| 评论 | `comments.provider`（+ provider 参数） | 常用 |
| 主题色、明暗默认值、标题栏 | `theme.defaultMode`、`theme.primaryColor`、`theme.accentColor`、`theme.titleBar` | 进阶 |
| 导航 | `nav.items`、`nav.moreThreshold`、`nav.moreLabel` | 进阶 |
| 布局宽度与侧栏 | `layout.maxWidth`、`layout.showSidebar`、`layout.sidebarPosition` | 进阶 |
| 插件注入 | `injections` | 进阶 |
| 页面模板图标 | `pages.templateIcons` | 进阶 |
| SEO 产物 | `seo.sitemap`、`seo.feed`、`seo.feedMaxItems` | 进阶 |
| 文章级多语言 | `i18n.languages` | 进阶 |

内容入口：

- 文章：`src/content/posts/*.md`，frontmatter 字段以 [`src/content.config.ts`](src/content.config.ts) 为准。
- 页面：`src/content/pages/<folder>/config.ts`（可选）+ `content.md`（可选）。

## 文档

- [`docs/customization.md`](docs/customization.md)：二次开发指引（常用 15 项 + 进阶），每节写明改哪个文件、字段、影响范围与验证方式。
- [`docs/directory-structure.md`](docs/directory-structure.md)：真实目录树、目录职责、常改/不改标注与六条最短路径。
- [`docs/feature-spec.md`](docs/feature-spec.md)：功能规格（代码块、图片、搜索、评论、SEO、页面系统、多语言等验收口径）。
- [`docs/design-language.md`](docs/design-language.md)：设计语言（材质、颜色、动效、磁力场、无障碍与验收要点）。
- [`CODE_STYLE.md`](CODE_STYLE.md)：源码规范与配置分层（文件头、注释、命名、验证流程）。

## 演示素材

仓库自带一套演示素材，默认构建会用到其中一部分；正式部署前请替换成自己的素材。

- `public/images/hero/demo-photo.jpg`：示例首屏照片。示例友链里标注其来源为 [Unsplash](https://unsplash.com)（见 `src/content/pages/links/config.ts`），仅作演示；用于公开站点前请替换并自行确认授权。
- `public/images/hero/demo-anime.svg`、`public/images/posts/*.svg`：示例文章封面与备用首屏图，均为随主题提供的本地 SVG，可自由替换。
- `public/images/avatar.svg`、`public/favicon.svg`、`public/favicon.ico`：中性几何头像与站点图标，随主题提供。
- `public/media/demo-video.mp4`：视频首屏演示素材（约 1.1 MB），默认配置未引用（`hero.media` 仍指向 `demo-photo.jpg`）；启用前请确认授权与体积。

## 本环境注意事项

本仓库在一个受限的 Windows 沙箱里开发，以下三条是环境相关事实，不是主题要求：

1. **npm 缓存与镜像**：用户级 `.npmrc` 把 `cache` 指向工作区外的 `D:\13`，`registry` 使用 npmmirror 镜像。若缓存目录不可写导致安装失败，可把缓存放到仓库内（`.tmp/` 已被 gitignore）：

   ```powershell
   npm install --cache .tmp/npm-cache
   ```

2. **Astro telemetry**：沙箱拒绝写入 `AppData`，运行构建/检查时请带上环境变量：

   ```powershell
   $env:ASTRO_TELEMETRY_DISABLED='1'; npm run build
   ```

3. **Vite 的 Windows `net use` 探测**：沙箱禁止带管道 stdio 的子进程，Vite 的 realpath 优化会因此抛 `EPERM`，表现为 `require is not defined`（CommonJS 包被内联）。`scripts/vite-windows-sandbox-shim.cjs` 把这个同步异常降级为普通回调错误，`dev` / `build` / `preview` / `check` 四个脚本已通过 `node --require` 预加载它；在不受限的机器上它是透明直通。
