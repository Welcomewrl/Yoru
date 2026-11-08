/**
 * Yoru 主题统一配置（唯一配置契约）
 *
 * 主题所有可调参数都收敛在本文件：站点信息、主题配色、导航、首屏、布局、
 * 文章列表、Markdown/MDX 渲染器、数学公式、评论、插件注入、页脚、页面模板图标。
 * 本文件只包含类型声明与默认导出对象，没有任何运行时逻辑，构建期由组件与
 * astro.config 直接读取。
 *
 * - 修改方式：直接改下方 siteConfig 的字段值，不需要动组件代码。
 * - 页面级覆盖：src/content/pages/<页面目录>/config.ts 可覆盖该页的标题、描述、
 *   首屏文案与背景（解析逻辑见 src/lib/pages.ts），其余字段仍以本文件为准。
 * - 注释里的「默认值」指本文件中的初始取值，改掉即生效；每个字段都写明了类型、
 *   可选值、默认值与影响范围，不需要再反查组件实现。
 * - 每个字段都有真实消费者；新增字段前请先确认有组件或构建流程读取它。
 *
 * ## 快速上手（90% 的定制只改这里）
 * - site.title：浏览器标题后缀、导航左上角 Logo 文案、og:site_name；默认 "Yoru"
 * - site.subtitle：首页标题区的副标题句式；默认 "夜色为纸，代码为光。"
 * - site.description：全站默认 meta description 与分享摘要；文章页会被文章自身 description 覆盖
 * - site.favicon：浏览器标签图标；把文件放到 public/ 后改这里，默认 "/favicon.svg"
 * - 换首屏图/视频 → 改 hero.media.src：文件放 public/ 或写绝对 URL；video 还要配 hero.media.poster
 * - site.author.name / bio：首页侧栏与页脚署名
 * - 换头像 → 改 site.author.avatar：图片放 public/images/ 后改这一行即可，或直接写绝对 URL
 * - site.author.socials：首页侧栏社交链接（label + href），空数组则不渲染
 * - footer.text / links / showCopyright / since：页脚文案、链接、版权行与起始年份
 * - comments.provider：全站评论；"none" 时零容器零脚本，可选 "giscus" | "waline"
 * - markdown.renderer："astro" 用内置管线，"mdx" 启用 MDX 集成（需重启 dev）
 * - 内容位置：文章 src/content/posts/*.md，页面 src/content/pages/<目录>/
 *
 * 其余字段属于进阶配置（主题/导航/首页/布局/文章机制/公式/注入/页面图标），
 * 改前先读 docs/customization.md。
 */

/* ------------------------------------------------------------------ */
/* 站点基础信息：站名、描述、语言、作者与社交链接                      */
/* ------------------------------------------------------------------ */

/**
 * 页面模板标识。
 * 与页面文件夹（src/content/pages/<目录>/config.ts 的 template 字段）以及
 * 模板注册表一一对应：about=关于页、links=友链页、list=文章列表页、
 * categories=分类页、tags=标签页、archive=归档页。
 */
export type PageTemplateId = 'about' | 'links' | 'list' | 'categories' | 'tags' | 'archive';

/**
 * 社交链接：首页博主信息栏展示的最小链接结构。
 * 只保留展示所需字段，避免用导航结构（NavItem）承载不需要的下拉/外链语义。
 */
export interface SocialLink {
  /**
   * 链接文案，直接展示给读者，例如 GitHub、RSS、邮箱。
   * 类型：string；必填。
   */
  label: string;
  /**
   * 目标地址：站外完整 URL（https://…）、站内路径（/about）或 mailto: 均可。
   * 站外地址以新标签页打开并带 rel="noopener noreferrer"。
   * 类型：string；必填；示例："https://github.com/your-name"。
   */
  href: string;
}

/**
 * 博主信息：首页侧栏（以及需要作者信息的位置）读取此处数据。
 */
export interface AuthorProfile {
  /**
   * 博主昵称，用于首页侧栏与页脚版权署名。
   * 类型：string；默认 "Yoru"。
   */
  name: string;
  /**
   * 首页侧栏昵称下方的一句话简介。
   * 类型：string；默认 "记录夜色里的代码、光与文字。"；留空字符串则不渲染该行。
   */
  bio: string;
  /**
   * 换头像的唯一字段：图片放 public/images/ 后改这一行即可，或直接写绝对 URL。
   * 类型：string；默认 "/images/avatar.svg"（主题自带中性 demo 头像）。
   * 首页侧栏按圆形裁切展示。
   */
  avatar: string;
  /**
   * 首页侧栏社交链接列表，按数组顺序展示；空数组则不渲染。
   * 类型：SocialLink[]；默认 2 项（GitHub / 邮箱）；空数组 [] 时不渲染该区域。
   */
  socials: SocialLink[];
}

/**
 * 站点基础信息：决定页面 <head> 的 SEO 元信息、语言、图标与作者展示。
 */
