// src/scripts/lightbox.ts — body-image lightbox controller.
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

/** Current duration of the dialog's close animation, in milliseconds. */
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

/** Wire the body-image lightbox; returns a teardown function. */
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
    // A click on the dialog itself is a click on the backdrop.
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
