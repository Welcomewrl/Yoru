/**
 * User-facing strings for the prose extras (heading anchors, table scroll
 * regions, footnotes, task lists, image lightbox).
 *
 * The prose plugins run at build time and cannot use the UI dictionary of the
 * site: they are executed by `astro.config.ts` before any page renders. The
 * strings are therefore resolved from `siteConfig.site.lang` here, in one
 * place, so that only this file changes when the typed dictionary lands (t25)
 * or when a site switches language.
 */
import siteConfig from '../../config/site.config';

export interface ProseLabels {
  /** Accessible name of a heading anchor link; receives the heading text. */
  anchorLink: (title: string) => string;
  /** Accessible name of the scrollable region that wraps every table. */
  tableRegion: string;
  /** Hidden heading of the footnote section (`#footnote-label`). */
  footnotes: string;
  /** Replaces "Back to reference" in footnote back-link labels. */
  footnoteBackPrefix: string;
  /** Accessible name of a disabled, checked task-list checkbox. */
  taskDone: string;
  /** Accessible name of a disabled, unchecked task-list checkbox. */
  taskTodo: string;
  /** Accessible name of a body image that opens the lightbox. */
  imageZoom: (alt: string) => string;
  /** Accessible name of the lightbox dialog itself. */
  lightbox: string;
  /** Accessible name of the lightbox close button. */
  lightboxClose: string;
}

const ZH: ProseLabels = {
  anchorLink: (title) => `链接到「${title}」`,
  tableRegion: '表格，可横向滚动',
  footnotes: '脚注',
  footnoteBackPrefix: '返回引用 ',
  taskDone: '已完成',
  taskTodo: '待完成',
  imageZoom: (alt) => `放大图片：${alt}`,
  lightbox: '图片预览',
  lightboxClose: '关闭图片预览',
};

const EN: ProseLabels = {
  anchorLink: (title) => `Link to ${title}`,
  tableRegion: 'Table, scrollable horizontally',
  footnotes: 'Footnotes',
  footnoteBackPrefix: 'Back to reference ',
  taskDone: 'Completed',
  taskTodo: 'Not completed',
  imageZoom: (alt) => `Zoom image: ${alt}`,
  lightbox: 'Image preview',
  lightboxClose: 'Close image preview',
};

/** Resolved labels for the current `siteConfig.site.lang`. */
export const PROSE_LABELS: ProseLabels = siteConfig.site.lang.toLowerCase().startsWith('zh') ? ZH : EN;

export default PROSE_LABELS;
