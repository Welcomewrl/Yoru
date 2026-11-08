# 悬浮亚克力刚体系统（Rigid Acrylic Levitation）

本文件是 Yoru 主题的**设计语言契约**。它不是某个现成风格标签的实现（不是 Glassmorphism / Neumorphism / Material），而是一套自洽的空间与物理规则：页面由多层半透明亚克力薄片悬浮组成，控件是硬质、平面、边界清晰的刚体，靠透明叠色、淡模糊、边缘光与空间距离区分层次，靠弹簧物理给出反馈。

实现层的一切颜色、材质、动效参数必须来自 `src/styles/tokens.css` 的变量；禁止在组件里硬编码色值、模糊值、时长或缓动。本文所有数值即 token 默认值来源。

---

## 0. 设计总纲 v3（先读本节；与后文数字冲突时以本节为准）

目标：冷静、精密、可呼吸的悬浮亚克力空间；**每个状态变化必须看得出来，但绝不夸张**。可感知下限与克制上限：

| 维度 | 下限（必须可感知） | 上限（不得夸张） |
|---|---|---|
| 主位移（边缘下压） | ≥ 1px | ≤ 2.5px（含 press 下沉） |
| 倾斜 | 边缘像素下压 ≥ 1px（角度随尺寸换算） | 4°（小控件）/ 1.5°（卡片） |
| 缩放 | ≥ 0.6% | ≤ 1% |
| 颜色/透明度差（合成后） | ≥ 4% | ≤ 15% |
| 时长 | 120ms | 280ms（首屏编排除外） |

> 次级位移（整体 sink 0.2–0.6px）不计入主位移下限：下限针对可感知的**主运动**（边缘下压/press 下沉），避免为了凑数把整块面板推移。

### 0.1 材质（最终数值）

| token | 明 | 暗 |
|---|---|---|
| `--sheet-alpha` | **0.46** | **0.40** |
| `--sheet-alpha-raised` | **0.58** | **0.52** |
| `--sheet-blur` / raised | 14px / 18px | 同 |
| `--sheet-saturate` | 128% | 130% |
| 边缘光 | 上缘 1px 高光 `--color-edge` + 1px 细环 | 同 |
| 环境影 | `0 12px 28px -26px`（几乎不可见） | 同 |

区分层次只靠：透明叠色、模糊深度（14/18）、边缘光、间距、磁力反馈——不靠重阴影。

### 0.2 磁力 Hover（指针进入，未按下）

用**像素位移优先**的方式定倾斜，保证小控件也看得出来：

```text
d  = clamp(hypot(px, py), 0, 1)
P  = 0.45 + 0.55 × (1 - d)              // 边缘仍有 0.45 压力
D  = 3.2px × P × d                       // 指针侧边缘目标下压量（0..1.44px）
tilt = atan(D / (0.5 × min(W, H)))       // 由几何换算成角度
tilt = min(tilt, 4° 控件 / 1.5° 卡片)     // 角度上限，防止大卡片夸张
sink_hover = 0.6px × P
alpha_hover = 9% × P
transmit = D / 1.44px                    // 0..1，方向性透色
edge_light = 基础 + 20% × P
```

- 结果：44px 小按钮边缘下压 ≈1.4px（约 3.6°，被 4° 上限约束），320px 卡片边缘 ≈1.4px（仅 0.5°）——**像素位移一致可见，角度随尺寸自适应**。
- 正中心：`d = 0 → D = 0 → tilt = 0`，只有均匀下沉与整体变透（中心是支点）。
- 跟随：`k=700, c=42` 近临界弹簧平滑跟随（约 120ms，无抖动、无过冲）；离开时回 0 用 `--ease-magnet`。

### 0.3 按压 Press（pointerdown / hold，与 hover 完全独立）

```text
tilt_press     = tilt_hover × (1 - press)     // 压平，绝不放大
sink_press     = sink_hover + 1.6px × press   // 均匀下沉
scale_press    = 1 - 0.008 × press            // 0.8%
alpha_press    = 9% × press                   // 更透，底层色上浮
transmit_press = transmit_hover × (1 - press) // 方向性趋均匀
edge_light     = 基础 × (1 - 0.30 × press)    // 贴近基底，提光减弱
```

- 下压弹簧 `k=700, c=42`（约 120ms），释放 `k=520, c=43`；颜色/边缘归位用 `--ease-magnet`。
- 按住时指针移动：倾斜仍乘 `(1 - press)`，按到底只更新透色方向并迅速收敛均匀。
- 松手：指针仍在控件上 → 回到 hover 状态；已移出 → 回 rest。
- 触屏只有 press（无 hover）；`prefers-reduced-motion` 取消位移与倾斜，仅颜色切换。

### 0.4 动效

```css
--motion-1: 120ms;  --motion-2: 160ms;  --motion-3: 200ms;
--motion-4: 240ms;  --motion-5: 280ms;  --motion-enter: 560ms;
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
--ease-magnet: cubic-bezier(0.55, 0, 0.85, 0.2);
```

进入/展开/出现用 `--ease-out`；离开/关闭/收起/释放用 `--ease-magnet`；完整状态表见 §12。

### 0.5 导航两态

- Hero 可见：Hero 内绝对定位全宽透明条，随 Hero 滚出，不缩放收拢。
- Hero 完全离开视口：固定、居中、圆角半透明条从上方滑入（`min(60rem, 100% - 32px)`、22px 圆角、`translateY(-16px → 10px)`、透明度 0→1、220ms、无回弹）；回到 Hero 反向滑出。
- 非 Hero 页面直接显示浮动条（无透明态）。

### 0.6 章节索引

§1 空间模型 / §2 材质 / §3 颜色 / §4 布局 / §5 动效基础 / §6 组件 / §7 无障碍 / §8 验收 / §9 反模式 / §10 排版与编排 / §11 路由与搜索 / §12 动效总表 / §13 磁力场（含 §13.1 支点模型、§13.2 位置映射、§13.3 hover/press 分离）。

### 0.7 叠色与描边（v4 修正，优先于 §2 的描边实现细节）

**颜色是叠出来的，不是每块控件自己显一种色。** 所有薄片共用同一半透明基底；差异来自 3–6% 的 tint 层（主色/强调/中性），层与层透明叠加得到最终颜色；子层背景透明以露出母面颜色。hover/press 只调整"与下层混合的比例"和 tint，不换基础色、不引入不透明白。

- 描边：每块薄片只有**一条** 1px 描边（`--hairline` 或 edge-soft，α ≤18%）。禁止：纯白 `inset 0 1px 0` 顶线、>18% 白描边、同一元素同时挂 `.acrylic` 与 `[data-acrylic-surface]`（后者的 `:has()` 反射只允许 4–6% 主色 `box-shadow`，不改 border）。
- 高光：只保留上缘 1px 渐变高光，α ≤18%；hover 提升到 ≤24%，不出现白圈。
- 叠色来源：`--sheet-tint` / `--sheet-tint-strong`；卡片中性、侧栏主色 3%、导航白 4%（暗 6%）、下拉/抽屉同导航略深；子按钮透明，hover 注入主色 6%。禁止不透明底色。
- hover/press 颜色：由引擎平滑后的 `--magnet-pressure` / `--magnet-transmit` 驱动（与倾斜同一个 follow 弹簧，k=700/c=42），逐帧连续；**不要**再给 background-color/border-color 加 CSS transition（会与逐帧插值打架、产生跳变）。hover 注入 5–8% 主色 tint + 与下层混合 ≤8%；press 再叠 ≤8%。
- 卡片（PostCard）只保留 `.acrylic`，移除 `data-acrylic-surface` 以避免反射描边覆盖；容器（导航/下拉/抽屉）继续使用 surface。

