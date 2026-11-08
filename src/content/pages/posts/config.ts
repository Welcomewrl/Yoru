import { definePageConfig } from '../../../lib/pages';

/**
 * 文章列表页：模板 list（全部文章，复用首页的 PostCard）。
 *
 * 目录名 `posts` 直接成为路由 `/posts/`；文章详情是 `/posts/<slug>/`
 * （由 src/pages/posts/[slug].astro 生成），两者互不影响。
 */
export default definePageConfig({
  template: 'list',
  title: '文章',
  description: '按发布时间倒序排列的全部文章。',
});
