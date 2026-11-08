/**
 * Body-image load fade (docs/design-language.md §12 "正文图片加载 | 透明度 0→1
 * （不做模糊放大）| 220ms").
 *
 * Progressive enhancement, deliberately: the images render visible by default
 * and only get `is-loading` once this script runs, so a JS-less reader never
 * sees a blank article. Images that finished loading before the script ran go
 * straight to `is-loaded` (no pointless fade), everything else fades in once
 * its `load` event fires. The transition itself lives in post/prose.css and
 * uses the motion scale, so `prefers-reduced-motion` snaps to the final state.
 *
 * `error` also clears the loading state: a broken image must not stay invisible.
 */
const IMAGE_SELECTOR = '.prose img';
const LOADING_CLASS = 'is-loading';
const LOADED_CLASS = 'is-loaded';

function reveal(image: HTMLImageElement): void {
  image.classList.remove(LOADING_CLASS);
  image.classList.add(LOADED_CLASS);
}

/** Attach the fade to every body image on the page. */
export function initProseImages(doc: Document = document): void {
  doc.querySelectorAll<HTMLImageElement>(IMAGE_SELECTOR).forEach((image) => {
    if (image.complete && image.naturalWidth > 0) {
      reveal(image);
      return;
    }
    image.classList.add(LOADING_CLASS);
    image.addEventListener('load', () => reveal(image), { once: true });
    image.addEventListener('error', () => reveal(image), { once: true });
  });
}

function start(): void {
  if (typeof document === 'undefined') {
    return;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initProseImages(), { once: true });
    return;
  }
  initProseImages();
}

start();
