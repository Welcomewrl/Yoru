// src/config/page-icons.ts — page template icon registry: name → lucide component.
import { Archive, BookOpen, FileText, Folder, Link, List, Rss, Tag, User } from 'lucide-astro';

import siteConfig from './site.config';
import type { PageTemplateId } from './site.config';

/** Component type of a registry entry. */
export type PageIcon = typeof User;

/** Default glyph for an unknown icon name. */
export const FALLBACK_ICON_NAME = 'file-text';

/** Icon name → component (kebab-case lucide names). */
export const PAGE_ICONS: Record<string, PageIcon> = {
  user: User,
  link: Link,
  list: List,
  folder: Folder,
  tag: Tag,
  archive: Archive,
  'file-text': FileText,
  'book-open': BookOpen,
  rss: Rss,
};

/** Resolve an icon name; unknown names fall back to {@link FALLBACK_ICON_NAME}. */
export function resolveIcon(name: string | undefined): PageIcon {
  const key = (name ?? '').trim().toLowerCase();
  return PAGE_ICONS[key] ?? PAGE_ICONS[FALLBACK_ICON_NAME];
}

/** Icon for a page template, read from `siteConfig.pages.templateIcons`. */
export function resolveTemplateIcon(template: PageTemplateId): PageIcon {
  return resolveIcon(siteConfig.pages.templateIcons[template]);
}