## 1. 空间模型

页面不是一张平面，而是一个有深度的展示空间。固定 4 个空间层 + 1 个光层：

| 层 | 名称 | 内容 | 材质 |
|---|---|---|---|
| L0 | 基底层（substrate） | 页面背景、Hero 媒体窗口（图片 / 视频 / GIF）、环境渐变 | 无模糊；媒体不缩放，仅允许 ≤0.2 的极轻环境压暗 |
| L1 | 内容平面（content plane） | 正文、标题、TOC、页脚 | **完全扁平**，无模糊、无边框、无阴影 |
| L2 | 悬浮薄片（float sheets） | 卡片、按钮、标签、分页、头像底盘 | 亚克力薄片：淡模糊 + 透明叠色 + 边缘光 |
| L3 | 提举层（raised sheets） | 导航收拢态、下拉框、移动抽屉 | 同 L2，但模糊与边缘光更强、叠色略深 |
| L4 | 光层（light field） | 指针光晕、局部点亮 | 不承载内容，只做亮度调制 |

层次编码方式（**不用重阴影**）：

1. 透明叠色：L2 与基底混色；L3 比 L2 再深一档。
2. 模糊深度：L2 ≈ 14px，L3 ≈ 18px，且 `saturate(128%)` 保留底层色彩可感知性。
3. 边缘光：上缘 1px 高光 + 1px 极细半透明描边；L3 更亮。
4. 空间距离：悬浮偏移（`--levitate`）、间隙（≥16px）、收拢位移。
5. 反馈：指针点亮、按压下沉、释放回弹。

阴影只允许“几乎不可见的环境影”（`0 12px 28px -26px`），用于隔离薄片与基底；**不得**用传统投影塑造立体感。

---

## 2. 材质（薄片解剖）

一块亚克力薄片 = 填充 + 折射 + 边缘 + 模糊 + 环境影。

```
┌─────────────── 上缘高光 1px（--color-edge，明亮）
│ 半透明填充（--sheet-fill，与基底混色）
│ 折射渐变（--refraction，主色/强调色 <10% 透明度，斜向）
│ 指针光晕（--glow，径向，跟随 --mx/--my）
└─────────────── 下缘 1px 细描边（--color-edge-soft）
```

### 材质 token

```css
/* 所有主题共用 */
--sheet-blur: 14px;              /* L2 背景模糊 */
--sheet-blur-raised: 18px;       /* L3 */
--sheet-saturate: 128%;          /* 保留底层色彩 */
--sheet-alpha: 0.52;             /* L2 填充透明度（明）*/
--sheet-alpha-raised: 0.66;      /* L3 填充透明度（明）*/
--sheet-press-mix: 16%;          /* 按压时向 --color-bg 混合的比例上限 */
--sheet-hover-mix: 5%;           /* 悬停时叠加主色比例 */
--sheet-edge-width: 1px;
--shadow-float: 0 12px 28px -26px var(--color-shadow); /* 极淡 */
--radius-sheet: 18px;
--radius-sheet-sm: 12px;
--radius-raised: 22px;
--radius-pill: 999px;
```

按压透色公式（**唯一允许的按压颜色来源，禁止跳变**）：

```css
.acrylic {
  background-color: color-mix(
    in oklab,
    var(--sheet-fill) calc(100% - var(--press) * var(--sheet-press-mix)),
    var(--color-bg) calc(var(--press) * var(--sheet-press-mix))
  );
}
```

`--press` 由共享动效引擎逐帧写入（0→1），因此颜色连续变化：按得越深，上层越贴近底层，底层颜色透上来越多，表现为“透色偏移”而非“变色”。

悬停点亮走光层，不改填充：`::after` 径向光晕透明度 = `--glow`，叠加 `--sheet-hover-mix` 的极淡主色折射。

### 刚体约束

- 薄片**不变形**：不允许圆角随按压变化、不允许内容缩放以外的形变、不允许 blur 抖动。
- 模糊是“淡透过来”，不是糊屏：只作用于薄片自身背景，正文区域不加 `backdrop-filter`。
- 每块薄片独立；相邻薄片最小间距 16px（卡片列表 20px），不共享边框、不连体。

---

## 3. 颜色系统

克制、偏冷的基底，单一主色 + 一个强调色用于折射，色彩饱和度保持低到中。

```css
/* 明色 */
--color-bg: #f3f5f8;
--color-bg-deep: #e7ebf2;        /* 基底渐变副色 / 暗角 */
--color-text: #141821;
--color-text-soft: #3c4453;
--color-text-muted: #747e90;
--color-line: color-mix(in srgb, #141821 10%, transparent);
--color-surface: #ffffff;        /* 薄片基色，配合透明度使用 */
--color-edge: #ffffff;           /* 边缘高光 */
--color-edge-soft: color-mix(in srgb, #141821 10%, transparent);
--color-shadow: #0a1020;
--color-primary: #5b74e8;
--color-accent: #8f7cf2;
--color-titlebar-bg: #ffffff;
--color-titlebar-text: #141821;
--sheet-alpha: 0.52;
--sheet-alpha-raised: 0.66;

/* 暗色 */
[data-theme='dark'] {
  --color-bg: #07080b;
  --color-bg-deep: #10131a;
  --color-text: #eef1f6;
  --color-text-soft: #b8c0ce;
  --color-text-muted: #7d8798;
  --color-line: color-mix(in srgb, #ffffff 10%, transparent);
  --color-surface: #1a1f28;
  --color-edge: #ffffff;
  --color-edge-soft: color-mix(in srgb, #ffffff 9%, transparent);
  --color-shadow: #000000;
  --color-primary: #8598ff;
  --color-accent: #b39cff;
  --color-titlebar-bg: #161b23;
  --color-titlebar-text: #eef1f6;
  --sheet-alpha: 0.46;
  --sheet-alpha-raised: 0.6;
}
```

规则：

- 薄片填充 = `--sheet-fill`，由主题定义：`color-mix(in srgb, var(--color-surface) calc(var(--sheet-alpha) * 100%), transparent)`。
- 主色只用于：主按钮染色、当前页/当前项、指针光晕、焦点环、链接强调。强调色只出现在折射渐变里，透明度 ≤ 8%。
- 文字对比度：正文/按钮文字相对**合成后的背景** ≥ 4.5:1；由于薄片半透明，基底必须足够纯净（避免在 Hero 图正上方放正文卡片）。
- 禁止纯白不透明填充、禁止高饱和色块、禁止多层彩色叠加。

### 与全局配置的映射

| 配置项 | 作用 |
|---|---|
| `theme.primaryColor` | 覆盖 `--color-primary`（导航、按钮、光晕、焦点） |
| `theme.accentColor` | 覆盖 `--color-accent`（仅折射渐变） |
| `theme.titleBar.background` | 导航薄片基色，默认引用 `--color-titlebar-bg` |
| `theme.titleBar.textColor` | 导航文字色，默认引用 `--color-titlebar-text` |
| `theme.titleBar.opacity` | 导航收拢态填充透明度上限（0–1） |
| `theme.titleBar.blur` | 导航收拢态模糊强度 |

---

## 4. 布局与悬浮编排

