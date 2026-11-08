---
title: Markdown 排版速查
description: 用一篇文章检查正文样式：标题层级、列表、表格、图片、引用与代码块在明暗两套主题下是否都清晰可读。
pubDate: 2024-11-08
category: 写作
tags: ["markdown", "排版", "写作"]
cover: /images/posts/markdown-showcase.svg
---

## 为什么写这篇速查

正文是站点里唯一不做液态玻璃的区域：它必须保持平整、安静，让文字自己发光。这篇速查把主题会用到的 Markdown 元素集中排一遍，既是示例，也是回归检查清单。

### 列表

无序列表适合并列关系：

- 设计 token 统一管理颜色、圆角、阴影与动效
- 正文只使用排版 token，不引入材质
- 卡片与导航才允许出现玻璃层

需要顺序时用有序列表：

1. 先写标题与摘要
2. 再写正文与代码
3. 最后补齐标签与封面

任务清单用来记录进度：

- [x] 正文排版规则定稿
- [x] 明暗两套配色校验
- [ ] 为每篇文章补上本地封面

### 表格

| 元素 | 作用 | 数据来源 |
| --- | --- | --- |
| 文章卡片 | 聚合阅读入口 | `getPublishedPosts()` |
| 标签云 | 按主题检索 | `getAllTags()` |
| 归档 | 按年份回看 | `getArchiveGroups()` |

### 代码

代码块保留原始缩进，并按语言高亮。fence 的 meta 可以补充文件名、行号与行级提示：

```ts title="src/lib/blog.ts" {2,5-6}
interface PostSummary {
  slug: string;
  readingTime: number;
}

const summarize = (slug: string, readingTime: number): PostSummary => ({
  slug,
  readingTime,
});
```

`title="…"` 显示文件名，`{2,5-6}` 高亮指定行。默认行号在宽屏（≥768px）显示、窄屏隐藏，缩略阅读时不会挤占代码。

`diff` 模式把 `+` / `-` 行分别着色：

```diff
-const url = `/posts/${post.id}`;
+const url = `/posts/${post.id}/`;
 if (!url) {
-  return null;
+  return { prev: null, next: null };
 }
```

需要单篇强制关闭行号时写 `noLineNumbers`：

```ts noLineNumbers
const theme = document.documentElement.dataset.theme ?? 'light';
```

反过来，强制在窄屏也显示行号时写 `showLineNumbers`：

```css showLineNumbers
.code-block {
  border-radius: var(--radius-sheet-sm);
}
```

行内代码同样需要清晰，例如 `getPostUrl(entry)` 与 `/posts/markdown-showcase/`。

### 图片

图片来自 `public/images/posts/`，使用本地资源，避免任何外链依赖。主题的尺寸约定占用 Markdown 的 title 位：`title` 以 `=宽x高` 开头时会被解析成 `width`/`height` 并从 title 移除（本主题**不支持**图片 title tooltip）。

![内容从 Markdown 文件流向页面的示意图](/images/posts/demo-diagram.svg "=1200x520")

没有标注尺寸的图片按原图比例显示，接受加载时的布局位移；建议像上面这样写出尺寸。正文图片统一 `loading="lazy"` 与 `decoding="async"`，点击可打开灯箱。

空 alt 是显式声明「装饰图」的写法（`![]()`）：它会被标记 `aria-hidden`，既不包灯箱也不进入焦点顺序，也不会产生构建警告。

![](/images/posts/liquid-glass-math.svg "=1200x630")

内联 `<img>` 也走同一条管线，可以显式给 `width`/`height`（缺 alt 会在构建期告警并按装饰图处理）：

<img src="/images/posts/demo-diagram.svg" alt="内联 img 示例：内容管线示意图" width="1200" height="520">

### 链接、脚注与键帽

正文链接分两类：站内链接保持当前标签页，站外链接自动补 `target="_blank"` 与 `rel="noopener noreferrer"`，并带一个 ↗ 标记。比如站内的 [文章列表](/posts/) 与站外的 [Astro 文档](https://docs.astro.build/)。

快捷键用 `<kbd>` 包起来：按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 打开站内搜索，按 <kbd>Esc</kbd> 关闭。

GFM 脚注会渲染成文末参考区与返回链接[^spec]。

[^spec]: 规格见 `docs/feature-spec.md` §2「正文图片」与 §3「Markdown 细节」。

### 引用

> 正文不做玻璃质感，玻璃只属于界面。
>
> 这条规则决定了很多取舍：越少材质，越容易读。

### 分隔线与结尾

---

读到这里，说明标题、列表、表格、代码、图片与引用都已经在页面上出现过一次。改主题时照着这篇检查一遍即可。
