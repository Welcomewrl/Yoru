---
title: 液态玻璃背后的公式
description: 从高斯模糊、alpha 合成到对比度，把「局部液态玻璃」拆成可以计算的几个式子，并说明为什么正文永远不参与其中。
pubDate: 2025-04-18
updatedDate: 2025-04-20
category: 设计
tags: ["css", "math", "设计"]
cover: /images/posts/liquid-glass-math.svg
featured: true
---

## 玻璃是算出来的

界面上的一层薄雾并不是随便加个模糊滤镜：它由高斯核、alpha 合成和对比度约束三部分组成。把这几个式子写下来，调参就不再靠猜。

### 模糊：一次离散卷积

设每个像素的输出为邻域内的加权平均，权重来自高斯函数：

$$
G(x, y) = \frac{1}{2\pi\sigma^{2}} \exp\left(-\frac{x^{2} + y^{2}}{2\sigma^{2}}\right)
$$

其中 $\sigma$ 是模糊半径的尺度参数。CSS 的 `backdrop-filter: blur(14px)` 大致对应 $\sigma \approx r / 3$，这也是标题栏 blur 与 token 里半径保持固定比例的原因。

### 合成：alpha 混色

玻璃面板最终的颜色是背景 $b$ 与面板色 $s$ 的线性插值：

$$
C = \alpha \cdot s + (1 - \alpha) \cdot b
$$

当 $\alpha = 0.72$ 时，背景仍然贡献 $28\%$ 的亮度，这就是「能看到背后内容，但文字依然清楚」的来源。无 `backdrop-filter` 支持时把 $\alpha$ 提到 $0.94$ 以上，面板退化为不透明底色。

### 对比度：可读性底线

正文与卡片的文字对比度必须满足 WCAG 的比值公式：

$$
\text{ratio} = \frac{L_{1} + 0.05}{L_{2} + 0.05}
$$

其中 $L_{1}$ 是较亮一方的相对亮度。正文要求 $\text{ratio} \ge 7$，界面文字要求 $\text{ratio} \ge 4.5$。这解释了为什么玻璃只出现在导航、卡片与侧栏：它们是界面，不是阅读平面。

### 把公式写成 token

```css
.sheet {
  --blur: 14px;
  --sheet-alpha: 0.72;
  border-radius: var(--radius-sheet);
  background-color: color-mix(
    in srgb,
    var(--color-surface) calc(var(--sheet-alpha) * 100%),
    transparent
  );
  backdrop-filter: blur(var(--blur));
}
```

> 先写约束，再写样式。公式不是为了好看，而是为了让「好看」可以被复现。