- 基底：`--color-bg` 上叠一层极淡环境光（主色 6% → 强调色 4% 的斜向渐变，只出现在视口顶部与右下），模拟展厅灯光。
- 容器：`max-width: var(--layout-max-width)`（配置 `layout.maxWidth`，默认 `72rem`），页面左右 padding 移动端 20px / 桌面 32px。
- 网格：桌面 12 栏，主内容 8 栏 + 侧栏 4 栏，间隙 24px；移动端单栏，侧栏在列表下方（DOM 顺序用 CSS `order` 调整，不复制节点）。
- **悬浮编排**：同一列表内的薄片用 `--levitate` 交错（0 / 5px）与填充透明度微差（±0.03）制造空间层，禁止旋转、禁止错位到影响可读性。
- Hero：全屏 `100dvh`（`100vh` 回退），是 L0 的**透明媒体窗口**，不是色块版心：图片 / 视频 / GIF 以 `object-fit: cover` 100% 占满，**不模糊、不缩放、不加彩色蒙层**，整幅只允许 ≤0.2 的极轻环境压暗（默认 0.12）；导航透明叠在上面；文字与 CTA 是唯一进入 L2 的元素。可读性靠四层：极轻 ambient、标题区底部渐变压暗、四周暗角、文字阴影——前三层都不许糊屏。
- 页脚：L1 扁平，细线分隔，无模糊。
- 正文（L1）：标题、段落、列表、引用、表格全部扁平；代码块用极淡填充 + 1px 细线，不加模糊。

### 间距与圆角

```
--space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
--space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px;
薄片间距：列表 20px，区块 40–56px，卡片内边距 20–24px。
圆角：卡片 18px，下拉 14px，导航收拢 22px，按钮 13px，标签/头像 pill。
```

---

## 5. 动效系统

原则：动效服务于空间感，不炫技。一次交互只有三个动作——点亮、下沉、回弹。

### 时长与缓动 token

```css
--motion-fast: 160ms;    /* 下拉/焦点/透明度 */
--motion-base: 200ms;    /* 位移、颜色、边缘 */
--motion-nav: 220ms;     /* 导航收拢/展开 */
--motion-release: 240ms; /* 非物理属性的释放过渡 */
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
```

全部交互时长落在 150–250ms；不使用 bounce、elastic 之类夸张曲线。

### 弹簧物理（按压/释放）

由共享引擎 `src/scripts/acrylic.ts` 用临界阻尼附近的弹簧逐帧求解，写入已注册的自定义属性 `--press`（0→1）：

```css
@property --press { syntax: '<number>'; inherits: false; initial-value: 0; }
@property --glow  { syntax: '<number>'; inherits: false; initial-value: 0; }
@property --hover { syntax: '<number>'; inherits: false; initial-value: 0; }

--spring-stiffness: 520;  /* k */
--spring-damping: 39;     /* c ≈ 0.855 × 临界阻尼，几乎不过冲 */
--press-scale: 0.985;     /* 缩放下限，禁止更小 */
--press-sink: 0.8px;      /* 轻微下沉 */
--press-tilt: 0.25deg;    /* 微倾斜 */
--hover-lift: -1px;       /* 悬停轻抬 */
```

变换公式（交互薄片唯一变换来源）：

```css
transform:
  translate3d(0, calc(var(--hover-lift) * var(--hover) + var(--press-sink) * var(--press)), 0)
  scale(calc(1 - (1 - var(--press-scale)) * var(--press) + 0.006 * var(--hover)))
  rotate(calc(var(--press-tilt) * var(--press)));
```

因为 `--press` 由物理引擎逐帧写入，变换与颜色都不设 `transition`（否则会二次插值产生拖影）。释放由同一弹簧回弹，`restDelta < 0.001` 时停止 rAF，不过冲、不弹跳。

### 指针光晕

`src/scripts/acrylic.ts` 在 `document` 上事件委托 `pointermove`（rAF 节流）：命中 `[data-acrylic]` 时写入相对坐标 `--mx/--my` 与 `--glow: 1`，`pointerleave` 时 `--glow: 0`。光晕参数：

```css
--glow-size: 180px;
--glow-tint: color-mix(in srgb, var(--color-primary) 18%, transparent);
--glow-blur-size: 46%;  /* 径向渐变透明边界 */
```

光晕只出现在薄片内部（`overflow: clip` + `border-radius: inherit`），不改变布局、不改变填充色，仅在指针附近把薄片“点亮”。触屏设备与 `prefers-reduced-motion` 下关闭。

### 交互状态机

| 状态 | 触发 | 视觉 | 写入 |
|---|---|---|---|
| rest | 默认 | 半透明薄片 + 边缘光 + 极淡环境影 | `--press:0 --glow:0 --hover:0` |
| hover | pointerenter | 轻抬 1px、边缘更亮、光晕跟随、折射略亮 | `--hover:1 --glow:1 --mx/--my` |
| press | pointerdown | 缩小 1.5%、下沉 0.8px、倾斜 0.25deg、透色向基底偏移 | `--press: 0→1`（弹簧） |
| hold | 持续按住 | 保持在按压值，颜色随停留微调（≤2%） | 弹簧稳定在 1 |
| release | pointerup/cancel/leave | 弹簧回弹到 0，无过冲 | `--press: 1→0`（弹簧） |
| focus-visible | Tab | 2px 主色外环 + 2px 偏移，薄片本身不变形 | CSS |
| current | 当前路由/页 | 主色 12% 填充 + 上缘高光增强 + 文字主色 | CSS |
| disabled | 不适用（无此需求） | — | — |

### 导航收拢

- 顶部（`scrollY < 24`）：导航薄片完全透明、无模糊、无边缘，内容从下方平铺穿过（L1 直接压在 L0 上）。
- 下滑（`scrollY ≥ 24`）：220ms 内收拢为居中圆角亚克力板：左右内缩 12px、`max-width: 60rem`、圆角 22px、填充透明度 = `theme.titleBar.opacity`、模糊 = `theme.titleBar.blur`、边缘光出现、整体下移 10px。
- 上滑回顶：反向恢复为透明平铺。
- 只对填充层做透明度/圆角/尺寸过渡；`backdrop-filter` 本身不参与过渡（避免掉帧），由伪元素与透明度配合。

---

## 6. 组件规格

### 6.1 导航（L3）
- 高度 56–64px，条目触控目标 ≥ 44px；当前项：主色 12% 填充 + 主色文字。
- 下拉触发与“更多”触发是同一组件的两个独立实例，互不影响。
- 下拉面板：L3 薄片，圆角 14px，内边距 8px，条目高 40px，出现动效：透明度 0→1、位移 4px→0、缩放 0.985→1，160ms。
- 导航收拢态见 §5。

### 6.2 卡片（L2）
- 内边距 20–24px，圆角 18px，卡片间距 20px；封面裁切框固定比例（通用卡 16/10、横向编辑卡 4/3），图片外缘不做圆角与描边，由裁切框负责，只在内缘加 1px 内高光。
- hover：轻抬 + 光晕 + 边缘变亮；press：缩到 0.985 并透色；release 弹簧。
- 卡片内文字保持 L1 扁平排版，不加模糊。

### 6.2.1 文章首图（cover）与列表封面

- frontmatter 字段：`cover`（首图，同时作为列表封面；`public/` 路径或绝对 URL 均可）、`coverAlt?`（无障碍描述，缺省用文章标题）、`coverFit?`（单篇覆盖全局缩放方式）。
- 全局默认在 `siteConfig.posts.cover`：`fit: 'cover' | 'contain' | 'fill'`、`position: 'center' | 'top' | 'bottom'`、`effect: 'parallax' | 'zoom' | 'none'`（默认 `cover / center / zoom`；`parallax` 需显式开启，移动端与 reduced-motion 下自动退回静止）。
- `parallax`（默认）：图片在裁切框内随指针反向位移，最大 8px；使用共享引擎写入的归一化坐标 `--px/--py`（-0.5..0.5），图片基准 `scale(1.06)` 预留位移余量，过渡 200ms `--ease-out`。`zoom`：悬停放大至 1.03。`none`：静止。三者都只作用于图片，薄片本体不变形。
- 文章页首图：满容器宽、`aspect-ratio: 16/9`、同样的 fit/position，但**不启用视差**，圆角 18px + 1px 内高光。
- 无 cover 时：裁切框用 token 渐变 + 极淡环境光占位，不显示破图 icon。
- `prefers-reduced-motion` 下关闭所有封面效果，只保留静态裁切；`coverAlt` 缺失时 alt 回退为文章标题。

