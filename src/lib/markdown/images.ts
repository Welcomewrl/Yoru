/**
 * Body image pipeline (docs/feature-spec.md §2, §13 "正文图片",
 * docs/design-language.md §12 "正文图片加载 / 灯箱").
 *
 * Every image in an article body — Markdown `![]()` and inline `<img>` — leaves
 * this plugin with the same contract:
 *
 * 1. `loading="lazy"` + `decoding="async"`, filled in only when the author did
 *    not choose otherwise (`loading="eager"` on an inline `<img>` is respected).
 * 2. Size convention: a Markdown image `title` starting with `=宽x高`
 *    (`![架构图](/images/a.png "=1200x675")`) is parsed into `width`/`height`.
 *    The theme **does not support image title tooltips**: the title slot is
 *    owned by the size convention and the attribute is removed, so a leftover
 *    title is dropped instead of leaking a browser tooltip.
 * 3. alt: `alt=""` (or whitespace) is an explicit decorative image →
 *    `aria-hidden="true"`, no lightbox wrapper, never in the tab order.
 *    An inline `<img>` *without* an `alt` attribute is a build-time warning and
 *    is then treated as decorative (the file name is never used as alt).
 * 4. Non-decorative images are wrapped in a `<button data-lightbox-trigger>`,
 *    which is what makes "click a body image to zoom" keyboard reachable: the
 *    button carries `aria-label`, the native `<dialog>` lightbox
 *    (src/components/post/Lightbox.astro) reads `alt` for the caption. Images
 *    that are already a link target (`<a><img></a>`) keep their link and are
 *    not wrapped — clicking them must still navigate.
 * 5. Code blocks are opaque: `<pre>`, `<code>` and `figure[data-code-block]`
 *    are never entered (see walk.ts), so the code-block pipeline owns them.
 *
 * Inline HTML in `.md` is parsed before this plugin runs (raw-html.ts). In
 * `.mdx`, inline `<img>` is a JSX element, so a second pass applies the same
 * rules to `mdxJsxTextElement` / `mdxJsxFlowElement` nodes.
 */
import type { Element, Properties, Root } from 'hast';
import type { VFile } from 'vfile';

import { PROSE_LABELS } from './labels';
import {
  hasOwn,
  type MdxJsxElementNode,
  type MdxParentNode,
  walkElements,
  walkMdxJsxElements,
} from './walk';

/** `=1200x675`, also accepting `×` and spaces (`= 1200 x 675`). */
const SIZE_PATTERN = /^=\s*(\d+)\s*(?:x|×|\*)\s*(\d+)/i;

/** Class of the lightbox trigger button (styled by post/prose.css). */
export const IMAGE_TRIGGER_CLASS = 'prose-image-trigger';

/** Attribute the lightbox script delegates on. */
export const LIGHTBOX_TRIGGER_ATTRIBUTE = 'data-lightbox-trigger';

/** Normalise a width/height value coming from HTML (string) or hast (number). */
function toDimension(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }
  return undefined;
}

/** Parsed `=宽x高` size plus the title with the size prefix removed. */
function parseSizeTitle(title: string): { width: number; height: number } | null {
  const match = SIZE_PATTERN.exec(title.trim());
  if (!match) {
    return null;
  }
  const width = Number.parseInt(match[1], 10);
  const height = Number.parseInt(match[2], 10);
  return width > 0 && height > 0 ? { width, height } : null;
}

/** Build the `<button>` that opens the lightbox for one image. */
function createTrigger(image: Element, alt: string): Element {
  return {
    type: 'element',
    tagName: 'button',
    properties: {
      type: 'button',
      className: [IMAGE_TRIGGER_CLASS],
      [LIGHTBOX_TRIGGER_ATTRIBUTE]: '',
      ariaLabel: PROSE_LABELS.imageZoom(alt),
    },
    children: [image],
  };
}

function describeSource(properties: Properties): string {
  const src = properties.src;
  return typeof src === 'string' ? src : '(no src)';
}

/**
 * Apply the body-image contract to a hast `<img>` element.
 *
 * Returns the replacement wrapper (or `undefined` to keep the image in place).
 */
