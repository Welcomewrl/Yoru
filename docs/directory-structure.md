# 目录结构

本文件描述仓库里**真实存在**的目录与文件、每个目录的职责，以及「用户常改」与「底层不改」的分界。路径以仓库根目录为基准。

阅读顺序建议：先看「顶层」，再看 `src/` 的分层，最后按「最短路径」直接跳到你要做的事。

## 顶层

```text
.
├── astro.config.ts          # Astro 配置：site、集成（react / 可选 mdx、sitemap）、UnoCSS、
│                            # Markdown 管线与「按需数学样式」虚拟模块；全部读取 siteConfig
├── uno.config.ts            # 设计 token → UnoCSS 主题与快捷类（颜色/圆角/字体/时长/间距）
├── tsconfig.json            # astro/tsconfigs/strict + React JSX
├── package.json             # 依赖与 5 个脚本（dev / build / preview / check / astro）
├── scripts/
│   └── vite-windows-sandbox-shim.cjs  # 沙箱兼容 shim（Vite 的 net use 探测 EPERM）
├── public/                  # 原样复制到产物根目录的静态资源
├── migration/               # Hexo → Yoru 迁移脚本（只读源站；说明见 migration/README.md）
├── docs/                    # 文档
├── src/                     # 主题源码（见下文）
├── dist/                    # 构建产物（git 忽略，由 npm run build 生成）
└── .astro/                  # Astro 生成的类型与缓存（git 忽略）
```

## src/ 分层