export interface SiteMeta {
  /**
   * 站点根地址：生成 canonical/og:url，并作为 astro.config 的 site；部署前必须换成真实域名。
   * 类型：string；默认 "https://yoru.example.com"（占位，部署前必须换成真实域名）。
   * 用途：生成 canonical、og:url 与分享卡片的绝对地址，并作为 astro.config 的 site
   * （即最终部署地址）。
   * 注意：不要以 / 结尾，也不要带路径。
   */
  url: string;
  /**
   * 浏览器标题后缀、导航左上角 Logo 文案、og:site_name。
   * 类型：string；默认 "Yoru"。
   * 用途：浏览器标题后缀（`页面标题 · Yoru`）、导航左上角 Logo 文案、og:site_name。
   */
  title: string;
  /**
   * 首页标题区的副标题句式（也是默认 title 的后半段）。
   * 类型：string；默认 "夜色为纸，代码为光。"。
   */
  subtitle: string;
  /**
   * 全站默认 meta description 与分享摘要；文章页会被文章自身 description 覆盖。
   * 类型：string；默认一段介绍主题特性的中文文案；文章页会被文章自身的 description 覆盖。
   * 建议控制在 120 字以内，超出会被搜索引擎截断。
   */
  description: string;
  /**
   * 页面 <html lang>、Open Graph locale 与日期本地化格式。
   * 类型：string；默认 "zh-CN"。
   * 用途：<html lang>、Open Graph locale，以及 src/lib/date.ts 的日期本地化格式。
   */
  lang: string;
  /**
   * 浏览器标签图标；把文件放到 public/ 后改这里。
   * 类型：string；默认 "/favicon.svg"。
   * 用途：<link rel="icon">；把图标文件放在 public/ 下并改这里即可替换。
   */
  favicon: string;
  /**
   * 首页侧栏与页脚署名共用；改 name/bio/avatar/socials 即可更新作者信息。
   * 类型：AuthorProfile；必填（字段见 AuthorProfile 说明）。
   */
  author: AuthorProfile;
}

/* ------------------------------------------------------------------ */
/* 主题与配色：明暗模式、主色/强调色、亚克力标题栏                   */
/* ------------------------------------------------------------------ */

/**
 * 主题模式取值。
 * 'system' 跟随操作系统 prefers-color-scheme；'light' / 'dark' 固定明暗。
 * 该值只在首次访问（localStorage 无记录）时生效，之后以用户手动切换为准。
 */
export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * 亚克力标题栏（顶部导航条）的取色与模糊参数。
 * 颜色支持任意 CSS 颜色值，也可用 var() 引用 src/styles/tokens.css 的变量。
 */
export interface TitleBarConfig {
  /**
   * 标题栏背景色。
   * 类型：string（CSS 颜色）；默认 "var(--color-titlebar-bg)"，引用 tokens.css 中
   * 按明暗主题分别定义的变量，因此默认自动跟随明暗切换。
   * 填具体颜色（如 "#0b0d14"）会固定为同一颜色，不再随主题变化。
   * tokens.css 中的 --color-titlebar-bg 定义的是不带透明度的基色，透明度统一由下面的
   * opacity 控制；如果你在这里直接写 rgba()，请把 opacity 设为 1，避免叠加两次透明度。
   */
  background: string;
  /**
   * 标题栏文字与图标颜色。
   * 类型：string（CSS 颜色）；默认 "var(--color-titlebar-text)"，自动跟随明暗主题。
   * 若把 background 固定成深色，记得同时把这里固定成浅色以保证对比度。
   */
  textColor: string;
  /**
   * 标题栏背景不透明度。
   * 类型：number，取值 0–1；默认 0.72（越接近 1 越不透明，0 为全透明）。
   * 影响：玻璃质感的关键参数，配合 blur 使用；滚动态通常与顶部透明态不同。
   */
  opacity: number;
  /**
   * 标题栏背景模糊半径（backdrop-filter: blur）。
   * 类型：string（CSS length）；默认 "14px"；设为 "0px" 即关闭模糊（低端设备降级时也会自动关闭）。
   */
  blur: string;
}

/**
 * 主题外观配置：明暗默认值、品牌色、标题栏玻璃参数。
 * 颜色会被 BaseLayout 注入为 --color-primary / --color-accent 等 CSS 变量，
 * 覆盖 src/styles/tokens.css 中的同名默认值，因此改这里即可全局换色。
 */
export interface ThemeConfig {
  /**
   * 默认明暗模式（首次访问生效）。
   * 类型：ThemeMode；可选 "system" | "light" | "dark"；默认 "system"。
   * 影响：首屏渲染前由内联主题脚本读取 localStorage，无记录时回落到此值。
   */
  defaultMode: ThemeMode;
  /**
   * 主色：链接、按钮、焦点环、当前导航项等强调元素。
   * 类型：string（合法 CSS 颜色）；默认 "#5b74e8"（夜色蓝）。
   * 影响：注入 --color-primary，明暗两套主题共用此品牌色。
   */
  primaryColor: string;
  /**
   * 强调色 / 高光色：渐变、hover 高光、选中态、装饰性光晕。
   * 类型：string（合法 CSS 颜色）；默认 "#8f7cf2"（霓虹紫）。
   * 影响：注入 --color-accent。
   */
  accentColor: string;
  /**
   * 标题栏玻璃参数（背景色、文字色、不透明度、模糊）。
   * 类型：TitleBarConfig；默认见该类型说明；导航组件据此渲染亚克力薄片质感。
   */
  titleBar: TitleBarConfig;
}

/* ------------------------------------------------------------------ */
/* 导航：顶级项、二级下拉、溢出「更多」                               */
/* ------------------------------------------------------------------ */

/**
 * 一个导航项。顶级项可有 children 渲染为下拉菜单，子项结构相同但不再展开第三层。
 */
