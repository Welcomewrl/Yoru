# 代码与协作规范（去 AI 痕迹）

目标：代码读起来像长期维护的项目，而不是一次生成的产物。规范可执行、可检查；新增文件按此写，改动优先遵守。

## 1. 配置分层

从宽到窄，低层只提供默认值，高层只覆盖需要变化的字段：

| 层 | 位置 | 职责 |
|---|---|---|
| 全局默认 | `src/config/site.config.ts` | 站点/导航/文章/渲染/评论/播放器/SEO/多语言的默认值 |
| 基础颜色 | `src/config/theme.config.ts` | 明暗背景、薄片底色与描边 |
| 界面文案 | `src/i18n/` | chrome 文案；缺 key 编译失败 |
| 页面覆盖 | `src/content/pages/<folder>/config.ts` | 标题/描述/模板/hero/nav |
| 文章覆盖 | 文章 frontmatter | 标题/日期/标签/封面/评论开关 |
| 组件入参 | `.astro` / `.tsx` props | 只接收已解析的数据，不读全局配置 |

- 组件不直接读 `siteConfig`，由页面/布局解析后传入；确需读取时只读一个字段，并在文件头说明。
- 不新增"魔法常量"：颜色、圆角、时长、间距必须来自 `src/styles/tokens.css`；布局与行为开关进配置。
- 新开关必须同时更新 `docs/customization.md` 与字段索引。

## 2. 源码规则

- 文件头一行：`// 相对路径 — 一句话说明`（`.astro` 放 `---` 后第一行，CSS 用 `/* */`）。
- 注释只写"是什么"，不写"为什么/改了什么"；禁止 `【修改点】`、`【修复】`、变更日志式注释。
- 连续注释不超过 10 行；模块说明留在 `docs/`。
- 禁止 `TODO`/`FIXME` 入库；待办进 issue 或文档。
- 禁止 emoji、作者标签、AI 标记、注释掉的代码。
- 函数单一职责，优先纯函数放 `src/lib/`；超过约 60 行考虑拆分。
- 命名直白：`getPublishedPosts` 而非 `fetchData`；避免无意义缩写（`nav`/`toc`/`cta` 等既有约定除外）。
- 保持现有风格：2 空格缩进、单引号、尾随逗号、文件末尾一个换行。

## 3. 内容与迁移

- 嵌套内容：`src/content/posts/<folder>/<slug>.md` → `/posts/<folder>/<slug>/`；首段目录命中 `i18n.languages` 时才当译文。
- 迁移脚本只读源站，写入新目录；不复制 `.git`、`node_modules`、主题、`_config*.yml`、`db.json`。
- 导入图片先压缩再入库（`migration/compress-images.py`）。

## 4. 验证与提交

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'
npm run check
npm run check:style
npm run build
```

- 提交信息用 Conventional Commits（`feat(nav): …`），一行说明改动目的。
- 不提交 `dist/`、`.astro/`、`.tmp/`、`node_modules/`。
- 每次改动至少跑 `npm run check`；影响构建时再跑 `npm run build`。

## 5. 评审清单

- [ ] 文件头符合格式，注释无变更日志语气
- [ ] 新行为有配置入口，或复用既有配置
- [ ] 颜色/圆角/时长来自 token
- [ ] 无 TODO/emoji/注释代码
- [ ] `npm run check:style` 通过
