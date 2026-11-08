import { definePageConfig } from '../../../lib/pages';

/**
 * 关于页：模板 about（markdown 正文页）。
 *
 * 这里演示「页面级覆盖」的第一种用法：config.ts 里写下的 title 与
 * description 会覆盖模板默认值（以及 siteConfig.site.description），
 * 只影响这一页，不需要改任何组件或全局配置。
 */
export default definePageConfig({
  template: 'about',
  // 覆盖模板默认标题「关于」，也避免浏览器标题出现「关于 Yoru · Yoru」。
  title: '关于这个主题',
  description: 'Yoru 是一个可配置的 Astro 博客主题：悬浮亚克力质感、明暗主题、配置驱动的导航与页面模板。',
});
