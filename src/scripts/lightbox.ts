/**
 * Body-image lightbox controller (docs/feature-spec.md §2 "灯箱",
 * docs/design-language.md §12 "灯箱打开/关闭").
 *
 * The trigger buttons are generated at build time by
 * src/lib/markdown/images.ts (`button[data-lightbox-trigger]` around every
 * meaningful body image); this script only owns the single native `<dialog>`
 * rendered by src/components/post/Lightbox.astro.
 *
 * Why a controller instead of per-image components:
 * - one dialog per article, so opening an image never grows the DOM;
 * - `<button>` triggers are keyboard reachable for free and the click is
 *   delegated, so images added by a future pipeline need no extra wiring;
 * - `showModal()` provides Esc, focus containment and the top-layer backdrop
 *   natively; the script adds backdrop-click dismissal, focus restoration,
 *   caption wiring, a body scroll lock and a close animation whose length is
 *   read from the computed CSS (so `prefers-reduced-motion` closes instantly).
 *
 * Decorative images never reach this script: the pipeline does not wrap them.
 */
const TRIGGER_SELECTOR = '[data-lightbox-trigger]';
const DIALOG_SELECTOR = '[data-lightbox]';
const IMAGE_SELECTOR = '[data-lightbox-image]';
const CAPTION_SELECTOR = '[data-lightbox-caption]';
const CLOSE_SELECTOR = '[data-lightbox-close]';
const CLOSING_ATTRIBUTE = 'data-closing';
/** Extra head-room after the measured CSS duration before forcing the close. */
const CLOSE_SLACK_MS = 40;

interface LightboxElements {
  dialog: HTMLDialogElement;
  image: HTMLImageElement;
  caption: HTMLElement | null;
  closeButton: HTMLElement | null;
}

/** Locate the dialog and its parts; `null` when the page has no lightbox. */
function findLightbox(doc: Document): LightboxElements | null {
  const dialog = doc.querySelector<HTMLDialogElement>(DIALOG_SELECTOR);
  const image = dialog?.querySelector<HTMLImageElement>(IMAGE_SELECTOR);
  if (!dialog || !image) {
    return null;
  }
  return {
    dialog,
    image,
    caption: dialog.querySelector<HTMLElement>(CAPTION_SELECTOR),
    closeButton: dialog.querySelector<HTMLElement>(CLOSE_SELECTOR),
  };
}

/**
 * Current duration of the dialog's close animation, in milliseconds.
 *
 * Reads the computed `animation-duration` (which the reduced-motion rules set
 * to `none`/`1ms`) instead of hard-coding a number, so the JS never outruns the
 * CSS transition it is waiting for.
 */
function readCloseDuration(dialog: HTMLElement): number {
  const value = getComputedStyle(dialog).animationDuration;
  const first = value.split(',')[0]?.trim() ?? '';
  const parsed = Number.parseFloat(first);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return first.endsWith('ms') ? parsed : parsed * 1000;
}

/** Src of the image inside a trigger button. */
function triggerSource(trigger: Element): { src: string; alt: string } | null {
  const image = trigger.querySelector('img');
  if (!image) {
    return null;
  }
  const src = image.currentSrc || image.src;
  return src ? { src, alt: image.alt.trim() } : null;
}

/**
 * Wire the body-image lightbox. Returns a teardown function (used by nothing
 * today; kept so the initialiser can be composed in tests).
 */
export function initLightbox(doc: Document = document): () => void {
  const elements = findLightbox(doc);
  if (!elements) {
    return () => {};
  }
  const { dialog, image, caption, closeButton } = elements;
  const body = doc.body;

  /** Trigger that opened the dialog; focus returns here on close. */
  let lastTrigger: HTMLElement | null = null;
  /** Previous inline overflow of <body>, restored on close. */
  let previousOverflow = '';
  /** True while the close animation is running (blocks re-entry). */
  let closing = false;
  let closeTimer = 0;

  function restoreFocus(): void {
    if (lastTrigger?.isConnected) {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function open(trigger: HTMLElement): void {
    const media = triggerSource(trigger);
    if (!media) {
      return;
    }
    // Very old engines without showModal(): fall back to the plain URL.
    if (typeof dialog.showModal !== 'function') {
      doc.defaultView?.open(media.src, '_blank', 'noopener');
      return;
    }
    lastTrigger = trigger;
    image.src = media.src;
    image.alt = '';
    if (caption) {
      caption.textContent = media.alt;
    }
    previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    closing = false;
    delete dialog.dataset.closing;
    if (!dialog.open) {
      dialog.showModal();
    }
    closeButton?.focus();
  }

  /** Play the close animation, then actually close the dialog. */
  function requestClose(): void {
    if (closing || !dialog.open) {
      return;
    }
    closing = true;
    dialog.setAttribute(CLOSING_ATTRIBUTE, 'true');
    const duration = readCloseDuration(dialog);
    if (closeTimer !== 0) {
      doc.defaultView?.clearTimeout(closeTimer);
    }
    closeTimer = doc.defaultView?.setTimeout(() => {
      closeTimer = 0;
      if (dialog.open) {
        dialog.close();
      }
    }, duration + CLOSE_SLACK_MS) ?? 0;
  }

  function onClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) {
      return;
    }
    const trigger = target.closest<HTMLElement>(TRIGGER_SELECTOR);
    if (trigger) {
      event.preventDefault();
      open(trigger);
      return;
    }
    // A click on the dialog element itself is a click on the backdrop: the
    // figure (and everything inside it) sits on top of the dialog.
    if (dialog.open && event.target === dialog) {
      requestClose();
    }
  }

  function onCancel(event: Event): void {
    // Esc: animate out first, then close for real.
    event.preventDefault();
    requestClose();
  }

  function onClose(): void {
    closing = false;
    delete dialog.dataset.closing;
    body.style.overflow = previousOverflow;
    image.removeAttribute('src');
    image.alt = '';
    if (caption) {
      caption.textContent = '';
    }
    restoreFocus();
  }

  function onDialogClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(CLOSE_SELECTOR)) {
      requestClose();
    }
  }

  doc.addEventListener('click', onClick);
  dialog.addEventListener('click', onDialogClick);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onClose);

  return () => {
    doc.removeEventListener('click', onClick);
    dialog.removeEventListener('click', onDialogClick);
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('close', onClose);
    if (closeTimer !== 0) {
      doc.defaultView?.clearTimeout(closeTimer);
    }
  };
}

let started = false;

function start(): void {
  if (started || typeof document === 'undefined') {
    return;
  }
  started = true;
  initLightbox();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}