### 6.3 按钮（L2）
- 最小尺寸 44×44px，内边距 18px，圆角 13px；主按钮：填充 = 主色 16% + 薄片；次按钮：纯薄片 + 细边。
- 状态完全遵循 §5 状态机；CTA 按钮悬停时折射略增强（≤+4%）。

### 6.4 标签/胶囊（L2，轻）
- 高 28–32px，圆角 pill，填充透明度 = 薄片 × 0.75，文字 `--color-text-soft`；hover 仅点亮，不放大。

### 6.5 分页（L2）
- 44×44px 薄片方块，圆角 12px；当前页：主色 12% + 主色文字；左右箭头与页码同规格。

### 6.6 移动抽屉（L3）
- 全高薄片，模糊 18px，右侧圆角 22px，底部遮罩 `color-mix(in srgb, var(--color-bg) 46%, transparent)`，不用厚阴影。
- 入场 220ms：位移 12px→0 + 透明度 0→1；关闭反向；body 滚动锁定；Esc 关闭；焦点圈定。

### 6.7 Hero（透明媒体窗口，最大展示）

**换图只改一处**：`siteConfig.hero.media.src`（视频再配 `poster`）；图片/视频/GIF 文件放 `public/` 内或直接写绝对 URL，不需要改任何组件。

Hero 是整页的 L0 窗口，职责是**把媒体尽量完整地展示出来**，不是盖一层暗板。任何压暗都必须是局部的、渐变的、为文字服务的。

**媒体层**
- 配置 `hero.media = { type: 'image' | 'video', src, poster? }`：
  - `image`：渲染 `<img>`，静态图与 GIF 都走这条（GIF 原生循环，不额外处理）。
  - `video`：渲染 `<video autoplay muted loop playsinline preload="metadata" poster>`，`aria-hidden`、`tabindex="-1"`、无控制条、`disablepictureinpicture`；`poster` 作为首帧并兼作低带宽/降级画面。
  - `poster` 同时用于 `prefers-reduced-motion: reduce`：命中时不播放视频，直接显示 poster（无脚本也能保证首帧可读；有脚本时同样处理并把视频 `pause()`）。
- 媒体铺满整屏（`position: absolute; inset: 0; object-fit: cover; object-position: center`），**不做 blur、不做 scale 动画、不做 Ken Burns**；整幅压暗只允许极轻的环境层（见下），上限 0.2。
- 媒体层之上只有：文字区、CTA、以及为可读性服务的极轻蒙层。媒体本身不参与任何薄片材质。

**可读性层次（允许“一点点”，但不许糊成灰板）**
1. 环境统一层（ambient）：全幅极轻压暗 `background: var(--hero-ambient-color)`（默认纯黑）+ `opacity: hero.overlay.ambient`（**默认 0.12，上限 0.2**）。作用只是把素材亮度/色调与页面统一，不能压到看不清细节。
2. 底部渐变压暗：`linear-gradient(to top, var(--color-bg) 0%, color-mix(in srgb, var(--color-bg) 72%, transparent) 18%, transparent 58%)`，高度 ≤ 58%；最深处不透明度取 `hero.overlay.strength`（默认 0.55）。`scrim: 'none'` 时移除本层（ambient 仍在，除非 ambient 也是 0）。
3. 四周暗角：`hero.overlay.vignette`（默认 0.25），仅压四个角，避免中央发灰。
4. 文字阴影：`0 1px 2px rgba(0,0,0,.45), 0 12px 40px rgba(0,0,0,.4)`，跟随明暗主题取 token，不做文字底板。

允许的“一点点” = ambient 0.08–0.2 + 底部渐变 + 暗角；禁止的是把媒体整幅压成灰板：ambient > 0.2、彩色蒙层、blur、多层不透明度叠加。

**文字编排（避免挡住媒体主体）**
- 内容锚定左下（桌面 `max-width: 42ch`，距底部 72–96px），标题、副标题、CTA 依次排列；上半屏只保留 ambient，不额外压暗。
- 移动端：内容锚定底部，底部渐变升高到 62%，标题字号 clamp，CTA 44px 触控目标。
- 标题区域允许极淡的径向局部压暗（≤ 12%）辅助对比，但不得形成可见色块。

**配置**
```ts
hero: {
  media: { type: 'image' | 'video', src: string, poster?: string },
  overlay: {
    ambient: number,   // 0..1 全幅极轻压暗，默认 0.12（建议上限 0.2，0 = 不加）
    scrim: 'bottom' | 'none',
    strength: number,  // 底部渐变最深处，默认 0.55
    vignette: number,  // 四周暗角，默认 0.25
  },
}
```
- `ambient: 0` 且 `scrim: 'none'` 才是完全透明（此时对比度由使用方自行保证）。
- 无媒体（空字符串）时才退回基底渐变 + 极淡环境光。

**视频性能**
- `preload="metadata"`；只在 Hero 可见时播放（IntersectionObserver，不可见即 `pause()`）；`prefers-reduced-motion` 时用 poster 替代视频节点。视频不参与 `backdrop-filter`，不叠薄片材质。

### 6.8 文章正文与 TOC（L1）
- 正文最大宽度 68ch；标题层级清晰；代码块扁平 + 1px 线；表格细线。
- TOC 扁平：左侧细线，当前项主色 + 2px 标记；移动端 `<details>` 折叠；不做薄片。

### 6.9 头像与社交
- 头像 72px 圆形，外缘 1px 高光内环，无投影；换头像只改 `siteConfig.site.author.avatar` 一行（`public/images/` 内路径或绝对 URL），封面/头像都放 `public/` 便于替换。
- 社交链接为轻薄片胶囊（高度 36px），仅点亮反馈。

### 6.10 页脚与评论容器
- 页脚 L1 扁平，`--color-line` 分隔。
- 评论启用时用一块 L2 薄片承载 provider 容器；关闭时零节点、零脚本（与注入系统一致）。

---

## 7. 无障碍与降级

- `focus-visible`：2px 主色环 + 2px offset，必须在任何薄片上都可见。
- `prefers-reduced-motion`：禁用光晕与弹簧，`--press` 直接置 0/1，过渡降为 ~1ms；仍保留颜色与边框状态。
- `prefers-reduced-transparency`：薄片填充改为接近不透明（alpha ≥ 0.94），移除 `backdrop-filter`。
- 不支持 `backdrop-filter`：用更实的填充 + 边缘光兜底，不得出现纯透明不可读文字。
- 触摸设备：无 hover 光晕；`pointerdown` 触发按压反馈；目标尺寸全部 ≥ 44px。
- 对比度：正文/按钮文字 ≥ 4.5:1（合成后）；大标题 ≥ 3:1。

---

## 8. 验收要点（QA 依据）

