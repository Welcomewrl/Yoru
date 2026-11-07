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

代码块保留原始缩进，并按语言做高亮：

```ts
interface PostSummary {
  slug: string;
  readingTime: number;
}

const summarize = (slug: string, readingTime: number): PostSummary => ({
  slug,
  readingTime,
});
```

行内代码同样需要清晰，例如 `getPostUrl(entry)` 与 `/posts/markdown-showcase/`。

### 图片

图片来自 `public/images/posts/`，使用本地资源，避免任何外链依赖：

![内容从 Markdown 文件流向页面的示意图](/images/posts/demo-diagram.svg)

### 引用

> 正文不做玻璃质感，玻璃只属于界面。
>
> 这条规则决定了很多取舍：越少材质，越容易读。

### 分隔线与结尾

---

读到这里，说明标题、列表、表格、代码、图片与引用都已经在页面上出现过一次。改主题时照着这篇检查一遍即可。
