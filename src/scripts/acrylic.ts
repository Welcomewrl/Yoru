/**
 * Shared acrylic interaction engine (see docs/design-language.md §5, §13).
 *
 * One delegated listener set drives every [data-acrylic] sheet:
 * - pointermove/pointerover: the innermost sheet under the pointer becomes the
 *   single active sheet; a small spring (k=700, c=42) smooths the field;
 * - the field loop writes the resolved hover results the CSS consumes:
 *   --px/--py (cover parallax), --magnet, --magnet-pressure, --magnet-gain,
 *   --magnet-tilt-x/--magnet-tilt-y (deg), --magnet-sink (px),
 *   --magnet-transmit and --magnet-angle (deg);
 * - pressing is a separate state: a spring (press k=700/c=42, release
 *   k=520/c=43) writes --press and the CSS composes tilt * (1 - press),
 *   extra sink, scale and transmission damping;
 * - leaving, releasing, scrolling, blur and hidden tabs all return the engine
 *   to rest so at most one element ever carries inline will-change.
 *
 * Touch and reduced-motion never open the field: tilt/transmit stay 0 while the
 * press spring still works (CSS flattens and sinks the plate).
 *
 * Components never implement this themselves. The engine is imported once from
 * BaseLayout. Transform and background-color are intentionally not transitioned:
 * the engine writes --press and the field every frame.
 */
export interface AcrylicEngineOptions {
  /** Force the reduced-motion behaviour (no magnet field, instant press). */
  reduceMotion?: boolean;
  /** Force the coarse-pointer behaviour (no magnet field, instant press). */
  coarsePointer?: boolean;
}

interface SheetState {
  press: number;
  velocity: number;
  target: number;
  frame: number | null;
  lastTime: number;
  /** Pointer target position relative to the sheet centre, each in -1..1. */
  px: number;
  py: number;
  /** Smoothed (spring-followed) pointer position used for the field. */
  fx: number;
  fy: number;
  fvx: number;
  fvy: number;
  fieldFrame: number | null;
  fieldLast: number;
  /** Whether the pointer is currently over the sheet. */
  active: boolean;
}

const REST_DELTA = 0.001;
const FIELD_REST_DELTA = 0.0005;
const MAX_FRAME_SECONDS = 0.032;
const SCROLL_SETTLE_MS = 120;

/**
 * Global activation invariant (§13.4.8): at most one sheet is "active" at any
 * time, so at most one element ever has inline will-change and a live field.
 * The engine is a module singleton (imported once from BaseLayout).
 */
let activeSheet: HTMLElement | null = null;

function readNumber(styles: CSSStyleDeclaration, property: string, fallback: number): number {
  const value = Number.parseFloat(styles.getPropertyValue(property));
  return Number.isFinite(value) ? value : fallback;
}

