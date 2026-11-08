import { definePageConfig } from '../../../lib/pages';

/**
 * 友链页：模板 links（两列薄片卡）。
 *
 * 演示两件事：
 * 1. 友链是**类型化数组**（`FriendLink[]`），写在 config.ts 里由构建期校验，
 *    而不是塞进 Markdown 正文；
 * 2. 页面级 hero 覆盖：提供 `hero.media` 后页头变成 42vh 的 compact banner，
 *    媒体与可读性四层沿用 siteConfig.hero 的规则，`hero.overlay` 只覆盖
 *    strength 一个字段，其余仍来自全局配置。
 */
export default definePageConfig({
  template: 'links',
  title: '友链',
  description: '一些同样在深夜里写东西的站点与工具。',
  // 页面导航元数据（示例，默认关闭）：
  // 「页面存在 ≠ 导航可见」——不声明 nav 的页面只生成路由，不参与导航自动合并。
  // 取消下面一行即可让本页自动进入导航（由 t18 合并，siteConfig.nav.items 里的
  // 显式条目优先、同 href 的页面项会被跳过）：
  // nav: { label: '友链', order: 30 },
  //
  // 字段含义：
  // - label：导航文案，缺省用本页 title（这里是「友链」）；
  // - order：排序权重，升序，缺省 100（同权重按路径排序，构建结果稳定）；
  // - hidden：true 时排除出自动合并，页面仍可访问，也可手动写进 nav.items。
  hero: {
    media: { type: 'image', src: '/images/hero/demo-photo.jpg' },
    subtitle: '一路同行的人们。',
    overlay: { strength: 0.5 },
  },
  links: [
    {
      name: 'Astro',
      url: 'https://astro.build',
      description: '本项目使用的内容驱动前端框架。',
      avatar: '/favicon.svg',
    },
    {
      name: 'UnoCSS',
      url: 'https://unocss.dev',
      description: '即时原子化 CSS 引擎，主题的设计 token 都映射到它。',
    },
    {
      name: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      description: '遇到拿不准的 CSS 与无障碍行为时，最先打开的地方。',
    },
    {
      name: 'TypeScript',
      url: 'https://www.typescriptlang.org',
      description: '配置与查询层全部开启 strict。',
    },
    {
      name: 'GitHub',
      url: 'https://github.com',
      description: '主题源码与 issue 都在这里。',
    },
    {
      name: 'Unsplash',
      url: 'https://unsplash.com',
      description: '示例首屏照片的来源。',
    },
  ],
});
