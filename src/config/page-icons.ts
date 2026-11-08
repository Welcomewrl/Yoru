/**
 * Central icon registry for the page templates.
 *
 * `src/config/site.config.ts` only stores icon *names*
 * (`siteConfig.pages.templateIcons`), and this module is the single place where
 * a name is bound to a component. Adding an icon is a one-line change here;
 * renaming or swapping a glyph for a template is a one-line change in the site
 * config; an unknown name never breaks a build — it falls back to the default
 * glyph below.
 *
 * Icons are `lucide-astro` components (the theme's only icon dependency, no
 * icon font, no React icon package). They are decorative: the template always
 * renders a text label next to them, so they are `aria-hidden`.
 */
import { Archive, BookOpen, FileText, Folder, Link, List, Rss, Tag, User } from 'lucide-astro';

import siteConfig from './site.config';
import type { PageTemplateId } from './site.config';

/**
 * Component type of a registry entry.
 *
 * Every lucide icon is generated from the same template, so one of them is a
 * faithful type for all of them — no `any`, no internal Astro type import.
 */
export type PageIcon = typeof User;

/** Default glyph for an unknown icon name (a plain document). */
export const FALLBACK_ICON_NAME = 'file-text';

/**
 * Icon name → component.
 *
 * Names are kebab-case lucide names, exactly as written in the site config.
 * The registry is deliberately small: it is the set of glyphs the theme can
 * actually render, not the whole icon set.
 */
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

/**
 * Resolve an icon name to a component.
 *
 * @param name Icon name from the site config or a page config; `undefined`,
 *   empty and unknown names all fall back to {@link FALLBACK_ICON_NAME}.
 */
export function resolveIcon(name: string | undefined): PageIcon {
  const key = (name ?? '').trim().toLowerCase();
  return PAGE_ICONS[key] ?? PAGE_ICONS[FALLBACK_ICON_NAME];
}

/**
 * Icon for a page template, read from `siteConfig.pages.templateIcons`.
 *
 * This is the default a page gets when its config does not ask for its own
 * glyph; it keeps "which icon does the archives template use" answerable in the
 * site config instead of inside the template.
 */
export function resolveTemplateIcon(template: PageTemplateId): PageIcon {
  return resolveIcon(siteConfig.pages.templateIcons[template]);
}