function transformImageElement(
  image: Element,
  parent: { type: string; tagName?: string },
  file: VFile | undefined,
): Element | undefined {
  const properties: Properties = image.properties ?? (image.properties = {});

  // 1) `=宽x高` in the title slot -> width/height, title removed (no tooltips).
  const title = typeof properties.title === 'string' ? properties.title : '';
  if (title.length > 0) {
    const size = parseSizeTitle(title);
    if (size) {
      if (toDimension(properties.width) === undefined) {
        properties.width = size.width;
      }
      if (toDimension(properties.height) === undefined) {
        properties.height = size.height;
      }
    }
    delete properties.title;
  }

  // 2) alt / decorative handling.
  const altAttribute = properties.alt;
  const hasAlt = hasOwn(properties, 'alt') && (typeof altAttribute === 'string' || altAttribute === null);
  const alt = typeof altAttribute === 'string' ? altAttribute.trim() : '';

  if (!hasAlt) {
    // Only a *missing* alt warns; `alt=""` is an explicit decorative image.
    const location = file?.path ?? 'unknown file';
    console.warn(
      `[yoru] <img> without alt in ${location} is treated as a decorative image ` +
        `(${describeSource(properties)}). Add alt="" for a decorative image or a ` +
        `description for a meaningful one.`,
    );
    properties.alt = '';
  }

  const decorative = alt.length === 0;
  if (decorative) {
    properties.alt = '';
    properties.ariaHidden = 'true';
  }

  // 3) Lazy loading / async decoding, unless the author chose otherwise.
  if (properties.loading === undefined) {
    properties.loading = 'lazy';
  }
  if (properties.decoding === undefined) {
    properties.decoding = 'async';
  }

  // 4) Lightbox trigger (decorative images and linked images stay plain).
  const insideLink = parent.type === 'element' && (parent.tagName === 'a' || parent.tagName === 'button');
  if (decorative || insideLink) {
    return undefined;
  }
  return createTrigger(image, alt);
}

/** MDX JSX counterpart of `transformImageElement` (only the attribute API differs). */
function transformMdxImage(
  image: MdxJsxElementNode,
  parent: MdxParentNode,
  file: VFile | undefined,
): MdxJsxElementNode | undefined {
  const findAttribute = (name: string) => image.attributes.find((attribute) => attribute.name === name);
  const readAttribute = (name: string): string | undefined => {
    const attribute = findAttribute(name);
    if (!attribute) {
      return undefined;
    }
    const { value } = attribute;
    if (typeof value === 'string') {
      return value;
    }
    if (value && typeof value === 'object' && typeof value.value === 'string') {
      return value.value;
    }
    return '';
  };

  const setAttribute = (name: string, value: string): void => {
    const attribute = findAttribute(name);
    if (attribute) {
      attribute.value = value;
      return;
    }
    image.attributes.push({ type: 'mdxJsxAttribute', name, value });
  };

  // Size convention + "no image tooltips" behave exactly like `.md`.
  const title = readAttribute('title');
  if (title !== undefined) {
    const size = parseSizeTitle(title);
    if (size) {
      if (toDimension(readAttribute('width')) === undefined) {
        setAttribute('width', String(size.width));
      }
      if (toDimension(readAttribute('height')) === undefined) {
        setAttribute('height', String(size.height));
      }
    }
    image.attributes = image.attributes.filter((attribute) => attribute.name !== 'title');
  }

  const hasAlt = findAttribute('alt') !== undefined;
  if (!hasAlt) {
    const location = file?.path ?? 'unknown file';
    console.warn(
      `[yoru] <img> without alt in ${location} is treated as a decorative image. ` +
        `Add alt="" for a decorative image or a description for a meaningful one.`,
    );
    setAttribute('alt', '');
  }
  const alt = (readAttribute('alt') ?? '').trim();
  if (alt.length === 0) {
    setAttribute('alt', '');
    setAttribute('aria-hidden', 'true');
  }

  if (findAttribute('loading') === undefined) {
    setAttribute('loading', 'lazy');
  }
  if (findAttribute('decoding') === undefined) {
    setAttribute('decoding', 'async');
  }

  if (alt.length === 0) {
    return undefined;
  }

  // Same rule as `.md`: a linked image keeps its link, nothing to wrap.
  const parentName = (parent as { name?: unknown; tagName?: unknown }).name ?? (parent as { tagName?: unknown }).tagName;
  if (parentName === 'a' || parentName === 'button') {
    return undefined;
  }

  return {
    type: image.type,
    name: 'button',
    attributes: [
      { type: 'mdxJsxAttribute', name: 'type', value: 'button' },
      { type: 'mdxJsxAttribute', name: 'class', value: IMAGE_TRIGGER_CLASS },
      { type: 'mdxJsxAttribute', name: LIGHTBOX_TRIGGER_ATTRIBUTE, value: '' },
      { type: 'mdxJsxAttribute', name: 'aria-label', value: PROSE_LABELS.imageZoom(alt) },
    ],
    children: [image],
  };
}

/**
 * Rehype plugin: normalise every body image (lazy/async, sizes, alt semantics)
 * and wrap meaningful ones in the lightbox trigger.
 */
export function rehypeProseImages() {
  return function rehypeProseImagesTransform(tree: Root, file: VFile): void {
    walkElements(tree, (element, context) => {
      if (element.tagName !== 'img') {
        return undefined;
      }
      return transformImageElement(element, context.parent, file);
    });

    // `.mdx` keeps inline `<img>` as JSX nodes; the same rules apply there.
    walkMdxJsxElements(tree, (element, parent) => {
      if (element.name !== 'img') {
        return undefined;
      }
      return transformMdxImage(element, parent, file);
    });
  };
}