export interface NavItem {
  /**
   * 显示文案；有 children 时它同时是下拉触发按钮的文案。
   * 类型：string；必填；示例："文章"。
   */
  label: string;
  /**
   * 目标地址：站内路径（以 / 开头，如 "/posts"）或完整外部 URL。
   * 类型：string；必填。
   */
  href: string;
  /**
   * 是否为外部链接。
   * 类型：boolean；可选，默认不写（等同 false）。
   * 置 true 时新标签页打开（target="_blank" + rel="noopener noreferrer"）并显示外链标记；
   * 填绝对 URL 时建议同时置 true，否则会在当前标签页跳转。
   */
  external?: boolean;
  /**
   * 二级菜单子项。
   * 类型：NavItem[]；可选，默认不写（该顶级项渲染为普通链接）。
   * 非空时该顶级项渲染为「自定义下拉」（NavDropdown），只支持一层；
   * 子项可继续写 external，但子项的 children 不会展开。
   */
  children?: NavItem[];
}

/**
 * 导航配置：由 siteConfig.nav 驱动，新增/删除导航项只改这里。
 */
export interface NavConfig {
  /**
   * 顶级导航项数组，数组顺序即展示顺序。
   * 类型：NavItem[]；默认 4 项：首页、文章（含归档/分类/标签二级下拉）、友链、关于。
   */
  items: NavItem[];
  /**
   * 溢出下拉的触发文案。
   * 类型：string；默认 "更多"；仅在顶级项数量超过 moreThreshold 时出现。
   */
  moreLabel: string;
  /**
   * 顶级导航最多直接展示几项，超出部分按原顺序进入「更多」下拉。
   * 类型：number（整数）；默认 3；0 表示不启用溢出（全部顶级项平铺展示）。
   * 当取值 >= items.length 时同样全部平铺；默认配置有 4 个顶级项，因此「关于」
   * 会进入「更多」，用于在默认构建中同时演示自定义下拉与溢出下拉两种形态。
   */
  moreThreshold: number;
}

/* ------------------------------------------------------------------ */
/* 首屏 Hero：透明媒体窗口、可读性层次、行动按钮                       */
/* ------------------------------------------------------------------ */

/**
 * 首屏行动按钮（CTA）。
 */
export interface HeroCta {
  /**
   * 按钮文案。
   * 类型：string；必填；示例："开始阅读"。
   */
  label: string;
  /**
   * 按钮目标地址：站内路径或完整 URL。
   * 类型：string；必填；示例："/posts"。
   */
  href: string;
}

/** 首屏媒体类型：image = <img>（静态图与 GIF），video = <video>（静音循环）。 */
export type HeroMediaType = 'image' | 'video';

/**
 * 首屏媒体（L0 透明媒体窗口）。
 * 设计语言见 docs/design-language.md §6.7：媒体铺满整屏、不模糊、不缩放、
 * 不做彩色蒙层、不整幅压暗；可读性只靠底部渐变、暗角与文字阴影。
 */
export interface HeroMedia {
  /**
   * 媒体类型。
   * 类型：HeroMediaType；可选 "image" | "video"；必填。
   * - "image"：渲染 <img>，静态图片与 GIF 都走这条（GIF 原生循环）；
   * - "video"：渲染 <video autoplay muted loop playsinline preload="metadata" poster aria-hidden tabindex="-1">，
   *   静音循环、仅在可见时播放（IntersectionObserver）；prefers-reduced-motion 下退化为 poster。
   */
  type: HeroMediaType;
  /**
   * 换首屏图/视频的唯一字段：文件放 public/ 或写绝对 URL；type="video" 时必须配 poster。
   * 类型：string；必填；空字符串表示不使用媒体，退回 tokens.css 的 --gradient-hero 渐变。
   */
  src: string;
  /**
   * 视频封面 / 首帧。
   * 类型：string；可选，仅 type="video" 时有意义。
   * 作用：低带宽首帧、加载失败与 prefers-reduced-motion 下的降级画面。
   */
  poster?: string;
}

/**
 * 首屏可读性层次（强度均为 0–1，0 表示关闭）。
 * 叠加总量受上限约束：ambient 建议不超过 0.2，禁止把媒体整幅压成灰板。
 */
export interface HeroOverlay {
  /**
   * 全幅极轻环境压暗。
   * 类型：number，取值 0–1；默认 0.12；建议上限 0.2；0 表示不加。
   * 影响：仅用于统一素材亮度/色调（tokens.css --hero-ambient-color 的不透明度），
   * 超过 0.2 会把媒体压成灰板；与 scrim 叠加但总量仍受此上限约束。
   */
  ambient: number;
  /**
   * 底部渐变压暗模式。
   * 类型："bottom" | "none"；默认 "bottom"。
   * - "bottom"：只做底部渐变压暗（高度 ≤ 58%），上半屏完全透明；
   * - "none"：完全移除底部渐变。
   * 注意：ambient = 0 且 scrim = "none" 时才是完全透明。
   */
  scrim: 'bottom' | 'none';
  /**
   * 底部渐变最深处的不透明度。
   * 类型：number，取值 0–1；默认 0.55；仅在 scrim = "bottom" 时生效。
   */
  strength: number;
  /**
   * 四周暗角强度。
   * 类型：number，取值 0–1；默认 0.25；只压四角，避免中央发灰。
   */
  vignette: number;
}

/**
 * 首屏 Hero 配置：透明媒体窗口的文案、媒体、可读性层次与可选按钮。
 * Hero 是 L0 透明媒体窗口：媒体不模糊、不缩放、不整幅压暗；内容在页面层（首页任务）
 * 锚定左下，上半屏只保留极轻 ambient，不遮挡媒体主体。
 */
