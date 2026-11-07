/**
 * Shared acrylic interaction engine (see docs/design-language.md §5).
 *
 * One delegated listener set drives every [data-acrylic] sheet:
 * - pointermove: writes --mx/--my and --glow for the pointer glow (rAF-throttled);
 * - pointerdown: solves the --press spring 0 -> 1;
 * - pointerup / pointercancel / pointerleave: solves the spring back to 0 and
 *   stops the rAF loop once |press - target| and velocity < 0.001.
 *
 * Components never implement this themselves. The engine is imported once from
 * BaseLayout. Transform and background-color on sheets are intentionally not
 * transitioned: the spring writes --press every frame.
 */
export interface AcrylicEngineOptions {
  /** Force the reduced-motion behaviour (no glow, instant press). */
  reduceMotion?: boolean;
  /** Force the coarse-pointer behaviour (no glow, instant press). */
  coarsePointer?: boolean;
}

interface SheetState {
  press: number;
  velocity: number;
  target: number;
  frame: number | null;
  lastTime: number;
}

const REST_DELTA = 0.001;
const MAX_FRAME_SECONDS = 0.032;

function readNumber(styles: CSSStyleDeclaration, property: string, fallback: number): number {
  const value = Number.parseFloat(styles.getPropertyValue(property));
  return Number.isFinite(value) ? value : fallback;
}

function findSheet(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const sheet = target.closest<HTMLElement>('[data-acrylic]');
  return sheet;
}

