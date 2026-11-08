import { definePageConfig } from '../../../lib/pages';

/**
 * 分类总览：模板 categories（薄片网格 + 计数）。
 *
 * 数据来自 `getAllCategories()`，只统计已发布文章；点击进入
 * `/categories/<slug>/`（由 src/pages/categories/[category].astro 生成）。
 */
export default definePageConfig({
  template: 'categories',
  title: '分类',
  description: '按主题归档的全部文章。',
});