export interface HeroConfig {
  /**
   * 首屏主标题（大字号展示，同时作为首页 <title> 的主体）。
   * 类型：string；默认 "Yoru"；留空则只渲染副标题。
   */
  title: string;
  /**
   * 首屏副标题 / 一句话介绍。
   * 类型：string；默认 "把夜色写成光。"
   */
  subtitle: string;
  /**
   * 首屏媒体（图片 / 视频 / GIF）。
   * 类型：HeroMedia；默认 { type: "image", src: "/images/hero/demo-photo.jpg" }。
   * 媒体铺满整屏（object-fit: cover, object-position: center），不模糊、不缩放。
   */
  media: HeroMedia;
  /**
   * 首屏可读性层次（环境压暗 + 底部渐变 + 暗角）。
   * 类型：HeroOverlay；默认 { ambient: 0.12, scrim: "bottom", strength: 0.55, vignette: 0.25 }。
   */
  overlay: HeroOverlay;
  /**
   * 可选的首屏行动按钮。
   * 类型：HeroCta；可选，默认提供 { label: "开始阅读", href: "/posts" }；
   * 删除该字段即不渲染按钮。
   */
  cta?: HeroCta;
}

/* ------------------------------------------------------------------ */
/* 布局：内容宽度与博主侧栏位置                                       */
/* ------------------------------------------------------------------ */

/**
 * 布局配置：影响首页、列表页与文章页的内容容器和侧栏。
 */
export interface LayoutConfig {
  /**
   * 内容区最大宽度（CSS length）。
   * 类型：string；默认 "70rem"（1120px），与 docs/design-language.md §10.2 的
   * --layout-max 一致；BaseLayout 会把它注入为 --layout-max。
   * 影响：导航、正文、页脚的内容统一按此宽度居中，改这里即可整体变宽/变窄。
   */
  maxWidth: string;
  /**
   * 博主信息侧栏所在侧。
   * 类型："right" | "left"；默认 "right"。
   * 仅在 showSidebar 为 true 且视口 >= 768px 时生效；
   * 移动端侧栏固定排在文章列表下方（DOM 顺序不变，靠 CSS order 调整），不复制 DOM。
   */
  sidebarPosition: 'right' | 'left';
  /**
   * 是否启用侧栏。
   * 类型：boolean；默认 true；置 false 时首页为单栏列表（文章正文页的目录侧栏不受影响）。
   */
  showSidebar: boolean;
}

/* ------------------------------------------------------------------ */
/* 文章：分页、上一篇/下一篇、目录                                     */
/* ------------------------------------------------------------------ */

/**
 * 文章封面行为：文章首图同时用于文章页头图与列表封面。
 */
export interface PostCoverConfig {
  /**
   * 列表/文章首图的裁切方式（object-fit）。
   * 类型："cover" | "contain" | "fill"；默认 "cover"。
   * 单篇文章可用 frontmatter 的 coverFit 覆盖。
   */
  fit: 'cover' | 'contain' | 'fill';
  /**
   * 封面裁切焦点（object-position）。
   * 类型："center" | "top" | "bottom"；默认 "center"。
   */
  position: 'center' | 'top' | 'bottom';
  /**
   * 列表封面的指针交互效果。
   * 类型："parallax" | "zoom" | "none"；默认 "zoom"。
   * - zoom：悬停放大至 1.03（默认；移动端与 reduced-motion 下自动静止）；
   * - parallax：需显式开启；图片在裁切框内随指针反向位移（最大 8px，基于归一化坐标 --px/--py）；
   * - none：静止；
   * 三者都尊重 prefers-reduced-motion。
   */
  effect: 'parallax' | 'zoom' | 'none';
}
/**
 * 文章相关配置：列表分页、文章页导航与目录。
 */
export interface PostConfig {
  /**
   * 首页（及文章列表页）每页文章数，同时决定 /page/2 起的翻页页数。
   * 类型：number（正整数）；默认 6；请保持 >= 1，否则无法生成分页。
   * 影响：文章总数 / perPage 决定分页节点数量。
   */
  perPage: number;
  /**
   * 是否在文章页底部显示「上一篇 / 下一篇」导航。
   * 类型：boolean；默认 true；按发布时间排序，到边界时不渲染无效链接。
   */
  showPrevNext: boolean;
  /**
   * 文章目录（TOC）配置。
   */
  toc: {
    /**
     * 是否渲染目录。
     * 类型：boolean；默认 true。
     * 影响：桌面端在文章右侧显示 sticky 目录（标题层级由渲染管线输出的 headings 生成），
     * 移动端折叠为 <details>；false 时目录容器与相关脚本都不输出。
     */
    enabled: boolean;
  };
  /**
   * 列表与文章首图的封面行为（裁切方式、焦点、指针效果）。
   * 类型：PostCoverConfig；默认 { fit: "cover", position: "center", effect: "zoom" }。
   * 单篇文章可用 frontmatter 的 coverFit 覆盖 fit。
   */
  cover: PostCoverConfig;
}

/* ------------------------------------------------------------------ */
/* Markdown / MDX 渲染管线                                            */
/* ------------------------------------------------------------------ */

/**
 * 内容渲染器取值：'astro' = Astro 内置 Markdown 管线；'mdx' = @astrojs/mdx（允许 JSX/组件）。
 */
export type MarkdownRenderer = 'astro' | 'mdx';

/**
 * Markdown 渲染配置。
 */
export interface MarkdownConfig {
  /**
   * 切换 Markdown 渲染管线："astro" 用内置管线，"mdx" 启用 MDX 集成（需重启 dev）。
   * 类型：MarkdownRenderer；可选 "astro" | "mdx"；默认 "astro"。
   * 影响：content.config.ts 的 glob 决定是否包含 .mdx 文件，astro.config 决定是否启用
   * mdx 集成；两者都由该字段驱动，切换后请保证文章扩展名与之一致。
   */
  renderer: MarkdownRenderer;
}

