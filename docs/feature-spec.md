# 功能规格与边界（Feature Spec）

本文档把"功能是否存在"从口头清单升级为**可验收的定义**：边界、默认值、降级行为、失败行为、责任模块。冲突时以本文档 + `docs/design-language.md` 为准。

## 状态图例

- ✅ **已交付**：代码已提交，`npm run build` / `npm run check` 通过；视觉与交互仍由 QA 最终验收。
- 🟡 **部分实现 / 待验收**：功能骨架已落地但存在未接线、未验收或已知缺口。
- ⏳ **已排期未开工**：任务已在 DAG 中，有明确交付定义。
- ❌ **不做**：有明确理由的排除项。

博客内容功能的保守状态（以内容实际可用性为准，不看外壳）：

| 功能域 | 状态 |
|---|---|
| 站点外壳（布局/主题/导航/配置） | ✅ |
| 内容组织（分类/标签/归档/详情路由） | ✅（t7/t18） |
| 文章渲染终点（TOC/前后篇/代码/图片） | ✅（t5/t17） |
| 阅读进度与相关文章 | ✅（`posts.readingProgress` / `posts.relatedPosts`） |
| 正文图片大图预览 | ✅（`posts.imageZoom`，Esc / 点击背景关闭，焦点圈定 + 背景 inert） |
| 文章级覆盖 | ✅（frontmatter `toc` / `related` / `readingProgress` / `imageZoom`，缺省回退站点配置） |
| 可发现性（canonical/OG） | ✅ |
| 可发现性（sitemap/RSS/robots/JSON-LD） | ✅（t14；sitemap 文章带 lastmod，文章 Article/Breadcrumb、模板 WebPage/Breadcrumb） |
| 搜索 | ✅（t13） |
| 多语言 | ✅（t16 文章级可选；界面文案走 `src/i18n`） |
| 全局音乐播放器 | ✅（APlayer / MetingJS，按需加载；关闭时产物零资源） |
| 文章内嵌媒体与脚本 | ✅（video/audio 主题化控件、iframe、内联 script） |
| 性能与降级 | ✅（KaTeX 按页加载、图片固有尺寸、播放器资源裁剪、reduced-motion/transparency） |

---

## 1. 代码块（技术博客基本盘）

- 语法高亮：构建期 Shiki（以 Astro 7 当前处理器实际能力为准），明暗双主题；高亮色不硬编码在组件里，主题映射集中在一处。
- 代码块结构：文件名标签（`title="src/lib/blog.ts"`）+ 语言标签 + 行号（默认开，`noLineNumbers` 关）。
- 复制按钮：复制原始代码（不含行号与标签），成功态 1.6s，`aria-live="polite"`，≥44px，键盘可达；失败给出可读错误。
- 行级操作：`{1,4-6}` 行高亮；`diff` 模式下 `+`/`-` 行着色。meta 解析独立成 `src/lib/markdown/code-meta.ts`，渲染器切换不影响。
- 语义：`<pre><code>` 保持；行号 `aria-hidden`；按钮 `aria-label`。
- 样式：L1 扁平（不玻璃化），`--color-code-bg` + 1px hairline + 圆角 12px + 横向滚动；明暗两套对比度达标。

## 2. 正文图片

- 管线统一补：`loading="lazy"`、`decoding="async"`、`max-width:100%`、`height:auto`。
- 尺寸约定：markdown 图片 title 以 `=宽x高` 开头时解析为 `width`/`height` 并移除 title（`![架构图](/images/a.png "=1200x675")`）；也允许内联 `<img width height>`。未写尺寸的本地图片（`/images/…`、`/media/…`）在构建期探测 PNG/GIF/JPEG/WebP/SVG 头，自动补 `width`/`height`，避免懒加载引发布局跳动。
- alt 策略：空 alt（`![]()`）视为装饰图 → `alt=""` + `aria-hidden="true"`；内联 `<img>` 缺 alt 时构建期警告并按装饰图处理。**不**用文件名冒充 alt。
- 灯箱：正文图片点击打开 `<dialog>` 放大（Esc/遮罩关闭、焦点圈定与还焦、caption 用 alt）；reduced-motion 无动画；封面不参与。
- 占位：不做 LQIP/自动优化管线；无尺寸时用 `--color-code-bg` 作为骨架底色，避免布局跳动（由尺寸约定保证）。