```text
src/
├── config/                          # 配置层（用户常改）
│   ├── site.config.ts               # ★ 唯一配置契约：站点/主题/导航/首屏/布局/文章/
│   │                                #   渲染器/数学/评论/注入/页脚/页面图标/SEO/多语言
│   ├── theme.config.ts              # 基础颜色（明暗背景、薄片底色与描边），由 BaseLayout 注入 CSS 变量
│   └── page-icons.ts                # 页面模板图标注册表：图标名 → lucide 组件（底层）
├── content.config.ts                # 文章集合的 zod schema（frontmatter 唯一真相，常读）
├── content/                         # 内容层（用户常改）
│   ├── posts/                       # 文章：*.md（renderer=mdx 时也收 *.mdx）；_ 开头忽略
│   │   ├── en/                      # 非默认语言的翻译稿（同名文件 = 配对 slug）
│   │   └── blogupon/                # 嵌套内容示例：迁移自 Hexo，路由 /posts/blogupon/<slug>/
│   └── pages/                       # 页面文件夹：<folder>/config.ts + content.md
│       ├── about/                   # 关于（about 模板）
│       ├── archives/                # 归档（archive 模板）
│       ├── blogupon-about/          # 迁移的关于页（about 模板，声明页面级 nav）
│       ├── categories/              # 分类总览（categories 模板）
│       ├── links/                   # 友链（links 模板，含页面级 hero 示例）
│       ├── posts/                   # 全部文章（list 模板）
│       └── tags/                    # 标签总览（tags 模板）
├── layouts/
│   └── BaseLayout.astro             # 文档外壳：<head>、SEO/JSON-LD、主题引导、导航、页脚、注入挂载点
├── components/
│   ├── common/                      # 通用版式与原子件（底层）
│   │   ├── BackToTop.astro          #   返回顶部按钮（长列表补偿）
│   │   ├── Button.astro             #   薄片按钮
│   │   ├── MetaLabel.astro          #   mono 元信息标签
│   │   ├── Rule.astro               #   发丝分隔线
│   │   ├── SectionHeader.astro      #   区块标题（[index] → 标题 → 发丝线 → 可选链接）
│   │   ├── Tag.astro                #   标签胶囊
│   │   └── chrome.css               #   导航/抽屉/主题切换共享样式（Astro 作用域外的类）
│   ├── nav/                         # 导航（底层，配置来自 siteConfig.nav）
│   │   ├── Navbar.astro             #   顶部导航壳，分配内联项与溢出项
│   │   ├── NavLink.astro            #   普通顶级链接（外链标记 + aria-current）
│   │   ├── NavDropdown.tsx          #   下拉面板（custom / more 两种变体，React 岛）
│   │   ├── NavMenuRows.tsx          #   下拉面板的行（含分组折叠）
│   │   ├── NavDrawer.tsx            #   移动端抽屉（焦点圈定、Esc、滚动锁定，React 岛）
│   │   └── icons.tsx                #   导航图标（内联 SVG）
│   ├── search/                      # 站内搜索（底层）
│   │   ├── SearchDialog.tsx         #   命令面板（Ctrl/Cmd+K、/、combobox/listbox）
│   │   ├── SearchResult.tsx         #   单条结果（高亮分段，无 innerHTML）
│   │   ├── search-index-client.ts   #   索引懒加载与缓存
│   │   ├── search-events.ts         #   抽屉 → 对话框的打开事件
│   │   └── search.css               #   搜索薄片样式
│   ├── player/                      # 全局音乐播放器（底层）
│   │   ├── MusicPlayer.astro        #   APlayer / MetingJS 挂载与按需加载
│   │   └── player.css               #   播放器皮肤（token 配色）
│   ├── theme/ThemeToggle.tsx        # 明暗切换岛（读 data-theme，写 localStorage）
│   ├── hero/                        # 首屏（底层）
│   │   ├── Hero.astro               #   首屏结构：媒体 + 三层可读性 + 文案 + 滚动提示
│   │   └── HeroMedia.astro          #   媒体窗口（图片/GIF/视频，可见播放与降级）
│   ├── home/                        # 首页与分页页（底层）
│   │   ├── HomeSection.astro        #   文章列 + 可选作者侧栏 + 分页
│   │   ├── PostFeed.astro           #   文章卡片列表（空状态）
│   │   ├── HomeSidebar.astro        #   作者 / topics / elsewhere 三个薄片模块
│   │   └── Pagination.astro         #   44px 方形分页
│   ├── post/                        # 文章页（底层）
│   │   ├── PostCard.astro           #   列表卡片（封面框、元信息、标签、整卡链接）
│   │   ├── PostHeader.astro         #   文章头：日期/分类/阅读时长/标题/标签/封面/语言切换
│   │   ├── PostBody.astro           #   正文容器（prose）
│   │   ├── PostCover.astro          #   文章页头图
│   │   ├── PostPrevNext.astro       #   上一篇 / 下一篇
│   │   ├── PostToc.astro            #   目录：桌面 sticky 右栏 + 移动端折叠 + 滚动高亮
│   │   ├── TocList.astro            #   目录列表
│   │   ├── LanguageSwitch.astro     #   文章语言切换器（≥2 个语言版本时出现）
│   │   └── post.css                 #   文章页版式
│   ├── page/                        # 页面模板（底层）
│   │   ├── PageTemplate.astro       #   模板分发
│   │   ├── PageHeader.astro         #   页头分发（标准页头 / compact banner）
│   │   ├── PageHead.astro           #   标准页头：kicker → 标题 → lead → 发丝线 → 计数
│   │   ├── PageBanner.astro         #   42vh compact banner（复用 HeroMedia）
│   │   ├── AboutTemplate.astro      #   about：身份薄片 + Markdown 正文
│   │   ├── LinksTemplate.astro      #   links：友链墙
│   │   ├── ListTemplate.astro       #   list：全部文章
│   │   ├── CategoriesTemplate.astro #   categories：分类网格 + 分组锚点索引
│   │   ├── TagsTemplate.astro       #   tags：标签云 + 分组预览 + 分组锚点索引
│   │   ├── ArchiveTemplate.astro    #   archive：年份索引 + 月份分组
│   │   ├── ArchiveYear.astro        #   单年区块
│   │   ├── archive-tree.ts          #   归档视图模型（年 → 月 → 条目）
│   │   ├── PostList.astro           #   复用的列表区块（分类/标签详情页共用）
│   │   ├── TagCloud.astro           #   三档标签云
│   │   ├── TagGroups.astro          #   标签分组预览
│   │   ├── SectionIndex.astro       #   长列表分组锚点条（页内跳转）
│   │   └── group-index.ts           #   分组键（中文取首字 / 英文取首字母）
│   ├── comments/                    # 评论（底层）
│   │   ├── Comments.astro           #   评论区容器（provider 为 none 时零输出）
│   │   ├── GiscusComments.astro     #   giscus 客户端
│   │   └── WalineComments.astro     #   Waline 客户端
│   ├── injections/                  # 插件注入的四个挂载组件（底层）
│   │   ├── HeadInjections.astro
│   │   ├── BodyStartInjections.astro
│   │   ├── BodyEndInjections.astro
│   │   └── FooterInjections.astro
│   ├── seo/JsonLd.astro             # JSON-LD 输出
│   ├── footer/Footer.astro          # 页脚：品牌、两列链接、版权与返回顶部
│   └── math/katex-layout.css        # 仅在启用 KaTeX 时加载的补充排版
├── pages/                           # 路由（底层）
│   ├── index.astro                  # 首页：Hero + 第一页文章 + 侧栏 + 分页
│   ├── page/[page].astro            # /page/2 … /page/N（由 posts.perPage 生成）
│   ├── posts/[slug].astro           # /posts/<slug>/（默认语言文章页）
│   ├── [lang]/posts/[slug].astro    # /<lang>/posts/<slug>/（非默认语言文章页）
│   ├── tags/[tag].astro             # /tags/<slug>/（单标签列表）
│   ├── categories/[category].astro  # /categories/<slug>/（单分类列表）
│   ├── [...page].astro              # 页面文件夹 → /<slug>/
│   ├── 404.astro                    # 404
│   ├── rss.xml.ts                   # 构建期 RSS（seo.feed 控制）
│   ├── robots.txt.ts                # 构建期 robots.txt（seo.sitemap 控制 Sitemap 行）
│   └── search-index.json.ts         # 构建期搜索索引
├── lib/                             # 数据与逻辑（底层，不写文案）
│   ├── blog.ts                      # 文章查询/排序/摘要、标签/分类/归档、语言与翻译、上下篇
│   ├── date.ts                      # ISO 解析与 site.lang 本地化（UTC 稳定）
│   ├── pages.ts                     # 页面文件夹 → 路由、页面配置解析与合并
│   ├── nav.ts                       # 导航项分区、活动态、下拉数据
│   ├── taxonomy.ts                  # 分类/标签 slug 与路径（唯一派生处）
│   ├── search.ts                    # 查询归一化、分词、权重、索引解析、高亮分段
│   ├── reading-time.ts              # 阅读统计（中日韩字符 + 拉丁词）
│   ├── renderer.ts                  # 文章渲染（Markdown/MDX 共用）
│   ├── toc.ts                       # 标题 → 目录条目
│   ├── comments.ts                  # 评论 provider 解析与参数
│   ├── injections.ts                # 注入片段渲染（inline/module/npm）
│   ├── theme.ts                     # 明暗模式读写与 localStorage
│   ├── theme-init.ts                # 首屏无闪烁主题脚本与 theme-color 同步
│   └── markdown/
│       ├── pipeline.ts              # 渲染器 + 数学插件的单一描述
│       ├── math.ts                  # math.enabled / engine → remark/rehype 插件
│       └── virtual.d.ts             # 数学样式虚拟模块的类型声明
├── i18n/                            # 类型化 UI 字典（文案来源）
│   ├── index.ts                     # Lang、语言解析、t(key, params?) 与字典表
│   ├── zh-CN.ts                     # 规范形状（as const）→ Dictionary 类型
│   ├── en.ts                        # 英文文案，必须与 zh-CN 同构（缺 key 编译失败）
│   └── types.ts                     # DeepDictionary / DictionaryKey 等类型工具
├── scripts/
│   ├── acrylic.ts                   # 材质与磁力引擎（指针、按压、will-change 生命周期）
│   ├── prose-media.ts               # 正文 video/audio 的主题化播放条
│   └── reveal.ts                    # 滚动显现与首屏入场编排
└── styles/
    ├── tokens.css                   # ★ 设计 token 单一来源（明暗两套 + 无障碍降级）
    ├── prose-media.css              # 正文媒体播放条样式（token 配色）
    └── global.css                   # 基础层：排版、跳过链接、焦点环、prose、视图过渡
```