/* ------------------------------------------------------------------ */
/* 数学公式：开关与渲染引擎                                           */
/* ------------------------------------------------------------------ */

/**
 * 公式引擎取值：'katex' = 构建期输出 KaTeX HTML + 仅在启用时引入 KaTeX CSS；
 * 'mathjax' = 构建期输出内联 SVG，自带排版、不依赖 CDN 与字体注入。
 */
export type MathEngine = 'katex' | 'mathjax';

/**
 * 数学公式配置。
 */
export interface MathConfig {
  /**
   * 是否启用数学公式。
   * 类型：boolean；默认 true（示例文章包含 $…$ 与 $$…$$ 公式）。
   * 影响：false 时不加载 KaTeX / MathJax 的任何 CSS/JS，构建产物中不应出现相关字样；
   * 不需要公式的站点建议关闭以减小产物。
   */
  enabled: boolean;
  /**
   * 公式渲染引擎，仅在 enabled 为 true 时生效。
   * 类型：MathEngine；可选 "katex" | "mathjax"；默认 "katex"。
   * 影响：在渲染管线中挂载对应的 remark-math + rehype 插件组合。
   */
  engine: MathEngine;
}

/* ------------------------------------------------------------------ */
/* 评论系统：none / giscus / waline（判别联合）                       */
/* ------------------------------------------------------------------ */

/** giscus 的页面↔discussion 映射方式，取值与 giscus 官方 data-mapping 一致。 */
export type GiscusMapping = 'pathname' | 'url' | 'title' | 'og:title' | 'specific' | 'number';

/** giscus 内置主题，取值与 giscus 官方 data-theme 一致。 */
export type GiscusTheme =
  | 'light'
  | 'dark'
  | 'dark_dimmed'
  | 'dark_high_contrast'
  | 'preferred_color_scheme'
  | 'transparent_dark';

/**
 * 关闭评论。
 */
export interface NoCommentsConfig {
  /**
   * 控制全站评论（默认）："none" 时零容器零脚本。
   * 类型：'none'；默认值即此模式。
   */
  provider: 'none';
}

/**
 * GitHub Discussions 评论（giscus）。
 * 启用前需在仓库安装 giscus App 并开启 Discussions，参数可在 giscus.app 生成。
 */
export interface GiscusCommentsConfig {
  /**
   * 启用 giscus 评论：产物中出现 giscus 容器与脚本。
   */
  provider: 'giscus';
  /**
   * GitHub 仓库，格式 "owner/repo"（如 "yoru-theme/yoru"）。
   * 类型：string；必填；仓库需公开。
   */
  repo: string;
  /**
   * 仓库 ID（giscus.app 生成的 data-repo-id）。
   * 类型：string；必填。
   */
  repoId: string;
  /**
   * 讨论区分类名，需已在仓库 Discussions 中存在。
   * 类型：string；必填；示例："Announcements"。
   */
  category: string;
  /**
   * 分类 ID（giscus.app 生成的 data-category-id）。
   * 类型：string；必填。
   */
  categoryId: string;
  /**
   * 页面与 discussion 的映射方式。
   * 类型：GiscusMapping；可选 pathname | url | title | og:title | specific | number；
   * 博客建议 "pathname"（按路径映射，改标题不丢评论）。
   */
  mapping: GiscusMapping;
  /**
   * 评论区界面语言（BCP 47）。
   * 类型：string；可选，默认 "zh-CN"（需为 giscus 支持的语言之一）。
   */
  lang?: string;
  /**
   * 评论区主题。
   * 类型：GiscusTheme；可选，默认 "preferred_color_scheme"（跟随系统明暗）；
   * 可选 light / dark / dark_dimmed / dark_high_contrast / transparent_dark。
   */
  theme?: GiscusTheme;
  /**
   * 是否启用评论表情回应（data-reactions-enabled）。
   * 类型：boolean；可选，默认 true；置 false 时 giscus 不显示表情回应按钮。
   */
  reactionsEnabled?: boolean;
  /**
   * 评论输入框位置（data-input-position）。
   * 类型："top" | "bottom"；可选，默认 "bottom"（输入框在评论列表下方）。
   */
  inputPosition?: 'top' | 'bottom';
}

/**
 * 自建 Waline 评论服务。
 * 需要先部署 Waline Server，此处只填服务地址与界面选项。
 */
export interface WalineCommentsConfig {
  /**
   * 启用 Waline 评论：产物中出现 waline 容器与脚本。
   */
  provider: 'waline';
  /**
   * Waline 服务端地址（如 "https://waline.example.com"）。
   * 类型：string；必填；需指向已部署的 Waline Server，建议不带结尾斜杠。
   */
  serverURL: string;
  /**
   * 评论区界面语言。
   * 类型：string；可选，默认 "zh-CN"。
   */
  lang?: string;
  /**
   * 深色模式适配。
   * 类型：boolean | string；可选。
   * - true / false：强制深色 / 浅色；
   * - 字符串：深色模式选择器（如 "#waline-dark"，配合本站 data-theme 使用），
   *   或 Waline 内置关键字 "auto"（跟随系统 prefers-color-scheme）；
   * - 不写：Waline 默认 "auto"，跟随系统 prefers-color-scheme。
   */
  dark?: boolean | string;
  /**
   * 是否显示文章表情回应（Waline 的 reaction 功能）。
   * 类型：boolean；可选，默认 true。
   */
  reaction?: boolean;
}