export function initAcrylic(doc: Document = document, options: AcrylicEngineOptions = {}): void {
  const win = doc.defaultView;
  if (!win) {
    return;
  }
  // Captured as a non-null local so nested frame callbacks keep the Window type.
  const browser: Window = win;

  const reduceMotion = options.reduceMotion ?? browser.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = options.coarsePointer ?? !browser.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rootStyles = browser.getComputedStyle(doc.documentElement);
  const stiffness = readNumber(rootStyles, '--spring-stiffness', 520);
  const damping = readNumber(rootStyles, '--spring-damping', 39);

  const states = new WeakMap<HTMLElement, SheetState>();
  let glowFrame = 0;
  let glowTarget: HTMLElement | null = null;
  let pressedSheet: HTMLElement | null = null;
  let pointerX = 0;
  let pointerY = 0;

  function stateFor(element: HTMLElement): SheetState {
    let state = states.get(element);
    if (!state) {
      state = { press: 0, velocity: 0, target: 0, frame: null, lastTime: 0 };
      states.set(element, state);
    }
    return state;
  }

  function writePress(element: HTMLElement, value: number): void {
    element.style.setProperty('--press', value.toFixed(3));
  }

  function step(element: HTMLElement, state: SheetState, now: number): void {
    if (state.lastTime === 0) {
      state.lastTime = now;
    }
    const delta = Math.min((now - state.lastTime) / 1000, MAX_FRAME_SECONDS);
    state.lastTime = now;

    const displacement = state.press - state.target;
    state.velocity += (-stiffness * displacement - damping * state.velocity) * delta;
    state.press += state.velocity * delta;

    const settled =
      Math.abs(state.press - state.target) < REST_DELTA && Math.abs(state.velocity) < REST_DELTA;
    if (settled) {
      state.press = state.target;
      state.velocity = 0;
      state.frame = null;
      writePress(element, state.press);
      return;
    }

    writePress(element, state.press);
    state.frame = browser.requestAnimationFrame((time) => step(element, state, time));
  }

  function setPress(element: HTMLElement, target: number): void {
    const state = stateFor(element);
    state.target = target;

    if (reduceMotion || coarsePointer) {
      if (state.frame !== null) {
        browser.cancelAnimationFrame(state.frame);
        state.frame = null;
      }
      state.press = target;
      state.velocity = 0;
      writePress(element, target);
      return;
    }

    if (state.frame === null) {
      state.lastTime = 0;
      state.frame = browser.requestAnimationFrame((time) => step(element, state, time));
    }
  }

  function releaseAll(): void {
    pressedSheet = null;
    doc.querySelectorAll<HTMLElement>('[data-acrylic]').forEach((element) => {
      if (states.has(element)) {
        setPress(element, 0);
      }
    });
  }

  function applyGlow(): void {
    glowFrame = 0;
    if (!glowTarget) {
      return;
    }
    const rect = glowTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const localX = (pointerX - rect.left) / rect.width;
    const localY = (pointerY - rect.top) / rect.height;
    // Percentages drive the glow; normalized -0.5..0.5 coordinates drive cover
    // parallax so cards never write their own pointer logic.
    const px = Math.min(Math.max(localX - 0.5, -0.5), 0.5);
    const py = Math.min(Math.max(localY - 0.5, -0.5), 0.5);
    glowTarget.style.setProperty('--mx', `${(localX * 100).toFixed(2)}%`);
    glowTarget.style.setProperty('--my', `${(localY * 100).toFixed(2)}%`);
    glowTarget.style.setProperty('--px', px.toFixed(3));
    glowTarget.style.setProperty('--py', py.toFixed(3));
    glowTarget.style.setProperty('--glow', '1');
  }

  function clearGlow(): void {
    if (glowFrame !== 0) {
      browser.cancelAnimationFrame(glowFrame);
      glowFrame = 0;
    }
    if (glowTarget) {
      glowTarget.style.setProperty('--glow', '0');
      glowTarget.style.setProperty('--px', '0');
      glowTarget.style.setProperty('--py', '0');
      glowTarget = null;
    }
  }

  /** Touch and reduced-motion never move the glow: pin the parallax inputs to 0. */
  function resetPointerVars(): void {
    doc.querySelectorAll<HTMLElement>('[data-acrylic]').forEach((element) => {
      element.style.setProperty('--px', '0');
      element.style.setProperty('--py', '0');
    });
  }

  function onPointerMove(event: PointerEvent): void {
    if (reduceMotion || coarsePointer) {
      return;
    }
    const sheet = findSheet(event.target);
    if (!sheet) {
      clearGlow();
      return;
    }
    if (sheet !== glowTarget) {
      clearGlow();
      glowTarget = sheet;
    }
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (glowFrame === 0) {
      glowFrame = browser.requestAnimationFrame(applyGlow);
    }
  }

  function onPointerDown(event: PointerEvent): void {
    const sheet = findSheet(event.target);
    if (sheet) {
      pressedSheet = sheet;
      setPress(sheet, 1);
    }
  }

  function onPointerUp(event: PointerEvent): void {
    // Release the sheet captured on pointerdown even when the release happens
    // outside of it (or over a child that is no longer inside a sheet).
    if (pressedSheet) {
      setPress(pressedSheet, 0);
      pressedSheet = null;
      return;
    }
    const sheet = findSheet(event.target);
    if (sheet) {
      setPress(sheet, 0);
    }
  }

  function onPointerOut(event: PointerEvent): void {
    const sheet = findSheet(event.target);
    if (sheet && sheet === glowTarget) {
      clearGlow();
    }
  }

  function onPointerLeave(): void {
    clearGlow();
    releaseAll();
  }

  if (reduceMotion || coarsePointer) {
    resetPointerVars();
  }

  doc.addEventListener('pointermove', onPointerMove, { passive: true });
  doc.addEventListener('pointerdown', onPointerDown, { passive: true });
  doc.addEventListener('pointerup', onPointerUp, { passive: true });
  doc.addEventListener('pointercancel', onPointerUp, { passive: true });
  doc.addEventListener('pointerout', onPointerOut, { passive: true });
  doc.addEventListener('pointerleave', onPointerLeave, { passive: true });
}

let started = false;

function start(): void {
  if (started || typeof document === 'undefined') {
    return;
  }
  started = true;
  initAcrylic();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}