## 3. Markdown 细节

- 标题锚点：h2/h3 提供可聚焦锚点链接（hover/focus 可见，`aria-label` 含标题），依赖渲染器给出的 heading id；无 id 时跳过锚点而不是伪造。
- 外链：正文外链自动 `target="_blank" rel="noopener noreferrer"`，视觉标记；站内链接不变。
- 脚注：GFM footnotes（参考区 + 返回链接）样式完整。
- 引用块/表格/任务列表/`<kbd>`/行内代码/分隔线：样式补全；表格包横向滚动容器，`thead` 语义与表头样式属于**内容管线**（不是仅有 a11y 条目）。
- 渲染器切换兼容性：`.md` 在 `astro` 与 `mdx` 两种模式下都必须渲染；MDX 专属语法（组件/JSX）仅在 `.mdx`；frontmatter schema 不随渲染器变化，切换不要求改文章。

## 4. 结构化数据（JSON-LD）

- 全站：`WebSite`（name/url/description/inLanguage），每页一份。
- 文章页：`Article`（headline/description/datePublished/dateModified/author/url/mainEntityOfPage/image/inLanguage）+ `BreadcrumbList`（首页 → 文章列表 → 标题）。
- 模板页：`WebPage` + `BreadcrumbList`（首页 → 页面标题）。
- 唯一性：每页输出**一个** JSON-LD 数组（WebSite 只出现一次）；`JSON.parse` 必须成功；序列化时转义 `<` 防止闭合注入。

## 5. 搜索

- 权重：title 5 / tags 3 / headings 2 / description 1；排序先分数、同分按发布日期降序；最多 12 条。
- 查询：小写 + NFKC 归一化；空白分词；多词 AND；中文子串匹配；120ms 防抖。
- 索引：`/search-index.json`，字段 `url/title/description/tags/category/date/headings/lang`；headings 若渲染器不提供则退化为空数组（字段仍存在）；只含已发布。
- 缓存：内存模块级缓存，生命周期 = 当前页面会话；索引随构建产物更新，不做 sessionStorage 持久化。
- ARIA 模式：**combobox + `aria-activedescendant`**，焦点始终留在输入框，不把 DOM 焦点移入 listbox；dialog 焦点圈定只包裹对话框本身。↑↓ 更新 `aria-activedescendant`，Enter 打开当前项，Esc 关闭并还焦。
- 空态：无结果显示"仅检索标题、标签、分类、小标题与描述，正文不参与检索"的说明文案。

## 6. 评论与插件注入

- 评论 provider 粒度：
  - giscus：`repo/repoId/category/categoryId/mapping/theme/lang/reactionsEnabled/inputPosition`。
  - waline：`serverURL/lang/dark/reaction`。
  - `none` = 零容器、零脚本、零请求。
- `injections[]`：
  - `npm` 类型解析规则：`node_modules/<package>/<file>`（file 缺省按 package.json 的 `module`→`browser`→`main`）；文件必须存在，否则**构建期报错**并给出包名与路径，不静默跳过。
  - 不做打包：推荐 UMD/IIFE 或纯 CSS；ESM `import` 语句原样内联会失败，文档注明。
  - 属性：`async/defer/type/crossorigin` 等原样输出。
- CSP：inline 注入不提供 nonce 机制；文档声明"不保证严格 CSP 兼容"。
- 与评论的关系：两套独立机制，**不做自动去重**；文档明确"评论已启用时不要再通过 injections 注入同一脚本"，否则会重复加载。

## 7. SEO 与站点产物

- `theme-color`：初始输出两条带 `media` 的 meta（浅色/深色），手动切换主题时由 ThemeToggle 同步更新内容，保证地址栏配色跟随。
- RSS：输出**摘要**（description），不输出全文；排序 = 发布日期降序；条目数 ≤ `feedMaxItems`（默认 20）；`seo.feed=false` 时端点不生成且 head 的 `rel=alternate` 不输出（无死链）。
- sitemap 覆盖：所有静态页面路由，包括首页分页 `/page/N`、文章、分类/标签总览与详情、归档、页面模板页；排除 `/404`、`/search-index.json`、`/rss.xml`、`/robots.txt`。
- favicon：仅支持 `site.favicon` 单一 favicon；apple-touch-icon / manifest 通过注入系统或自建 head 注入扩展，文档说明。