/**
 * 控制全站评论："none"（默认，零容器零脚本）| "giscus" | "waline"。
 * 默认 { provider: "none" }；仅文章页渲染评论，且文章 frontmatter 的 comments: false
 * 会单独关闭该篇评论。
 */
export type CommentsConfig = NoCommentsConfig | GiscusCommentsConfig | WalineCommentsConfig;

/* ------------------------------------------------------------------ */
/* 插件注入：head / body-start / body-end / footer 四个挂载点         */
/* ------------------------------------------------------------------ */

/** 注入位置，对应布局中的四个挂载点。 */
export type InjectionPosition = 'head' | 'body-start' | 'body-end' | 'footer';

/** 注入方式：inline=原样插入片段；module=外链模块脚本；npm=内联 node_modules 中的包文件。 */
export type InjectionType = 'inline' | 'module' | 'npm';

/** 允许注入的公共字段：位置。 */
interface InjectionEntryBase {
  /**
   * 注入位置：
   * - "head"：</head> 前，适合统计脚本、预连接、字体 <link>；
   * - "body-start"：<body> 之后，适合需要尽早执行的主题脚本（注意可能引起闪烁）；
   * - "body-end"：</body> 前，适合评论、分享等异步组件；
   * - "footer"：站点 <footer> 内部，适合备案信息、附加版权说明等页脚片段。
   * 类型：InjectionPosition；必填。
   */
  position: InjectionPosition;
}

/** 允许 attributes 的注入公共字段（inline 原样输出，没有外层标签可用属性）。 */
interface ScriptInjectionBase extends InjectionEntryBase {
  /**
   * 追加到生成的 <script> 标签上的属性键值对。
   * 类型：Record<string, string>；可选，默认不写。
   * 示例：{ defer: "true", crossorigin: "anonymous" }。
   * 注意：不要重复写 src / type，它们由注入方式决定；布尔属性用 "true" 或 "" 表示。
   */
  attributes?: Record<string, string>;
}

/**
 * inline：把 content 原样插入目标位置（不做转义，可包含 <script>/<style>/任意 HTML）。
 */
export interface InlineInjectionEntry extends InjectionEntryBase {
  /**
   * 注入方式，固定 "inline"。
   */
  type: 'inline';
  /**
   * 原样输出的 HTML 片段。
   * 类型：string；必填；示例："<script>window.__YORU__ = { demo: true };</script>"。
   * 内容不会被转义或包裹，编写时请确认片段自身闭合且安全。
   */
  content: string;
}

/**
 * module：生成 <script type="module" src="…">，从外部 URL 加载脚本。
 */
export interface ModuleInjectionEntry extends ScriptInjectionBase {
  /**
   * 注入方式，固定 "module"。
   */
  type: 'module';
  /**
   * 外部脚本地址。
   * 类型：string（URL）；必填；示例："https://example.com/widget.js"。
   * 生成的标签形如 <script type="module" src="…">，其余属性由 attributes 追加。
   */
  src: string;
}

/**
 * npm：构建期从 node_modules 读取包内文件并内联（.css → <style>，其余 → <script>）。
 */
export interface NpmInjectionEntry extends ScriptInjectionBase {
  /**
   * 注入方式，固定 "npm"。
   */
  type: 'npm';
  /**
   * 已安装的 npm 包名（需在 package.json dependencies 中）。
   * 类型：string；必填；示例："katex"。
   * 说明：内联的是包内文件原文，不做打包，因此不解析 import/require；
   * 仅适用于 UMD/IIFE 脚本或纯 CSS，建议插件提供这两种产物。
   */
  package: string;
  /**
   * 包内文件相对路径。
   * 类型：string；可选；示例："dist/katex.min.css"。
   * 不写时按该包 package.json 的 module → browser → main 顺序解析入口。
   * 文件不存在时构建期会直接报错并给出版本/路径提示（尽早失败，避免线上缺失）。
   */
  file?: string;
}

/**
 * 一条插件注入配置（判别联合）。
 * 默认 siteConfig.injections 为 []，四个挂载点都不会输出任何节点。
 */
export type InjectionEntry = InlineInjectionEntry | ModuleInjectionEntry | NpmInjectionEntry;

/* ------------------------------------------------------------------ */
/* 页脚                                                               */
/* ------------------------------------------------------------------ */

/**
 * 页脚链接。与 NavItem 区分：页脚只需要文案 + 地址，没有下拉与外链标记语义。
 */
export interface FooterLink {
  /**
   * 链接文案。
   * 类型：string；必填；示例："关于"。
   */
  label: string;
  /**
   * 目标地址：站内路径或完整 URL；站外地址以新标签页打开。
   * 类型：string；必填；示例："/about"。
   */
  href: string;
}

/**
 * 页脚配置：文案、链接、版权。
 */
export interface FooterConfig {
  /**
   * 页脚主文案（一句口号或站点说明）。
   * 类型：string；默认 "Yoru · 在夜色里写字。"；留空则不渲染该行。
   */
  text: string;
  /**
   * 页脚链接列表（label + href），展示在主文案之后。
   * 类型：FooterLink[]；默认 2 项（关于 / 友链）；空数组 [] 则不渲染链接行。
   */
  links: FooterLink[];
  /**
   * 是否显示版权行「© 起始年–当前年 作者名」。
   * 类型：boolean；默认 true；作者名取 site.author.name。
   */
  showCopyright: boolean;
  /**
   * 版权起始年份；当前年份更大时显示区间（如 2025–2026）。
   * 类型：number；默认 2025。
   * 影响：当前年份大于该值时显示区间（如 2025–2026），等于时只显示单年。
   */
  since: number;
}

