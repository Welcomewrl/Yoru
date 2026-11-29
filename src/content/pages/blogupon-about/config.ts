import { definePageConfig } from '../../../lib/pages';

export default definePageConfig({
  template: 'about',
  title: '我吗？',
  description: '你好，我叫志乃 葵（Shino Aoi）。',
  nav: { label: '我是谁', order: 20 },
  author: {
    name: '志乃 葵',
    bio: '14 岁，九年级；喜欢折腾电脑和设备，电吉他入门。',
    avatar: '/images/blogupon/avatar.png',
  },
});
