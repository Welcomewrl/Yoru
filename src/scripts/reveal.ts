/**
 * Entrance and scroll-reveal choreography (see docs/design-language.md §10.3).
 *
 * - [data-enter]: one-time entrance for the first screen. Delay is
 *   index * --enter-stagger, at most 6 elements.
 * - [data-reveal]: IntersectionObserver reveal (threshold .15, once), with a
 *   40ms stagger inside the same parent group, at most 6 elements.
 *
 * Elements stay visible without JavaScript: the "ready" classes that hide them
 * are only added by this script, and prefers-reduced-motion skips it entirely.
 * No dependencies; delegated observers only, no per-element listeners.
 */
export interface RevealOptions {
  /** Maximum number of staggered entrance elements (default 6). */
  maxEnterItems?: number;
  /** Maximum number of staggered reveal elements per group (default 6). */
  maxRevealItems?: number;
}

const DEFAULT_MAX_ITEMS = 6;
const REVEAL_THRESHOLD = 0.15;

function readStagger(doc: Document, property: string, fallback: number): number {
  const win = doc.defaultView;
  if (!win) {
    return fallback;
  }
  const value = Number.parseFloat(win.getComputedStyle(doc.documentElement).getPropertyValue(property));
  return Number.isFinite(value) ? value : fallback;
}

function groupIndex(element: HTMLElement, selector: string, max: number): number {
  const parent = element.parentElement;
  if (!parent) {
    return 0;
  }
  const siblings = Array.from(parent.querySelectorAll<HTMLElement>(selector));
  return Math.min(siblings.indexOf(element), max - 1);
}

export function initReveal(doc: Document = document, options: RevealOptions = {}): void {
  const win = doc.defaultView;
  if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const maxEnterItems = options.maxEnterItems ?? DEFAULT_MAX_ITEMS;
  const maxRevealItems = options.maxRevealItems ?? DEFAULT_MAX_ITEMS;
  const enterStagger = readStagger(doc, '--enter-stagger', 70);
  const revealStagger = readStagger(doc, '--reveal-stagger', 40);

  const enterItems = Array.from(doc.querySelectorAll<HTMLElement>('[data-enter]')).slice(0, maxEnterItems);
  enterItems.forEach((element, index) => {
    element.style.setProperty('--enter-delay', `${index * enterStagger}ms`);
    element.setAttribute('data-enter-ready', '');
  });

  if (enterItems.length > 0) {
    win.requestAnimationFrame(() => {
      win.requestAnimationFrame(() => {
        enterItems.forEach((element) => element.classList.add('is-entered'));
      });
    });
  }

  const revealItems = Array.from(doc.querySelectorAll<HTMLElement>('[data-reveal]'));
  revealItems.forEach((element) => {
    const index = groupIndex(element, '[data-reveal]', maxRevealItems);
    element.style.setProperty('--reveal-delay', `${index * revealStagger}ms`);
    element.setAttribute('data-reveal-ready', '');
  });

  if (revealItems.length === 0) {
    return;
  }

  if (typeof win.IntersectionObserver !== 'function') {
    revealItems.forEach((element) => element.classList.add('is-revealed'));
    return;
  }

  const observer = new win.IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        const element = entry.target as HTMLElement;
        element.classList.add('is-revealed');
        observer.unobserve(element);
      });
    },
    { threshold: REVEAL_THRESHOLD },
  );

  revealItems.forEach((element) => observer.observe(element));
}

let started = false;

function start(): void {
  if (started || typeof document === 'undefined') {
    return;
  }
  started = true;
  initReveal();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}