/* ------------------------------------------------------------------ */
/* 页面模板图标                                                       */
/* ------------------------------------------------------------------ */

/**
 * 页面模板图标配置。
 */
export interface PagesConfig {
  /**
   * 页面模板 → 图标名称。
   * 类型：Record<PageTemplateId, string>；默认 6 个模板各一个图标。
   * 图标名称使用 kebab-case 的 lucide 图标名（如 "user"、"folder"）。
   * 图标组件注册表在 src/config/page-icons.ts：这里只写名称，注册表负责把名称
   * 绑定到 lucide-astro 组件；新增或替换图标时改注册表即可，未注册的名称会回退到默认图标。
   */
  templateIcons: Record<PageTemplateId, string>;
}

/* ------------------------------------------------------------------ */
/* SEO：sitemap、RSS 与 robots.txt                                    */
/* ------------------------------------------------------------------ */

/**
 * SEO 基础设施开关：全部在构建期生成，不引入运行时依赖。
 */
export interface SeoConfig {
  /**
   * 是否生成 sitemap。
   * 类型：boolean；默认 true。
   * 影响：为 true 时输出 /sitemap-index.xml 与 /sitemap-0.xml（只含已生成路由，
   * 排除 /404 与草稿文章），并在 robots.txt 中追加 Sitemap 行；为 false 时两者都不产出。
   */
  sitemap: boolean;
  /**
   * 是否生成 /rss.xml 并在页面 <head> 输出订阅链接。
   * 类型：boolean；默认 true。
   * 影响：为 false 时不产出 feed，head 也不输出 alternate 链接。
   */
  feed: boolean;
  /**
   * RSS 最多包含的条目数。
   * 类型：number（正整数）；默认 20；按发布时间倒序取前 N 篇已发布文章。
   */
  feedMaxItems: number;
}

/* ------------------------------------------------------------------ */
/* 可选文章级多语言                                                    */
/* ------------------------------------------------------------------ */

/**
 * 一种可用于文章翻译的语言。
 */
export interface I18nLanguage {
  /**
   * 语言代码（BCP 47），同时用作内容目录名与 URL 段：`src/content/posts/<code>/`、`/<code>/posts/<slug>/`。
   * 类型：string；必填；示例："zh-CN"、"en"。
   */
  code: string;
  /**
   * 切换器里展示的语言名。
   * 类型：string；必填；示例："中文"、"English"。
   */
  label: string;
}

/**
 * 可选的文章级多语言配置。
 *
 * - languages[0] 是默认语言，必须等于 site.lang：默认语言沿用无前缀路由 `/posts/<slug>/`；
 * - 其余语言的文章放在 `src/content/posts/<code>/<slug>.md`（文件名=配对 slug），
 *   路由为 `/<code>/posts/<slug>/`，文章页出现语言切换器与 hreflang；
 * - 只有一种语言时整项功能关闭：不生成额外路由、无切换器、无 hreflang；
 * - 多语言开启后，内容目录里出现未在列表中的语言目录属于配置错误，构建期抛出带路径的错误
 *   （单语言模式下这些嵌套目录会被忽略，便于移除语言时保留翻译稿）。
 */
export interface I18nConfig {
  /**
   * 语言列表，第一项为默认语言。
   * 类型：I18nLanguage[]；默认 `[ { code: "zh-CN", label: "中文" }, { code: "en", label: "EN" } ]`
   * （自带英文示例翻译；删除 en 项即关闭多语言并回到单语言零变化形态）。
   */
  languages: I18nLanguage[];
}

/* ------------------------------------------------------------------ */
/* 顶层聚合类型与默认导出                                             */
/* ------------------------------------------------------------------ */

/**
 * 主题配置总入口。所有子配置的聚合类型，组件通过 `siteConfig.<模块>` 读取。
 */
export interface SiteConfig {
  /** 站点基础信息（SiteMeta）。 */
  site: SiteMeta;
  /** 主题外观（ThemeConfig）。 */
  theme: ThemeConfig;
  /** 导航（NavConfig）。 */
  nav: NavConfig;
  /** 首屏（HeroConfig）。 */
  hero: HeroConfig;
  /** 布局（LayoutConfig）。 */
  layout: LayoutConfig;
  /** 文章（PostConfig）。 */
  posts: PostConfig;
  /** Markdown 渲染器（MarkdownConfig）。 */
  markdown: MarkdownConfig;
  /** 数学公式（MathConfig）。 */
  math: MathConfig;
  /** 评论（CommentsConfig 判别联合）。 */
  comments: CommentsConfig;
  /** 插件注入（InjectionEntry[]），默认空数组。 */
  injections: InjectionEntry[];
  /** 页脚（FooterConfig）。 */
  footer: FooterConfig;
  /** 页面模板图标（PagesConfig）。 */
  pages: PagesConfig;
  /** SEO 基础设施（SeoConfig）。 */
  seo: SeoConfig;
  /** 可选文章级多语言（I18nConfig）。 */
  i18n: I18nConfig;
}