1. 页面存在 L0 基底、L1 扁平内容、L2/L3 薄片三类层，正文区域无 `backdrop-filter`。
2. 全部薄片悬停有光晕 + 轻抬；按压有缩小 + 下沉 + 倾斜 + 透色偏移；释放无过冲。
3. 任意薄片颜色、圆角、时长、缓动均来自 token，源码无硬编码色值/时长。
4. 导航顶部完全透明，下滑后收拢为居中圆角薄片，上滑恢复。
5. 明暗两套底色下薄片都有边缘光、层次可辨、底层色彩可感知。
6. 移动端 390×844 下无薄片贴边、无溢出、触控目标 ≥44px。
7. `prefers-reduced-motion` 与 `prefers-reduced-transparency` 生效。
8. 卡片/标签/按钮/下拉/抽屉/分页规格与 §6 一致。
9. Hero 三种媒体（图片 / 视频 / GIF）均可配置并真实渲染；媒体不模糊、不缩放，上半屏只保留 ≤0.2 的极轻 ambient 压暗且媒体细节仍清晰；视频静音循环且仅在可见时播放，`prefers-reduced-motion` 下退化为 poster；文字在亮色与暗色素材上都满足对比度。

---

## 9. 反模式（命中即不通过）

- 重阴影玻璃拟物、拟物高光、厚度感强调。
- 控件软塌、果冻回弹、圆角随按压变形。
- 厚磨砂糊屏、全站毛玻璃导致视觉噪点。
- 多层彩色叠加、饱和度失控、失去精细调色。
- 动画炫技（旋转、流动、长时长、overshoot）。
- 缩放过量（低于 0.98 或高于 1.02）。
- 颜色跳变（未经 `--press` 连续混合的瞬时换色）。
- 用传统阴影补立体感。

---

## 10. 全局设计优化（v2）：排版、节奏、编排与细节

这一节把系统从“能用的薄片组件”提升为**有编辑气质、有节奏、经得起细看**的博客。所有数值仍是 token，禁止组件内硬编码。

### 10.1 排版系统（无 webfont 依赖）

字体使用系统栈，不加载外部字体（离线可用、无隐私与闪烁问题）；用户可在 `tokens.css` 换栈。

```css
--font-sans: 'Inter var', 'Inter', 'SF Pro Text', -apple-system, 'Segoe UI',
             'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Source Code Pro',
             ui-monospace, Consolas, monospace;

/* 字号阶梯：全部 clamp，随视口平滑缩放 */
--text-display: clamp(2.75rem, 7.2vw, 6.25rem);  /* Hero 主标题 */
--text-h1: clamp(1.9rem, 3.4vw, 3rem);           /* 文章标题 */
--text-h2: clamp(1.45rem, 2.2vw, 1.9rem);        /* 区块标题 */
--text-h3: clamp(1.15rem, 1.5vw, 1.35rem);       /* 卡片区/侧栏 */
--text-body: clamp(1rem, 0.45vw + 0.9rem, 1.0625rem);
--text-sm: 0.875rem;
--text-xs: 0.75rem;
--text-meta: 0.6875rem;                          /* 11px，只配 mono + 大写 */

--leading-display: 0.98;
--leading-tight: 1.12;
--leading-body: 1.8;                             /* CJK 友好 */
--leading-relaxed: 1.72;

--tracking-display: -0.035em;
--tracking-tight: -0.02em;
--tracking-meta: 0.18em;
```

排版规则（写入 `global.css`，优先级高于组件局部样式）：

- 大标题：`letter-spacing: var(--tracking-display)`、`text-wrap: balance`、字重 500–560（不用 700，避免沉闷）。
- 段落：`text-wrap: pretty`、行高 1.8、最大 68ch；中文标点不换行放在行首（`line-break: strict`）。
- 元信息（日期、分类、阅读时长、序号）：`font-mono` + `text-xs/meta` + 大写 + `letter-spacing: var(--tracking-meta)` + `font-variant-numeric: tabular-nums`。
- 正文链接：1px 下划线，`text-underline-offset: 0.28em`，下划线颜色 = 主色 40%，hover 变主色 100%。
- 禁止：合成粗体（`font-synthesis: none`）、居中堆叠大标题、渐变文字、emoji 装饰。

### 10.2 版式节奏与页面构成

```css
--layout-max: 70rem;
--gutter: clamp(20px, 4vw, 44px);
--space-section: clamp(4rem, 9vw, 7.5rem);
--space-block: clamp(1.75rem, 3vw, 2.75rem);
--hairline: color-mix(in srgb, var(--color-text) 10%, transparent);
```

- 全站导航 `position: fixed`，高 `64px`（暴露为 `--nav-height`）：Hero 从视口顶部起算；**Hero 之外的任何页面/区块容器顶部留白 ≥ `var(--nav-height)`**。基础层已在 `html` 上设置 `scroll-padding-top: var(--nav-height)`，模板不要自己再加重复 offset。

**共享版式组件**（t4 实现，供首页与页面模板复用）：

- `SectionHeader.astro`：`[01]` mono 序号（muted）+ 标题 + 右侧可选链接（mono、带箭头）；标题与右侧之间用 1px 发丝线（`--hairline`）填满。
- `MetaLabel.astro`：统一的 mono 元信息标签。
- `Rule.astro`：发丝线分隔，只用于区块之间，不用于卡片内部。

**Hero 构成**（自上而下，左对齐，全部在左下角）：

1. kicker：站点名大写 + 发丝短横线（mono 11px，`opacity .7`）。
2. display 标题：`hero.title`，`clamp(2.75rem, 7.2vw, 6.25rem)`，行高 0.98，最多两行。
3. 副标题：`hero.subtitle`，`max-width: 30ch`，`--color-on-overlay` 80%。
4. CTA 行：主按钮（薄片）+ 次级文字链接（mono、箭头）。
5. 右下：滚动提示 `SCROLL`（mono 10px）+ 1px 竖线呼吸动效；移动端隐藏。
6. 左下留白：距容器左缘、底部 72–96px 对齐；文字块整体宽度不超过 60%。

**首页信息流（编辑式列表，不是三列卡片墙）**

- 桌面：主列 8 栏，列表纵向排列，卡片为“横向编辑卡”——封面占 38%（`aspect-ratio: 4/3`，右缘 1px 内高光），内容占 62%；无封面时内容满宽。移动端退回纵向堆叠。
- 卡片内部顺序：mono 元信息行（日期 · 分类 · 阅读时长）→ 标题（`--text-h3`，最多 2 行）→ 摘要（2 行，`--color-text-soft`）→ 标签行（≤3 个）。
- 卡片间距 20px；首篇可加 `featured` 视觉差异（封面更大、标题升到 `--text-h2`），但不得破坏节奏。
- 侧栏：3 个模块薄片——① 博主（头像 64px + 昵称 + 简介 + 社交胶囊）② Topics（标签胶囊 + 计数，数据来自文章）③ Elsewhere（社交列表，mono 标签）。模块间距 20px。
- 分页：居中，44px 薄片方块 + mono 页码；当前页主色 12%。

**页脚**（L1 扁平，t4 实现）：两栏——左侧品牌 + 一句话 tagline（`--color-text-muted`）；右侧两列导航（站点页 + 元信息）。底行：mono 版权 + 回到顶部按钮（轻薄片，44px）。

**文章页**（t5 实现）

- 文章头：mono 元信息行 → `--text-h1` 标题（`text-wrap: balance`）→ 标签行；封面图放在标题下方、满容器宽度、16/9，圆角 18px，1px 内高光。
- 正文：`--prose-max-width`（46rem）居中；TOC 在宽屏右侧 sticky 列（扁平、发丝线、当前项主色 + 2px 标记）。
- 文末：上一篇/下一篇为两张横向薄片卡（mono 方向标签 + 标题），间距 16px。

**页面模板视觉**（t7 实现，全部复用 `SectionHeader`）