## 8. 页面系统与导航

- "页面存在 ≠ 导航可见"：页面文件夹只产生路由；要进导航必须在页面配置声明 `nav`（t18）。
- 模板 vs 路由：模板负责版式与展示；`/tags/[tag]/`、`/categories/[category]/` 等路由负责取数与分页参数，复用模板组件与 PostCard——不得出现两套列表逻辑。
- 页面级 hero（compact banner）复用 Hero 组件的同一套媒体/可读性四层，仅高度（42vh）与是否显示滚动提示不同；不复制蒙层实现。

## 9. 长列表与分页

- 仅首页有 `/page/N` 分页；分类/标签/归档/列表页不做分页（文档必须明示，避免预期错位）。
- 长列表补偿：归档页年份锚点索引；分类/标签总览分组锚点；详情页文章数 > 12 时显示"回到顶部"浮动按钮；锚点滚动尊重 `scroll-padding-top: var(--nav-height)`。

## 10. 交互与降级

- 触摸设备：无 hover 光晕、无轻抬；按压保留弹簧（scale/sink），**不做倾斜**；释放回弹一致。
- `prefers-reduced-motion`：关闭光晕、弹簧、入场/滚动显现、封面动效与进度条动画，全部直接到终态。
- `prefers-reduced-transparency`：薄片填充 α≥0.94、移除 backdrop blur。
- Hero 视频：`prefers-reduced-motion` 时**只显示 poster、不自动播放**，提供可聚焦的播放按钮；IntersectionObserver 不可见时暂停。
- 封面 effect 默认值：`zoom`（悬停 1.03）；`parallax` 需显式开启（移动端自动退回 `none`）；`none` 完全静止。

## 11. TOC

- 全局开关 `posts.toc.enabled`，不做逐篇开关与 UA 持久化。
- 桌面 sticky 右栏；移动端 `<details>` 折叠优先，折叠时忽略 sticky；滚动高亮只作用于当前视口内的 TOC 实例。

## 12. 多语言

- 可选、内容驱动：默认语言无前缀；非默认语言 `/<code>/posts/<slug>/`；无翻译则无切换器/hreflang/额外路由。
- 首页、分类、标签、归档只列默认语言；搜索索引包含全语言（链接指向各自语言）。
- 站点 UI（chrome）语言由 `site.lang` 决定，与文章语言切换解耦；`site.lang` 同时决定日期本地化（已由 date.ts 使用）。
- 嵌套内容：首段目录未命中 `i18n.languages` 时视为 slug 路径（`notes/foo.md` → `/posts/notes/foo/`），用于按来源/主题组织文章；命中语言 code 的目录才作为译文。

---

## 13. 二次定死（review v2 决议）

**代码块**

- 复制内容 = **纯代码文本**：不含行号、语言标签、文件名、行高亮标记。
- 行号默认：视口 ≥ 768px 开启，< 768px 默认关闭；` ```ts showLineNumbers` / `noLineNumbers` 可强制覆盖。
- `{1,4-6}` 与 `diff` 同时出现：diff 行着色为底色层，行高亮叠加在其上（两者都保留）；不互相覆盖。
- Shiki 双主题能力不可用时：降级为单主题 + CSS 变量反色方案，并在构建日志注明，不允许功能悬空。

**正文图片**

- 尺寸语法占用 Markdown title 位：本主题**不支持图片 title tooltip**；`=宽x高` 会被解析并从 title 中移除，文档明示。
- 只有**缺失** alt（内联 `<img>`）才触发构建警告；`alt=""` 视为显式装饰图，不警告。
- 装饰图（空 alt）**不包灯箱**、不进入焦点序列。
- 未写尺寸的图片：不强制占位，接受 CLS；骨架色只在灯箱/加载前使用。文档建议标注尺寸。

**Markdown**

- 外链判定：协议为 `http/https` 且 host 与 `siteConfig.site.url` 不同；`mailto:`、`tel:`、`#anchor`、站内相对路径一律不加 `target/rel`。
- 任务列表 checkbox 渲染为 `disabled` + `aria-disabled`（静态站点无持久化），不提供勾选交互。

**阅读进度 / 相关 / 分享**

- 进度条：`position: fixed; top: 0`（2px 高，z-index 低于浮动导航）；浮动导航 `top: 10px`，两者不重叠。
- 相关文章：共享 tag → 同分类 → 最新，依次回退；候选不足 3 条显示已有，0 条隐藏整个模块。
- 分享：优先 `navigator.share`；不可用时回退复制链接并给成功提示。

