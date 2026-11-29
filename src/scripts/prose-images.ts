// src/scripts/prose-images.ts — load fade for body images.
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