const siteConfig: SiteConfig = {
  /* ========== 一、常用配置（日常改这些就够） ========== */

  site: {
    // 占位域名：部署前替换为自己的真实域名（不要以 / 结尾）。
    url: 'https://yoru.example.com',
    title: 'Yoru',
    subtitle: '夜色为纸，代码为光。',
    description:
      'Yoru 是一个可配置的 Astro 博客主题：悬浮亚克力质感、明暗主题、配置驱动的导航与首页、内容管线、页面模板、评论与插件注入。',
    lang: 'zh-CN',
    favicon: '/favicon.svg',
    author: {
      name: 'Yoru',
      bio: '记录夜色里的代码、光与文字。',
      // 用站点图标占位，换成自己的头像图片即可。
      avatar: '/images/avatar.svg',
      // 占位社交入口：换成自己的主页地址与邮箱。
      socials: [
        { label: 'GitHub', href: 'https://github.com/' },
        { label: '邮箱', href: 'mailto:hello@example.com' },
      ],
    },
  },

  hero: {
    title: 'Yoru',
    subtitle: '把夜色写成光。',
    media: {
      type: 'image',
      src: '/images/hero/demo-photo.jpg',
    },
    overlay: {
      ambient: 0.12,
      scrim: 'bottom',
      strength: 0.55,
      vignette: 0.25,
    },
    cta: {
      label: '开始阅读',
      href: '/posts',
    },
  },

  markdown: {
    renderer: 'astro',
  },

  footer: {
    text: 'Yoru · 在夜色里写字。',
    links: [
      { label: '关于', href: '/about' },
      { label: '友链', href: '/links' },
    ],
    showCopyright: true,
    since: 2025,
  },

  // 默认关闭评论：产物中不会出现 giscus / waline 的容器与脚本。
  // 注意：injections 与评论是两套独立机制，不做自动去重；评论已启用时
  // 不要再通过 injections 注入同一个 giscus / waline 脚本，否则会加载两次。
  // 启用 giscus 时用下面这组字段（参数在 giscus.app 生成）：
  // {
  //   provider: 'giscus',
  //   repo: 'owner/repo',
  //   repoId: 'R_kgDOxxxxxxx',
  //   category: 'Announcements',
  //   categoryId: 'DIC_kwDOxxxxxxx',
  //   mapping: 'pathname',
  //   lang: 'zh-CN',
  //   theme: 'preferred_color_scheme',
  //   reactionsEnabled: true,
  //   inputPosition: 'bottom',
  // }
  // 启用 Waline 时：
  // {
  //   provider: 'waline',
  //   serverURL: 'https://waline.example.com',
  //   lang: 'zh-CN',
  //   dark: 'auto',
  //   reaction: true,
  // }
  comments: {
    provider: 'none',
  },

  /* ========== 二、进阶配置（改变外观与机制，改前读文档） ========== */

  theme: {
    defaultMode: 'system',
    primaryColor: '#5b74e8',
    accentColor: '#8f7cf2',
    titleBar: {
      // 引用 tokens.css 的明暗主题变量，自动跟随明暗切换。
      background: 'var(--color-titlebar-bg)',
      textColor: 'var(--color-titlebar-text)',
      opacity: 0.72,
      blur: '14px',
    },
  },

  nav: {
    items: [
      { label: '首页', href: '/' },
      {
        label: '文章',
        href: '/posts',
        // 二级下拉示例：一个顶级项挂多个子页面。
        children: [
          { label: '归档', href: '/archives' },
          { label: '分类', href: '/categories' },
          { label: '标签', href: '/tags' },
        ],
      },
      { label: '友链', href: '/links' },
      { label: '关于', href: '/about' },
    ],
    moreLabel: '更多',
    // 默认 4 个顶级项 + 上限 3，因此最后一项（关于）进入「更多」下拉。
    moreThreshold: 3,
  },

  layout: {
    maxWidth: '70rem',
    sidebarPosition: 'right',
    showSidebar: true,
  },

  posts: {
    perPage: 6,
    showPrevNext: true,
    toc: {
      enabled: true,
    },
    cover: {
      fit: 'cover',
      position: 'center',
      effect: 'zoom',
    },
  },

  math: {
    enabled: true,
    engine: 'katex',
  },

  // 默认不注入任何内容（四个挂载点都不输出节点）。
  // 四种位置 × 三种注入方式的完整写法示例（需要时取消注释并把值改成自己的）：
  injections: [
    // 1) head + inline：内联统计/初始化片段，原样输出到 </head> 前。
    // { type: 'inline', position: 'head', content: '<script>window.dataLayer = [];</script>' },
    //
    // 2) body-start + module：外链模块脚本，生成 <script type="module" src="…"> 输出到 <body> 之后。
    // {
    //   type: 'module',
    //   position: 'body-start',
    //   src: 'https://example.com/widget.js',
    //   attributes: { defer: 'true', crossorigin: 'anonymous' },
    // },
    //
    // 3) body-end + npm（脚本）：内联 node_modules 中某个包的 UMD/IIFE 文件，输出到 </body> 前。
    // {
    //   type: 'npm',
    //   position: 'body-end',
    //   package: 'some-plugin',
    //   file: 'dist/plugin.umd.js',
    //   attributes: { defer: 'true' },
    // },
    //
    // 4) footer + npm（样式）：.css 文件会内联成 <style>，插入站点页脚区域内。
    // { type: 'npm', position: 'footer', package: 'katex', file: 'dist/katex.min.css' },
  ],

  pages: {
    // 图标名称需存在于 src/config/page-icons.ts 的注册表中（kebab-case lucide 名称）。
    templateIcons: {
      about: 'user',
      links: 'link',
      list: 'list',
      categories: 'folder',
      tags: 'tag',
      archive: 'archive',
    },
  },

  seo: {
    sitemap: true,
    feed: true,
    feedMaxItems: 20,
  },

  i18n: {
    // 第一项是默认语言（必须等于 site.lang）；删除 en 项即关闭多语言。
    languages: [
      { code: 'zh-CN', label: '中文' },
      { code: 'en', label: 'EN' },
    ],
  },
};

export default siteConfig;
