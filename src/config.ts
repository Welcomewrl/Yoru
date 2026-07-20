/*config.ts */
import type { SiteConfig } from './types/config';

export const navLinks = [
  { id: 1, name: 'Home', url: '/' },
  { id: 2, name: 'About', url: '/about' },
  { id: 3, name: 'Services', url: '/services' },
  { id: 4, name: 'Products', url: '/products' },
  { id: 5, name: 'Blog', url: '/blog' },
  { id: 6, name: 'Contact', url: '/contact' },
];

export const siteConfig: SiteConfig = {
  title: 'Yoru',
  description: 'A simple and elegant Astro theme.',
  lang: 'en',
}