**页面导航**

- 去重：`siteConfig.nav.items` 显式配置优先，同 href 的页面项跳过。
- `hidden: true` 只影响自动合并，仍可被手动写入 `nav.items`。
- more 面板内分组键盘模型：Enter/Space 展开分组，焦点留在触发项；↓ 进入组内第一项；Esc 第一次收分组、第二次关面板；Home/End 作用于当前层。
- 抽屉呈现：所有条目平铺，带子项者原位展开；不出现独立「更多」层，也不隐藏溢出项。

**渲染器开关**

- 控制两件事：默认渲染管线 + MDX 集成是否启用。切到 `astro` 时 `.mdx` 文件**跳过**（loader 不包含），构建日志列出被跳过的文件，不报错、不静默删除。

**公式**

- `math.enabled=false`：`$...$` 与 `$$...$$` **原样作为文本显示**，不转义、不隐藏、无任何公式样式。

**TOC**

- 保留全局 `posts.toc.enabled` 与单篇 frontmatter `toc?: boolean`（false 时该篇隐藏 TOC）；不做 UA 持久化。

**搜索**

- 同分按发布日期**降序**。
- 评分公式：对每个查询词，若某字段命中则计入该字段权重（同一字段多次命中只计一次）；总分 = 所有词、所有命中字段的加权和，title 5 / tags 3 / headings 2 / description 1。
- `headings` 缺失时该项退化为 0（公式缺项），验收按缺项口径比对。

**注入**

- npm 内联只支持**无模块语法的 UMD/IIFE/纯 CSS 单文件**；检测到 `import`/`export`/`require(` 时构建报错并指出文件。
- 不注入 nonce；严格 CSP 站点需自行放行或改用 external 注入，文档注明。

**播放器 / 内嵌媒体**

- 全局播放器由 `player.enabled` 控制；关闭时 DOM 中不出现 `[data-yoru-player]`，播放器库不加载。
- `player.audio[].url` 支持 `/public` 相对路径与外部 HTTP(S)；`provider: 'meting'` 时使用 `meting` 段，`audio` 被忽略。
- APlayer 皮肤全部走 token（薄片背景、发丝描边、主色进度条、列表高亮）；`listFolded` 默认折叠，`position` 支持左右下角。
- 正文 `video`/`audio` 由 `src/scripts/prose-media.ts` 接管 `controls`，输出主题化播放条（播放、进度、时间、音量、视频全屏）；原生控件不再出现。
- 正文原始 HTML（`video`/`audio`/`iframe`）与内联 `<script>` 原样输出并执行；仅对可信内容开放，`iframe` 内部样式不受主题控制。
- 加载进度条只在首屏出现，`DOMContentLoaded` 或 1.5s 后移除；`prefers-reduced-motion` 下隐藏。

**SEO / 产物**

- RSS 摘要 = `description` 去 Markdown/HTML 后最多 280 字符，超出截断；条目按发布日期降序，数量 ≤ `feedMaxItems`；`pubDate` 使用 **RFC 822**（RSS 2.0 规范，`@astrojs/rss` 输出 `toUTCString()`），不改为 ISO。
- sitemap：不生成 `/page/1`（首页分页从 2 起）；文章 lastmod 取 `updatedDate ?? pubDate`，静态页不输出 lastmod；排除 `/404`、`/search-index.json`、`/rss.xml`、`/robots.txt`。
- 可发现性状态行拆分：`canonical/OG ✅`；`sitemap/robots/RSS ✅`；`JSON-LD ✅`（WebSite + Article/WebPage + BreadcrumbList，每页一个脚本、一个数组）。

**文档一致性**

- 状态与任务号以本文档为准；功能清单引用本表，不单独维护状态。
- 任务编号现状：t1 配置契约、t2 基础设施、t3 数据层、t4 导航、t5 文章管线、t6 首页、t7 页面模板、t8 评论/注入、t9 QA、t10 文档、t11 配置收尾、t12 CSS 前缀修复、t13 搜索、t14 SEO、t15 i18n/a11y、t16 文章级多语言、t17 正文能力、t18 页面导航/长列表、t19 口径修正（材质/动效/主题色）。不存在空缺号。