## public/

```text
public/
├── favicon.ico / favicon.svg        # 站点图标（site.favicon 默认指向 /favicon.svg）
├── images/
│   ├── avatar.svg                   # 演示头像（site.author.avatar 默认值）
│   ├── hero/
│   │   ├── demo-photo.jpg           # 演示首屏照片（hero.media 默认值）
│   │   └── demo-anime.svg           # 备用首屏图（默认未引用）
│   └── posts/                       # 示例文章封面（demonstration SVG）
└── media/demo-video.mp4             # 演示视频（默认未引用；启用 video 首屏时配 poster）
```

## docs/

```text
docs/
├── customization.md                 # 二次开发指引（常用 15 项 + 进阶）
├── directory-structure.md           # 本文件
├── feature-spec.md                  # 功能规格（验收口径）
└── design-language.md               # 设计语言（材质、颜色、动效、无障碍、验收要点）
```

## 用户常改 vs 底层不改

| 位置 | 定位 | 说明 |
| :-- | :-- | :-- |
| `src/config/site.config.ts` | ✅ 常改 | 站点信息、首屏、页脚、主题、导航、布局、文章机制、数学、评论、注入、图标、SEO、多语言 |
| `src/config/page-icons.ts` | ⚠️ 偶尔改 | 需要新图标时在这里注册（一行），再改 `pages.templateIcons` |
| `src/content/posts/**` | ✅ 常改 | 文章与翻译稿 |
| `src/content/pages/<folder>/**` | ✅ 常改 | 页面文件夹：`config.ts` 覆盖标题/模板/首屏/友链，`content.md` 写正文 |
| `src/content.config.ts` | ⚠️ 偶尔改 | 只有新增 frontmatter 字段时才动（schema 是 strict 的） |
| `src/styles/tokens.css` | ⚠️ 偶尔改 | 改材质、圆角、动效、间距等设计 token；改前读 `docs/design-language.md` |
| `src/i18n/zh-CN.ts`、`en.ts` | ⚠️ 偶尔改 | 界面文案字典；新增/修改文案时两边都要改（en 缺 key 会编译失败） |
| `src/layouts/`、`src/components/`、`src/pages/`、`src/lib/`、`src/scripts/` | ⛔ 不改 | 主题实现层；定制优先走配置与内容，不要在这里写站点专属文案或色值 |
| `docs/feature-spec.md`、`docs/design-language.md` | ⛔ 不改 | 规格与设计契约，改它们等于改验收标准 |
| `public/` | ✅ 常改 | 图标、头像、首屏素材、文章封面都可以直接替换（路径与配置保持一致） |
| `dist/`、`.astro/`、`.tmp/` | ⛔ 不提交 | 构建产物与临时目录，已在 `.gitignore` 中 |

