# Yoru

<p>
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white" alt="Astro 7"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19"></a>
  <a href="https://unocss.dev"><img src="https://img.shields.io/badge/UnoCSS-66-333333?logo=unocss&logoColor=white" alt="UnoCSS"></a>
  <a href="https://commonmark.org"><img src="https://img.shields.io/badge/Markdown-supported-000000?logo=markdown&logoColor=white" alt="Markdown"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js 22+"></a>
  <a href="https://github.com/Welcomewrl/Yoru"><img src="https://img.shields.io/badge/status-unusable-red" alt="项目状态：不可用"></a>
  <a href="https://github.com/Welcomewrl/Yoru/blob/main/package.json"><img src="https://img.shields.io/badge/version-0.0.1-informational" alt="版本 0.0.1"></a>
</p>

这是一个正在开发的 Astro 主题。

框架 / 语言：[Astro 7](https://astro.build) + [TypeScript](https://www.typescriptlang.org)，交互部分用了少量 [React](https://react.dev) 岛，样式用 [UnoCSS](https://unocss.dev)，内容支持 [Markdown](https://commonmark.org)，可选 [MDX](https://mdxjs.com)。

这是一个简单、易用（目标）的 Astro 主题，旨在给个人博客一个配置集中、拿到手就能改成自己样子的静态站点。目前离“易用”还有距离，先说清楚。

设计语言采用液态玻璃 / 亚克力材质。支持明暗主题。

项目状态：开发中，暂时没有完成。建议不要投入使用。因为没有开发完成，暂不提供详细的编辑文档。如果想尝试，建议按下面配置。如果发现 BUG，也欢迎提交 issues。

版本：0.0.1。

具体使用方法如下：

## 跑起来

要求 Node.js ≥ 22.12.0。

```sh
npm install
npm run dev
```

默认地址是 http://localhost:4321。构建用 `npm run build`，产物在 `dist/`。

## 配置和内容

- 配置基本都在 `src/config/site.config.ts`，站点信息、导航、首屏、文章机制、数学、评论、SEO 都从这里改。
- 颜色和材质的基础值在 `src/config/theme.config.ts`，最终会变成 CSS 变量。
- 文章放 `src/content/posts/`，frontmatter 字段看 `src/content.config.ts`。
- 页面放 `src/content/pages/<folder>/`，可以用 `config.ts` 覆盖标题、导航、首屏和 about 作者卡。

## 常用命令

```sh
npm run dev         # 开发
npm run build       # 构建静态站点
npm run preview     # 预览 dist
npm run check       # Astro 模板 / 类型检查
npm run check:style # 源码规范检查
npm run qa          # 构建产物审计
npm run verify      # 以上检查加构建一次跑完
```

## 已完成

- 配置集中在 `site.config.ts`，页面和文章可以再用自己的配置覆盖一部分。
- 文章路由、分页、分类、标签、归档、页面文件夹。
- 搜索：构建期生成索引，前端打开命令面板过滤。
- SEO：canonical、OG、JSON-LD、sitemap（文章带 lastmod）、RSS、robots。
- UI 文案走 `src/i18n` 词典，中英文都有；文章可以有多语言译文。
- 亚克力材质和磁力交互，明暗主题切换。
- 文章页有 TOC、阅读进度、相关文章、图片大图预览。
- 评论支持 giscus / waline / 关闭，插件注入、可选音乐播放器。

## 未完成

- 导航只手动点过，没有系统测试，移动端抽屉和键盘操作都没测全。
- 没有响应式图片：只有懒加载和尺寸探测，没有 srcset / AVIF / WebP 生成。
- 搜索是构建期 JSON 加前端过滤，文章多了会不会卡没测过。
- 只在 Windows 的 Edge / Chromium 上实际跑过，Safari、Firefox 和真机都没测。
- 没有单元测试和端到端测试，只有构建产物审计。
- 播放器、Meting 歌单、giscus / waline 都只写了接入，没有用真实账号完整测过。
- 文档写得比较长，可能有些地方已经和代码对不上。
- 演示用的站点信息、作者、域名和图片都还没换，不能直接上线。

## 建议

如果只是想拿来用，建议再等等。

如果要继续开发，优先级大概是：

1. 先把导航、移动端抽屉、键盘焦点这些基础交互补齐测试。
2. 补响应式图片管线。
3. 给搜索加个更靠谱的方案，或者在文章多的时候做分页/服务端索引。
4. 加一条最小的 Playwright 流程，覆盖首页、文章、搜索、主题切换。
5. 把文档拆短，README 只留入口，细节放 `docs/`。
6. 上线前替换 `site.url`、作者信息、演示素材，并确认素材授权。

## 文档

还没有写完，暂时不提供详细的编辑文档。想改的话，先看 `src/config/site.config.ts` 里的注释，按下面配置试。

发现 BUG 或者有建议，欢迎提 issue：<https://github.com/Welcomewrl/Yoru/issues>

## 相关链接

- 仓库：<https://github.com/Welcomewrl/Yoru>
- 问题反馈：<https://github.com/Welcomewrl/Yoru/issues>
- Astro 文档：<https://docs.astro.build>
- UnoCSS 文档：<https://unocss.dev/guide/>
- MDX 文档：<https://mdxjs.com/docs/>

## 备注

这个仓库是在 Windows 沙箱里开发的。npm 脚本里预加载了 `scripts/vite-windows-sandbox-shim.cjs`，是为了绕过沙箱下 Vite 的一个子进程问题；在正常机器上不影响使用。