function findSheet(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null;
  }
  return target.closest<HTMLElement>('[data-acrylic]');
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
  const fieldEnabled = !reduceMotion && !coarsePointer;
  const rootStyles = browser.getComputedStyle(doc.documentElement);
  const stiffness = readNumber(rootStyles, '--spring-stiffness', 520);
  const damping = readNumber(rootStyles, '--spring-damping', 43);
  const pressStiffness = readNumber(rootStyles, '--spring-press-stiffness', 700);
  const pressDamping = readNumber(rootStyles, '--spring-press-damping', 42);
  const smoothStiffness = readNumber(rootStyles, '--magnet-smooth-stiffness', 700);
  const smoothDamping = readNumber(rootStyles, '--magnet-smooth-damping', 42);
  const baseTiltCap = readNumber(rootStyles, '--magnet-tilt', 4);
  const cardTiltCap = readNumber(rootStyles, '--magnet-tilt-card', 1.5);
  const depthBase = readNumber(rootStyles, '--magnet-depth', 3.2);
  const depthMax = readNumber(rootStyles, '--magnet-depth-max', 1.4);
  const sinkBase = readNumber(rootStyles, '--magnet-sink', 0.6);

  const states = new WeakMap<HTMLElement, SheetState>();
  let pressedSheet: HTMLElement | null = null;
  let pointerX = 0;
  let pointerY = 0;
  let pointerKnown = false;
  let scrollFrame = 0;
  let scrollTimer = 0;

  function stateFor(element: HTMLElement): SheetState {
    let state = states.get(element);
    if (!state) {
      state = {
        press: 0,
        velocity: 0,
        target: 0,
        frame: null,
        lastTime: 0,
        px: 0,
        py: 0,
        fx: 0,
        fy: 0,
        fvx: 0,
        fvy: 0,
        fieldFrame: null,
        fieldLast: 0,
        active: false,
      };
      states.set(element, state);
    }
    return state;
  }

  function writePress(element: HTMLElement, value: number): void {
    element.style.setProperty('--press', value.toFixed(3));
  }

  function resetField(element: HTMLElement): void {
    element.style.willChange = '';
    element.style.removeProperty('--px');
    element.style.removeProperty('--py');
    element.style.removeProperty('--magnet');
    element.style.removeProperty('--magnet-pressure');
    element.style.removeProperty('--magnet-gain');
    element.style.removeProperty('--magnet-tilt-x');
    element.style.removeProperty('--magnet-tilt-y');
    element.style.removeProperty('--magnet-sink');
    element.style.removeProperty('--magnet-transmit');
    element.style.removeProperty('--magnet-angle');
  }

  /** Drop the field state and inline will-change from the active sheet. */
  function deactivateActive(): void {
    if (!activeSheet) {
      return;
    }
    const element = activeSheet;
    const state = stateFor(element);
    state.active = false;
    state.px = 0;
    state.py = 0;
    state.fx = 0;
    state.fy = 0;
    state.fvx = 0;
    state.fvy = 0;
    state.fieldLast = 0;
    if (state.fieldFrame !== null) {
      browser.cancelAnimationFrame(state.fieldFrame);
      state.fieldFrame = null;
    }
    resetField(element);
    activeSheet = null;
  }

  /**
   * Make `element` the single active sheet: previous one is fully deactivated
   * first, then will-change + field variables are written for the new one.
   */
  function activate(element: HTMLElement): void {
    if (!fieldEnabled || activeSheet === element) {
      return;
    }
    deactivateActive();
    activeSheet = element;
    element.style.willChange = 'transform';
  }

  /**
   * Resolve the hover field (§13.2/§0 v3/§13.4) from the smoothed pointer
   * position:
   * d = |p|, P = .45 + .55(1 - d), depth D = 3.2px * P * d,
   * tilt = atan(D / (0.5 * min(w, h))) capped per element kind,
   * sink = .6px * P, transmit = D / 1.4px.
   *
   * Nested/compact controls tilt less through --magnet-gain (depth 2 = .6,
   * depth 3 = .5, deeper = .4); outputs are quantised (0.05deg / 0.1px) so no
   * sub-pixel jitter reaches the compositor. Press is composed in CSS.
   */
  function writeField(element: HTMLElement, state: SheetState): void {
    const d = Math.min(Math.hypot(state.fx, state.fy), 1);
    const pressure = 0.45 + 0.55 * (1 - d);
    const isCard = element.getAttribute('data-magnet') === 'card';
    const depth = Number.parseInt(element.getAttribute('data-magnet-depth') ?? '1', 10);
    // Depth attenuation (§13.4): nested controls tilt less, containers never tilt.
    const gain = depth >= 4 ? 0.4 : depth === 3 ? 0.5 : depth === 2 ? 0.6 : 1;
    const rect = element.getBoundingClientRect();
    const half = Math.max(0.5 * Math.min(rect.width, rect.height), 1);
    const depthPx = depthBase * pressure * d;
    const tiltCap = isCard ? cardTiltCap : baseTiltCap;
    const rawTilt = Math.min((Math.atan2(depthPx, half) * 180) / Math.PI, tiltCap) * gain;
    const tiltMagnitude = Math.round(rawTilt * 20) / 20;
    const unitX = d > 0 ? state.fx / d : 0;
    const unitY = d > 0 ? state.fy / d : 0;
    const sink = Math.round(sinkBase * pressure * 10) / 10;
    const transmit = Math.min(Math.max(depthPx / depthMax, 0), 1);
    const angle = (Math.atan2(state.fy, state.fx) * 180) / Math.PI;

    state.active = true;
    element.style.setProperty('--px', state.fx.toFixed(3));
    element.style.setProperty('--py', state.fy.toFixed(3));
    element.style.setProperty('--magnet', ((1 - d) ** 2).toFixed(3));
    element.style.setProperty('--magnet-pressure', pressure.toFixed(3));
    element.style.setProperty('--magnet-gain', gain.toFixed(2));
    element.style.setProperty('--magnet-tilt-x', `${(-tiltMagnitude * unitY).toFixed(3)}deg`);
    element.style.setProperty('--magnet-tilt-y', `${(tiltMagnitude * unitX).toFixed(3)}deg`);
    element.style.setProperty('--magnet-sink', `${sink.toFixed(1)}px`);
    element.style.setProperty('--magnet-transmit', transmit.toFixed(3));
    element.style.setProperty('--magnet-angle', `${angle.toFixed(2)}deg`);
  }

  /** Target pointer position for the active sheet, then kick the follow loop. */
  function updateFieldTarget(element: HTMLElement, clientX: number, clientY: number): void {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const state = stateFor(element);
    state.active = true;
    state.px = Math.min(Math.max(((clientX - rect.left) / rect.width) * 2 - 1, -1), 1);
    state.py = Math.min(Math.max(((clientY - rect.top) / rect.height) * 2 - 1, -1), 1);
    startField(element, state);
  }

  function tickField(element: HTMLElement, state: SheetState, now: number): void {
    if (state.fieldLast === 0) {
      state.fieldLast = now;
    }
    const delta = Math.min((now - state.fieldLast) / 1000, MAX_FRAME_SECONDS);
    state.fieldLast = now;

    state.fvx += (-smoothStiffness * (state.fx - state.px) - smoothDamping * state.fvx) * delta;
    state.fvx = Math.max(Math.min(state.fvx, 20), -20);
    state.fx += state.fvx * delta;
    state.fvy += (-smoothStiffness * (state.fy - state.py) - smoothDamping * state.fvy) * delta;
    state.fvy = Math.max(Math.min(state.fvy, 20), -20);
    state.fy += state.fvy * delta;

    const settledX = Math.abs(state.fx - state.px) < FIELD_REST_DELTA && Math.abs(state.fvx) < FIELD_REST_DELTA;
    const settledY = Math.abs(state.fy - state.py) < FIELD_REST_DELTA && Math.abs(state.fvy) < FIELD_REST_DELTA;
    if (settledX && settledY) {
      state.fx = state.px;
      state.fy = state.py;
      state.fvx = 0;
      state.fvy = 0;
      state.fieldFrame = null;
      state.fieldLast = 0;
      if (state.active && activeSheet === element) {
        writeField(element, state);
      }
      return;
    }

    if (activeSheet === element) {
      writeField(element, state);
    }
    state.fieldFrame = browser.requestAnimationFrame((time) => tickField(element, state, time));
  }

  function startField(element: HTMLElement, state: SheetState): void {
    if (state.fieldFrame === null) {
      state.fieldLast = 0;
      state.fieldFrame = browser.requestAnimationFrame((time) => tickField(element, state, time));
    }
  }

  function step(element: HTMLElement, state: SheetState, now: number): void {
    if (state.lastTime === 0) {
      state.lastTime = now;
    }
    const delta = Math.min((now - state.lastTime) / 1000, MAX_FRAME_SECONDS);
    state.lastTime = now;

    const displacement = state.press - state.target;
    // Press and release use separate spring constants (§13.3).
    const k = state.target === 1 ? pressStiffness : stiffness;
    const c = state.target === 1 ? pressDamping : damping;
    state.velocity += (-k * displacement - c * state.velocity) * delta;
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

  function clearAll(): void {
    deactivateActive();
    releaseAll();
  }

  function capturePointer(element: HTMLElement, pointerId: number): void {
    try {
      element.setPointerCapture(pointerId);
    } catch {
      // The pointer may already be released; the press spring still works.
    }
  }

  function releaseCapture(element: HTMLElement, pointerId: number): void {
    try {
      if (element.hasPointerCapture(pointerId)) {
        element.releasePointerCapture(pointerId);
      }
    } catch {
      // Capture may be gone already; nothing to clean up.
    }
  }

  function onPointerMove(event: PointerEvent): void {
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerKnown = true;
    if (!fieldEnabled) {
      return;
    }
    const sheet = findSheet(event.target);
    if (sheet) {
      activate(sheet);
      updateFieldTarget(sheet, event.clientX, event.clientY);
      return;
    }
    if (!pressedSheet) {
      deactivateActive();
    }
  }

  function onPointerOver(event: PointerEvent): void {
    if (!fieldEnabled) {
      return;
    }
    const sheet = findSheet(event.target);
    if (sheet) {
      activate(sheet);
      updateFieldTarget(sheet, event.clientX, event.clientY);
    }
  }

  function onPointerDown(event: PointerEvent): void {
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerKnown = true;
    const sheet = findSheet(event.target);
    if (!sheet) {
      return;
    }
    pressedSheet = sheet;
    capturePointer(sheet, event.pointerId);
    if (fieldEnabled) {
      activate(sheet);
      updateFieldTarget(sheet, event.clientX, event.clientY);
    }
    setPress(sheet, 1);
  }

  function onPointerUp(event: PointerEvent): void {
    const sheet = pressedSheet ?? findSheet(event.target);
    if (!sheet) {
      return;
    }
    releaseCapture(sheet, event.pointerId);
    pressedSheet = null;
    setPress(sheet, 0);
    deactivateActive();
  }

  function onPointerOut(event: PointerEvent): void {
    const sheet = findSheet(event.target);
    if (sheet && sheet === activeSheet && !pressedSheet) {
      deactivateActive();
    }
  }

  function onPointerLeave(): void {
    clearAll();
  }

  function onWindowBlur(): void {
    clearAll();
  }

  function onVisibilityChange(): void {
    if (doc.visibilityState === 'hidden') {
      clearAll();
    }
  }

  function onScroll(): void {
    if (!fieldEnabled) {
      return;
    }
    if (scrollFrame === 0) {
      scrollFrame = browser.requestAnimationFrame(() => {
        scrollFrame = 0;
        if (!pressedSheet) {
          deactivateActive();
        }
      });
    }
    if (scrollTimer !== 0) {
      browser.clearTimeout(scrollTimer);
    }
    scrollTimer = browser.setTimeout(() => {
      scrollTimer = 0;
      if (!fieldEnabled || pressedSheet || !pointerKnown) {
        return;
      }
      const target = doc.elementFromPoint(pointerX, pointerY)?.closest<HTMLElement>('[data-acrylic]');
      if (target) {
        activate(target);
        updateFieldTarget(target, pointerX, pointerY);
      }
    }, SCROLL_SETTLE_MS);
  }

  if (fieldEnabled) {
    // Nothing should start with an inline will-change after a reload.
    doc.querySelectorAll<HTMLElement>('[data-acrylic]').forEach(resetField);
  }

  doc.addEventListener('pointermove', onPointerMove, { passive: true });
  doc.addEventListener('pointerover', onPointerOver, { passive: true });
  doc.addEventListener('pointerdown', onPointerDown, { passive: true });
  doc.addEventListener('pointerup', onPointerUp, { passive: true });
  doc.addEventListener('pointercancel', onPointerUp, { passive: true });
  doc.addEventListener('pointerout', onPointerOut, { passive: true });
  doc.addEventListener('pointerleave', onPointerLeave, { passive: true });
  browser.addEventListener('blur', onWindowBlur);
  doc.addEventListener('visibilitychange', onVisibilityChange);
  browser.addEventListener('scroll', onScroll, { passive: true });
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