## 最短路径

### 1. 新增一篇页面

```text
src/content/pages/my-page/
├── config.ts     # 可选
└── content.md    # 可选
```

1. 在 `src/content/pages/` 下新建目录（目录名即路由段，小写、用 `-` 分隔）。
2. `content.md` 直接写 Markdown；想换版式就在 `config.ts` 里写 `template`（`about` / `links` / `list` / `categories` / `tags` / `archive`），想覆盖标题或加 compact banner 就写 `title` / `description` / `hero`。
3. 需要嵌套路由时写 `slug: 'docs/intro'`。
4. 需要出现在导航里时，在 `siteConfig.nav.items` 手动加一条（页面文件夹不会自动改导航）。
5. 打开 `http://localhost:4321/my-page/` 验证；`npm run build` 后产物在 `dist/my-page/index.html`。

细节见 [`customization.md` 常用 · 11](customization.md#11-页面内容与页面级覆盖)。

### 2. 新增一篇文章

```text
src/content/posts/hello-world.md
```

1. 复制任意示例文章，至少保留 `title` / `description` / `pubDate` 三个必填字段。
2. 需要封面就往 `public/images/posts/` 放图并写 `cover`；需要标签/分类就写 `tags` / `category`（详情路由自动生成）。
3. `draft: true` 只在 `npm run dev` 可见，`npm run build` 不输出。
4. 验证：`http://localhost:4321/posts/hello-world/`，或构建后 `dist/posts/hello-world/index.html`。

字段表见 [`customization.md` 常用 · 9](customization.md#9-文章内容与-frontmatter)；需要英文版就把同名文件放到 `src/content/posts/en/`（见最短路径 6）。

### 3. 换列表封面与文章首图

1. 图片放进 `public/images/posts/`（或任意 `public/` 子目录）。
2. 在文章 frontmatter 写 `cover: '/images/posts/my-cover.jpg'`——同一张图同时用于文章页头图与列表封面。
3. 需要单篇不同的裁切方式时写 `coverFit: 'contain'`；全局默认在 `siteConfig.posts.cover`（`fit` / `position` / `effect`）。
4. 验证：首页卡片封面与文章页头图同时更新；`prefers-reduced-motion` 下封面效果自动静止。

### 4. 换 Hero 图或视频

1. 图片/GIF：放进 `public/images/hero/`，改 `siteConfig.hero.media.src`（`type` 保持 `'image'`）。
2. 视频：把文件放进 `public/media/`，同时准备一张封面图放进 `public/images/hero/`，然后：

   ```ts
   hero: {
     media: {
       type: 'video',
       src: '/media/my-hero.mp4',
       poster: '/images/hero/my-hero-poster.jpg',
     },
   }
   ```

3. 视频会静音循环、仅在可见时播放；`prefers-reduced-motion` 下只显示 `poster` 并出现播放按钮。视频不宜过大（演示文件约 1.1 MB），建议 ≤ 5 MB 并使用 `faststart`。
4. 验证：首页首屏出现新素材；把系统「减少动态效果」打开后刷新，应停在 poster。

### 5. 换头像与站点图标

1. 头像：图片放进 `public/images/`，改 `siteConfig.site.author.avatar`（一行替换，支持绝对 URL）；首页侧栏与关于页同时生效。
2. 站点图标：文件放进 `public/`，改 `siteConfig.site.favicon`（默认 `/favicon.svg`）。
3. 验证：`npm run build` 后 `Test-Path dist\images\avatar.svg`（或你的文件名）、`Test-Path dist\favicon.svg`。

### 6. 新增语言

**文章翻译（内容级）**：

1. 在 `siteConfig.i18n.languages` 里加一项：`{ code: 'ja', label: '日本語' }`（第一项是默认语言，必须与 `site.lang` 一致）。
2. 把译文放到 `src/content/posts/ja/<与默认语言同名的文件>.md`。
3. 该文章页会出现语言切换器与 `hreflang`，路由为 `/ja/posts/<slug>/`；首页、分类、标签、归档仍只列默认语言。
4. 验证：`npm run build` 后 `Test-Path dist\ja\posts\<slug>\index.html`。

**界面文案（chrome）语言**：字典在 `src/i18n/`。`zh-CN.ts` 是规范形状（`as const`），`en.ts` 用 `Dictionary` 类型标注，因此新增语言要同时新增 `src/i18n/<code>.ts`、扩展 `src/i18n/index.ts` 的 `Lang` 联合与 `dictionaries` 表——少一个 key 或拼错 key 都会编译失败。

细节见 [`customization.md` 进阶 · G](customization.md#g-文章级多语言可选)。
