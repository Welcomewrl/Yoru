import type { SiteConfig } from './types/config';

export const navLinks = [
  { id: 1, name: '首页', url: '/' },
  { id: 2, name: '关于我', url: '/about' },
  { id: 3, name: '服务', url: '/services' },
  { id: 4, name: '项目集', url: '/products' },
];

export const posts = [
  { id: 1, category: '思考', date: '2024.06.18', title: '把复杂的事情，做得轻一点', excerpt: '关于设计、代码与生活的一些近况。我们不必一次解决所有问题，先让今天变得更顺手。', read: '6 分钟阅读' },
  { id: 2, category: '设计', date: '2024.05.29', title: '一个人做产品的节奏感', excerpt: '从灵感到发布，如何在独处时保持清醒，也给好想法留出呼吸的空间。', read: '8 分钟阅读' },
  { id: 3, category: '开发', date: '2024.04.12', title: '我常用的几个小工具', excerpt: '它们不喧哗，却让每天的工作少一些摩擦，多一点专注。', read: '4 分钟阅读' },
];

export const siteConfig: SiteConfig = {
  title: 'Yoru',
  description: 'Yoru 的个人博客：记录设计、代码与日常。',
  lang: 'zh',
};