- 关于：正文 prose + 顶部 section header；可含头像/简介小卡。
- 友链：两列薄片卡（头像 40px + 名称 + 描述 + 域名 mono），hover 点亮，间距 16px。
- 文章列表：与首页同款编辑卡列表（不重复实现，复用）。
- 分类/标签：薄片网格（分类卡含计数；标签云胶囊按数量分三档尺寸/透明度，仅用 token）。
- 归档：左侧年份 mono 列 + 发丝竖线，右侧按月份分组的条目（标题 + 日期），不用卡片。
- 404：超大字重 display 数字（`--text-display`，`opacity .12`）作背景，前景短文案 + 返回首页薄片按钮。

### 10.3 入场与滚动编排

```css
--enter-duration: 620ms;
--enter-distance: 16px;
--enter-stagger: 70ms;
--reveal-duration: 480ms;
--reveal-distance: 18px;
```

- `[data-enter]`：首屏一次性入场（透明度 0→1、位移 16px→0），延迟 = `--enter-i * 70ms`；Hero 只有文字与 CTA 入场，媒体不动；最多 6 个元素参与。
- `[data-reveal]`：信息流与页面模板的滚动显现（IntersectionObserver，`threshold .15`，只触发一次），延迟 = 组内序号 * 40ms，距底 18px；一次最多动 6 个，避免整屏集体滑动。
- 导航、薄片按压、下拉、抽屉沿用 §5。
- 主题切换：只过渡 `background-color`/`border-color`/`color`，180–220ms；不做过场遮罩。
- 滚动提示竖线：3.2s 循环的 1px 高度呼吸（`opacity .3↔.8`），`prefers-reduced-motion` 下静止。
- 全部动画在 `prefers-reduced-motion: reduce` 下取消，只保留最终态。

实现位置：`src/scripts/reveal.ts`（事件委托 + IO，rAF 节流；与 `acrylic.ts` 并列，由 BaseLayout 引入）。

### 10.4 细节清单（必须实现）

- `::selection`：主色 24% 背景。
- 滚动条：10px，thumb `--color-text-muted` 30%，hover 45%；轨道透明。
- `:focus-visible`：2px 主色 + 2px offset；所有薄片与链接一致。
- 发丝线：只出现在区块分隔与卡片封面边缘，不做三线表格式边框。
- 引用块：左侧 2px 主色 32% 竖线 + `--color-text-soft`，无背景块。
- 代码块：`--color-code-bg` 填充 + 1px `--hairline`，圆角 12px，mono 13px；行内代码 0.9em、padding 0.15em 0.35em、圆角 4px。
- 图片与图注：图片圆角 12px + 1px 内高光；图注 mono 11px、居中、`--color-text-muted`。
- 表格：仅横向发丝线，表头 mono 11px 大写。
- 空状态：mono 文案 + 返回链接，不放大插画。
- skip link：获得焦点时出现在左上角，薄片样式。

### 10.5 质量红线（“AI 默认感”反例）

出现以下任一即视为设计未达标：

- 居中排版的主视觉 + 渐变大标题 + 居中副标题堆叠。
- 三列等宽圆角卡片墙 + 同质图标 + 大圆角+大阴影的“万能卡片”。
- 蓝紫渐变按钮、发光描边、emoji 当图标。
- 字号只有两级、间距只有一两档、层级靠加粗而非字号/字距/留白。
- 整页同一种模糊、同一种圆角、同一种透明度（失去空间层）。
- 满屏动画或滚动劫持。

---

## 11. 路由与搜索契约（v2 追加）

### 11.1 分类 / 标签 / 归档（必须是可用功能，不是占位）

- 路由：
  - `/categories/` 分类总览：薄片网格（名称 + 计数），点击进入单分类。
  - `/categories/[category]/` 单分类文章列表（复用 PostCard）。
  - `/tags/` 标签云（按数量分三档尺寸/透明度）+ 分组文章列表。
  - `/tags/[tag]/` 单标签文章列表（复用 PostCard）。
  - `/archives/` 时间轴：年份 mono 轨道 + 月份分组条目（标题 + 日期）。
