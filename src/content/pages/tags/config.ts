import { definePageConfig } from '../../../lib/pages';

/**
 * 标签总览：模板 tags（三档标签云 + 分组预览）。
 *
 * 数据来自 `getAllTags()`；点击进入 `/tags/<slug>/`
 * （由 src/pages/tags/[tag].astro 生成）。
 */
export default definePageConfig({
  template: 'tags',
  title: '标签',
  description: '全部标签与它们的文章。',
});
