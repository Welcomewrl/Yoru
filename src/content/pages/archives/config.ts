import { definePageConfig } from '../../../lib/pages';

/**
 * 归档页：模板 archive（年份 mono 轨道 + 发丝竖线 + 月份分组）。
 *
 * 目录名 `archives` 即路由 `/archives/`；模板 id 是 `archive`（单数），
 * 两者刻意分开：路由是内容作者的选择，模板是主题提供的版式。
 */
export default definePageConfig({
  template: 'archive',
  title: '归档',
  description: '按年份与月份排列的时间轴。',
});