- slug 规则：统一调用 `src/lib/taxonomy.ts` 的 `toTaxonomySlug(name)`（NFKC → trim → 小写 → 空白转 `-` → 去掉 `/ ? # % \` 与首尾点；保留中文；空结果回退 `item`），链接用 `toTaxonomyPath(kind, name)`。链接与路由参数必须同源，禁止各写各的。
- 文章页与卡片的标签/分类**可点击**，指向对应详情路由；`getStaticPaths` 只产出真实存在的分类/标签，因此不会 404。
- 数据一律来自 `src/lib/blog.ts`（`getAllTags` / `getAllCategories` / `getPostsByTag` / `getPostsByCategory` / `getArchiveGroups`），页面层不得重复 `getCollection`。
- 空状态：无分类/标签时显示 mono 说明，不渲染空网格；无文章的分组不生成路由。

### 11.2 站内搜索

- 索引：构建期静态端点 `/search-index.json`（Astro endpoint），字段 `url, title, description, tags, category, date, headings`（标题/小标题为纯文本）；只为已发布文章生成。
- 入口：导航栏搜索按钮（≥44px，`aria-label="搜索"`）+ 快捷键 `Ctrl/Cmd+K` 与 `/`；移动端抽屉内也提供入口。
- UI：L3 亚克力薄片对话框（桌面居中宽 640px；移动端底部升起全宽），输入框 + 结果列表（最多 12 条）+ 加载 / 空 / 无结果状态；结果项显示标题、日期、分类与命中片段。
- 无障碍：`role="dialog" aria-modal="true"`、焦点圈定、Esc 关闭并还焦、输入框 combobox + listbox、↑↓ 选择、Enter 打开、`aria-selected`、打开时锁定 body 滚动。
- 搜索行为：查询做小写 + NFKC 归一化，按空白分词；中文支持子串匹配；评分 title 5 / tags 3 / headings 2 / description 1，多词 AND；120ms 防抖；不做搜索历史持久化。
- 实现约束：不引入第三方搜索依赖；索引在首次打开对话框时懒加载并缓存；索引请求失败显示可重试错误；高亮用纯文本分段，禁止 `innerHTML`。

---

## 12. 动效总表（所有状态转换都必须有动画）

原则：**丰富 ≠ 夸张**。只用位移、透明度、尺寸、颜色与裁剪过渡；不做旋转特技、不做过冲弹跳；弹簧近临界阻尼（ζ≈0.94）；`prefers-reduced-motion` 下全部直接到终态。状态变化必须"看得见过程"，不允许瞬变（焦点环、输入光标除外）。

时间尺：

```css
--motion-1: 120ms; /* 状态色、焦点环、选中项 */
--motion-2: 160ms; /* hover、微调、图标交叉 */
--motion-3: 200ms; /* 展开/收起、进度 */
--motion-4: 240ms; /* 面板、抽屉、对话框 */
--motion-5: 280ms; /* 导航滑入、页面过渡 */
--motion-enter: 560ms; /* 首屏编排 */
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
```

| 状态转换 | 动效 | 时长 |
|---|---|---|
| 主题切换 | 背景/文字/边框/薄片颜色过渡；日/月图标交叉淡入 + 轻微旋转 | 220ms / 图标 240ms |
| 导航：Hero 内透明条 → 浮动圆角条 | `translateY(-16px → 10px)` + 透明度 0→1；反向滑出 | 220ms / 200ms |
| 导航项激活 | 背景胶囊展开 + 文字色 | 160ms |
| 下拉打开 / 关闭 | 透明度 + `translateY(-6 → 0)` + `scale(.98 → 1)` / 反向 | 180ms / 140ms |
| 「更多」内分组展开 | `grid-template-rows: 0fr → 1fr` + chevron 旋转 | 200ms / 160ms |
| 抽屉打开 / 关闭 | 面板 `translateX(100% → 0)` + 遮罩淡入 / 反向 | 260ms / 200ms |
| 卡片/按钮 hover | `translateY(-1px)` + `scale(1.004)` + 填充透明度 −6% + 边缘光提亮；离开反向 | 180ms / 200ms |
| 按压 / 释放 | `--press` 弹簧（scale .99、sink .6px、透色混底）；无倾斜 | 120–200ms / 200–240ms |
| 焦点环 | `box-shadow` 淡入 | 120ms |
| 标签 hover | 填充与边缘亮度 | 140ms |
| 分页当前页 | 填充胶囊展开 | 160ms |
| 搜索对话框打开/关闭 | 遮罩淡入 + 面板 `translateY(8 → 0)`、`scale(.98 → 1)` / 反向 | 220ms / 160ms |
| 搜索结果出现 | 逐项淡入 + 4px 位移，24ms 交错；选中项高亮 | 160ms / 120ms |
| TOC 当前项 | 标记 `translateY` 滑动 + 颜色；移动端展开 | 200ms / 160ms |
| 标题锚点 | 透明度 0→1 | 140ms |
| 复制成功 | 图标/文案交叉切换 | 160ms |
| 灯箱打开/关闭 | 遮罩淡入 + 图 `scale(.96 → 1)` / 反向 | 220ms / 180ms |
| 正文图片加载 | 透明度 0→1（不做模糊放大） | 220ms |
| 阅读进度 | `width` 由 rAF 平滑更新（不加 transition） | 连续 |
| 回到顶部按钮 | 淡入 + 8px 位移 | 180ms |
| 滚动显现 | 透明度 + 18px 位移，组内 40ms 交错 | 480ms |
| 首屏编排 | 透明度 + 16px 位移，70ms 交错，最多 6 个 | 620ms |
| 页面切换（跨文档） | CSS `@view-transition { navigation: auto }`：旧页淡出、新页淡入 + 8px 位移；不支持的浏览器直接切换 | 120ms / 260ms |
| 锚点滚动 | `scroll-behavior: smooth`（reduced-motion 关闭） | 浏览器默认 |
| 评论挂载 | 容器淡入 | 200ms |

实现约束：

- 所有过渡必须引用时间尺 token，不允许组件内写裸 `0.3s`。
- 只对 `transform`/`opacity`/`color`/`background-color`/`box-shadow` 做过渡；不针对 `width/height` 做动画（分组展开用 grid-rows，进度条用 rAF）。
- `prefers-reduced-motion: reduce` 下：`--motion-*` 收敛到 1ms、禁用 view transition、禁用平滑滚动与光晕。
- 触摸设备：无 hover 过渡；按压仍走弹簧。

---

## 13. 磁力场（Magnetic Field）

所有动画都要能读出"磁性"：**控件中心有一块磁铁，指针越靠近中心，吸引力按平方增强；边缘处力道最弱**。磁力是"刚体被拉近/被吸回"的位移与加速度，不是软体形变。

### 数值模型

```text
d = clamp(hypot(px, py), 0, 1)   // 指针相对薄片半宽/半高的归一化偏移
p = 1 - d                        // 接近程度：中心 1，边缘 0
F = p²                           // 磁力：随接近程度平方增长
```

- 引擎写入：`--px` / `--py`（-1..1，指针相对偏移）、`--magnet`（F，0..1）。旧 `--glow` 在卡片/按钮上停用。
- 位移（刚体平移，不做非均匀缩放）：
  `translate3d(calc(var(--px) * var(--magnet-strength) * var(--magnet)), …)`
  控件 `--magnet-strength: 4px`，卡片 6px；按下时再乘 `(1 - var(--press))`——手指按下等于把薄片吸向磁铁中心。
- 缩放：`1 + 0.006 × F`；倾斜：`--px × 0.25deg × F`（仅 ≥1024px 且非 reduced-motion，触屏禁用）。
- 边缘光：`opacity = 0.55 + 0.45 × F`（边缘弱、中心强，替代光晕）。
- 释放：弹簧 `k=520, c=43`（近临界，无过冲）回位；颜色/边框归位使用**磁力缓动** `--ease-magnet: cubic-bezier(0.55, 0, 0.85, 0.2)`（加速收束，终点干脆）。
- 面板（下拉、抽屉、对话框）不参与磁力位移，只保留边缘光与淡入/位移，避免大面积晃动。

### 适用范围

- 启用磁力：按钮、卡片、导航项、分页、标签胶囊、社交胶囊、图标按钮——所有 ≥44px 的交互目标。
- 不启用：正文链接、TOC 条目、元信息文字、表单外的纯文本控件（小目标磁力会抖）。
- 触摸设备：无磁力、无倾斜、无 hover；按压弹簧保留。
- `prefers-reduced-motion`：磁力归零，直接终态。

### 与全局动效的关系

- "进入 / 展开 / 出现"：`--ease-out`（自然减速接近）。
- "离开 / 关闭 / 收起 / 释放"：`--ease-magnet`（磁力加速收束）。
- 所有动画都必须引用 §12 的时间尺 token；磁力只改变速度曲线与位移来源，不新增时长档位。

### 13.4 磁力层级：原子控件、容器与颜色传播（防止穿帮与误伤易用性）

控件分三类，磁力强度与传播方式不同；同一时刻**只有一个磁力枢轴**（指针命中的最内层可交互元素），父级不跟随倾斜。

| 层级 | 例子 | 几何响应 | 颜色响应 |
|---|---|---|---|
| 原子控件 | 按钮、标签、分页、图标按钮、搜索条目 | 整体作为**一个刚体**变换（外壳+文字+图标一起），不单独动子元素 | 自身 fill/edge/文字色 |
| 容器面板 | 导航浮动条、卡片、下拉、抽屉、对话框 | **不倾斜**；最多 0.2–0.5px 跟随平移或完全静止 | 填充/边缘随自身 hover；子控件激活时整体加 2% 反射色 |
| 页面区块 | Hero、信息流、页脚 | 无磁力 | 无 |

1. **原子控件整体动**：transform 只加在控件根元素，文字/图标作为子内容随体运动；禁止给文字、图标、内部 span 单独加 transform 或过渡位移。图标只允许颜色/透明度过渡。
2. **容器不倾斜**：导航栏、卡片、下拉等承载多个控件的表面不参与倾斜，避免整块晃动让子控件命中区漂移、边界闪烁。
3. **衰减**：容器内原子控件仍可磁力，但按层衰减——导航条目 ×0.5、卡片内按钮 ×0.6、对话框内控件 ×0.5、第三层 ×0.4；容器自身只保留颜色与边缘光响应。
4. **颜色传播**：母控件填充/透明度/按压变化时，子控件"坐在母面上"，子背景保持透明以露出母面颜色；子控件自身 hover/press 只改自己的 fill/edge/文字色，不改变母控件几何。母控件按压下沉时子随父下沉，但子不再叠加自身倾斜。
5. **单枢轴**：事件委托只把磁力写到命中的最内层 `[data-acrylic]`；父容器通过 `:has([data-acrylic]:hover)` 仅获得极淡反射色，不获得 transform。
6. **防穿帮**：带 transform 的容器内子层禁止 `backdrop-filter`；原子控件内文字不做 `scale`；transform 值量化到 0.05° / 0.1px；`will-change: transform` 只在激活项添加、离开移除。
7. **易用性红线**：hover 引起的命中区漂移 ≤1px（原子控件），容器为 0；按下位置必须仍落在控件内；文字不得因动画短暂模糊影响阅读。若磁力影响点击/阅读，直接关闭该控件磁力——功能优先于观感。

8. **`will-change` 激活定义**：引擎全局维护一个 `activeSheet`——指针命中的**最内层** `[data-acrylic]`，同一时刻至多一个。仅它 inline 添加 `will-change: transform`；切换到另一张时先移除旧值，再写新的；`pointerup`、`pointerleave`、`pointercancel`、窗口失焦、页面隐藏、滚动中都立即移除。滚动场景（指针不动、列表在滚）由 scroll 监听处理：滚动期间清空激活（0 个 will-change），滚动停止 120ms 后用 `elementFromPoint` 重新解析，最多恢复 1 个；按下时用 `setPointerCapture` 维持唯一激活，不随滚动漂移。容器永不激活。

标记约定：`data-acrylic`（参与磁力）、`data-magnet="card"`（卡片）、`data-magnet-depth="2|3"`（衰减）、`data-acrylic-surface`（仅颜色/边缘，无 transform）。


### 13.1 修订：悬浮板 + 中心支点模型（以此为准，取代 §13 的平移公式）

控件不是"整块平移到指针"，而是一块**悬在基底上方的刚性薄板**：中心是磁铁兼支点，边缘是自由端。指针落在板面某处时产生局部下压，板绕中心支点朝指针方向倾斜——**指针一侧边缘下移最多，中心几乎不动（只轻微整体下沉），对侧边缘轻微上抬**。这是刚体旋转，不是软体曲面变形。

- 倾斜量：`tilt = maxTilt × F × 轴向偏移`，`F = (1 - d)²`；hover `maxTilt = 2.2deg`（卡片 1.6deg），press 倍率 `×1.4` 并整体再下沉 `0.6px`；`transform-origin: center`。
- 透视：元素自身 `perspective(800px)` + `rotateX/rotateY`，倾斜时近端边缘视觉放大、圆角轮廓产生透视变化——**"边缘形状改变"由此产生**，不改 `border-radius`、不做缩放变形。
- 局部透色（连续场近似）：板面越接近基底，透出的底色越多。沿指针方向渲染线性渐变：`--magnet-angle`（JS 写入）+  dipped 侧基底色叠加 `opacity = 0.12 × F`，抬起侧叠加高光渐变；同时整体填充透明度随 F 再降一档（更剔透）。形成"边缘局部变色 + 控件整体变色"同时发生。
- 为什么不做离散点采样：DOM 主题逐点重采样需要 canvas/WebGL 或大量节点，长列表性能不可控；用解析式线性/径向渐变等价近似连续高度场，视觉一致且稳定 60fps。
- 指针离开：板面由弹簧回正（k=520, c=43，无过冲），颜色/边缘光归位用 `--ease-magnet`；press 释放走同一弹簧。
- 触摸设备：无 hover 倾斜（只有 scale + sink）；`prefers-reduced-motion` 无倾斜、无透视变化。
- 大面积面板（下拉、抽屉、对话框）不参与倾斜，只保留边缘光与进退场。

引擎契约：JS 只需写入 `--px/--py`（±1）、`--magnet`（F）、`--magnet-angle`（指针方位角）；倾斜、透视、局部透色全部在基元 CSS 里由这些变量表达，组件不得再写 transform。

### 13.2 支点响应的精确映射（回答"正中间 / 稍靠中间 / 边缘"）

区分三个量：**压力 P**（指针施力，越靠中心越强）、**力臂 L**（指针到中心的距离）、**回力系数 K**（被吸回中心的弹簧硬度，越靠中心越硬）。

```text
d = clamp(hypot(px, py), 0, 1)      // 力臂（中心 0，边缘 1）
P = 0.40 + 0.60 × (1 - d)           // 压力：中心 1.00，边缘 0.40（"边缘力道更小"）
tilt = maxTilt × P × d              // 倾斜：无臂则无倾斜
sink = 2.4px × P                    // 整体下沉：中心最强
transmit = clamp(tilt / maxTilt, 0, 1)  // 方向性透色强度，跟倾斜走
K = k × (1 + 3 × (1 - min(1, |x| / 2px))²)  // 越接近静止位置，回力越硬（平方逼近）
```

对应的观感：

- **按在正中间**：力臂为 0 → `tilt = 0`，板面**不倾斜**，四边等高；只有整体轻微下沉（约 0.6–2.4px 由压力控制）与**整体**透明度上升（更透亮），指针光斑居中，边缘光均匀。
- **按在中间稍微靠边**（约 15%–30% 半径）：力臂很小 → 倾斜仅 0.2°–0.5°，肉眼更接近"整体下沉 + 极轻微方向感"；局部透色渐变很淡；按住时压力升到 1，下沉加深、倾斜放大 ~1.4 倍。
- **按在 1/3–2/3 半径**：压力与力臂的乘积最大，磁力感最强——能看到明确的方向性下压与抬起，但不到边缘的极端透视。
- **按在外缘**：压力最小（0.40），但力臂最大 → 指针侧边缘下压最多（约 `0.4 × 2.4° ≈ 1°` 视觉倾斜，配合 `perspective(800px)` 的透视放大），对侧边缘轻微上抬；局部透色沿方向最强。
- **释放**：当位移收敛到 2px 以内，回力系数按平方增大到 4 倍 → 板面被"吸"回磁铁（中心），末端加速但阻尼 43 保证不过冲。
- 触屏与 reduced-motion：`tilt/transmit` 恒 0，只保留按压的 scale + sink。

引擎实际写入的变量（组件与 CSS 消费）：

```text
--magnet-tilt-x / --magnet-tilt-y   // 已计算好的倾斜角度（deg）
--magnet-sink                        // 已计算的整体下沉（px）
--magnet-transmit                    // 0..1 方向性透色强度
--magnet-angle                       // 渐变方向（deg）
--px / --py                          // ±1 归一化偏移（封面视差等复用）
```

### 13.3 Hover 与 Press 是两个独立状态（不可互相放大）

Hover 是"被磁力吸着看"，Press 是"被压到基座上"，两者视觉与物理都不同：

| 状态 | 触发 | 形态 | 颜色 |
|---|---|---|---|
| rest | 默认 | 悬浮在基底上方，无倾斜 | 基础透明度 |
| hover | 指针进入 | 磁力倾斜（§13.2），下沉仅 `0.4px × P`，**不缩放** | 方向性透色 + 整体略透 |
| press | pointerdown / hold | 磁力让位：倾斜被压平、均匀下沉、整体缩小 | 更透出底层、方向性趋均匀、提光减弱 |
| release | pointerup / leave | 弹簧回弹：仍在控件上则回到 hover，否则回 rest | 随回弹过渡 |

按压的具体映射（press ∈ 0..1，由独立弹簧驱动）：

```text
tilt_press      = tilt_hover × (1 - press)        // 压平，绝不放大
sink_press      = sink_hover + 1.2px × press      // 均匀下沉，与指针位置无关
scale_press     = 1 - 0.01 × press                // 仅 1%，不下陷软变形
alpha_press     = 0.08 × press                    // 整体更透（底层色上浮）
transmit_press  = transmit_hover × (1 - press)     // 压平后方向性趋均匀
edge_light      = (0.55 + 0.45 × (1 - transmit)) × (1 - 0.25 × press)
```

- 下压弹簧：`k=700, c=42`（快速压到位，约 120ms）；释放：`k=520, c=43`，颜色/边缘光用 `--ease-magnet`。
- 按压过程中指针移动：倾斜始终乘 `(1 - press)`；按到底时只更新透色方向并快速收敛为均匀态。
- 触屏只有 press（无 hover）：同样压平 + 下沉 + 缩小；`prefers-reduced-motion` 下取消所有位移与倾斜，仅保留颜色状态切换。
- 组件不得自行把 hover 样式拼接到 press 上（例如 `:active` 复用 magent 倾斜），press 只能由 `--press` 弹簧与上述映射表达。



