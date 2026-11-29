// src/scripts/acrylic.ts — 共享亚克力物理引擎。客户端运行。
export interface AcrylicEngineOptions {
  reduceMotion?: boolean;
  coarsePointer?: boolean;
}

interface SheetState {
  press: number;
  velocity: number;
  target: number;
  frame: number | null;
  lastTime: number;
  px: number;
  py: number;
  fx: number;
  fy: number;
  fvx: number;
  fvy: number;
  fieldFrame: number | null;
  fieldLast: number;
  active: boolean;
}

const REST_DELTA = 0.001;
const FIELD_REST_DELTA = 0.0005;
const MAX_FRAME_SECONDS = 0.032;
const SCROLL_SETTLE_MS = 120;

let activeSheet: HTMLElement | null = null;

function readNumber(styles: CSSStyleDeclaration, property: string, fallback: number): number {
  const value = Number.parseFloat(styles.getPropertyValue(property));
  return Number.isFinite(value) ? value : fallback;
}

function findSheet(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>('[data-acrylic]');
}

export function initAcrylic(doc: Document = document, options: AcrylicEngineOptions = {}): void {
  const win = doc.defaultView;
  if (!win) return;
  const browser: Window = win;

  const reduceMotion = options.reduceMotion ?? browser.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = browser.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
  const coarsePointer = options.coarsePointer ?? !hasFinePointer;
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
  const activePointers = new Map<number, HTMLElement>();
  let pointerX = 0;
  let pointerY = 0;
  let pointerKnown = false;
  let scrollFrame = 0;
  let scrollTimer = 0;

  function stateFor(element: HTMLElement): SheetState {
    let state = states.get(element);
    if (!state) {
      state = { press: 0, velocity: 0, target: 0, frame: null, lastTime: 0, px: 0, py: 0, fx: 0, fy: 0, fvx: 0, fvy: 0, fieldFrame: null, fieldLast: 0, active: false };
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

  function deactivateActive(): void {
    if (!activeSheet) return;
    const element = activeSheet;
    const state = stateFor(element);
    state.active = false; state.px = 0; state.py = 0; state.fx = 0; state.fy = 0; state.fvx = 0; state.fvy = 0; state.fieldLast = 0;
    if (state.fieldFrame !== null) { browser.cancelAnimationFrame(state.fieldFrame); state.fieldFrame = null; }
    resetField(element);
    activeSheet = null;
  }

  function activate(element: HTMLElement): void {
    if (!fieldEnabled || activeSheet === element) return;
    deactivateActive();
    activeSheet = element;
    element.style.willChange = 'transform';
  }

  function writeField(element: HTMLElement, state: SheetState): void {
    const d = Math.min(Math.hypot(state.fx, state.fy), 1);
    const pressure = 0.45 + 0.55 * (1 - d);
    const isCard = element.getAttribute('data-magnet') === 'card';
    const depth = Number.parseInt(element.getAttribute('data-magnet-depth') ?? '1', 10);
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

  function updateFieldTarget(element: HTMLElement, clientX: number, clientY: number): void {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const state = stateFor(element);
    state.active = true;
    state.px = Math.min(Math.max(((clientX - rect.left) / rect.width) * 2 - 1, -1), 1);
    state.py = Math.min(Math.max(((clientY - rect.top) / rect.height) * 2 - 1, -1), 1);
    startField(element, state);
  }

  function tickField(element: HTMLElement, state: SheetState, now: number): void {
    if (state.fieldLast === 0) state.fieldLast = now;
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
      state.fx = state.px; state.fy = state.py; state.fvx = 0; state.fvy = 0; state.fieldFrame = null; state.fieldLast = 0;
      if (state.active && activeSheet === element) writeField(element, state);
      return;
    }
    if (activeSheet === element) writeField(element, state);
    state.fieldFrame = browser.requestAnimationFrame((time) => tickField(element, state, time));
  }

  function startField(element: HTMLElement, state: SheetState): void {
    if (state.fieldFrame === null) {
      state.fieldLast = 0;
      state.fieldFrame = browser.requestAnimationFrame((time) => tickField(element, state, time));
    }
  }

  function step(element: HTMLElement, state: SheetState, now: number): void {
    if (state.lastTime === 0) state.lastTime = now;
    const delta = Math.min((now - state.lastTime) / 1000, MAX_FRAME_SECONDS);
    state.lastTime = now;
    const displacement = state.press - state.target;
    const k = state.target === 1 ? pressStiffness : stiffness;
    const c = state.target === 1 ? pressDamping : damping;
    state.velocity += (-k * displacement - c * state.velocity) * delta;
    state.press += state.velocity * delta;
    const settled = Math.abs(state.press - state.target) < REST_DELTA && Math.abs(state.velocity) < REST_DELTA;
    if (settled) {
      state.press = state.target; state.velocity = 0; state.frame = null; writePress(element, state.press);
      return;
    }
    writePress(element, state.press);
    state.frame = browser.requestAnimationFrame((time) => step(element, state, time));
  }

  function setPress(element: HTMLElement, target: number): void {
    const state = stateFor(element);
    state.target = target;
    if (reduceMotion || coarsePointer) {
      if (state.frame !== null) { browser.cancelAnimationFrame(state.frame); state.frame = null; }
      state.press = target; state.velocity = 0; writePress(element, target); return;
    }
    if (state.frame === null) {
      state.lastTime = 0;
      state.frame = browser.requestAnimationFrame((time) => step(element, state, time));
    }
  }

  function releaseAll(): void {
    activePointers.clear();
    doc.querySelectorAll<HTMLElement>('[data-acrylic]').forEach((element) => {
      if (states.has(element)) setPress(element, 0);
    });
  }

  function clearAll(): void { deactivateActive(); releaseAll(); }

  function onPointerMove(event: PointerEvent): void {
    pointerX = event.clientX; pointerY = event.clientY; pointerKnown = true;
    if (!fieldEnabled) return;
    const sheet = findSheet(event.target);
    if (sheet) { activate(sheet); updateFieldTarget(sheet, event.clientX, event.clientY); return; }
    if (activePointers.size === 0) deactivateActive();
  }

  function onPointerOver(event: PointerEvent): void {
    if (!fieldEnabled) return;
    const sheet = findSheet(event.target);
    if (sheet) { activate(sheet); updateFieldTarget(sheet, event.clientX, event.clientY); }
  }

  function onPointerDown(event: PointerEvent): void {
    pointerX = event.clientX; pointerY = event.clientY; pointerKnown = true;
    const sheet = findSheet(event.target);
    if (!sheet) return;
    activePointers.set(event.pointerId, sheet);
    if (fieldEnabled) { activate(sheet); updateFieldTarget(sheet, event.clientX, event.clientY); }
    setPress(sheet, 1);
  }

  function onPointerUp(event: PointerEvent): void {
    const sheet = activePointers.get(event.pointerId) ?? findSheet(event.target);
    if (!sheet) return;
    activePointers.delete(event.pointerId);
    setPress(sheet, 0);
    let isStillPressed = false;
    for (const pressed of activePointers.values()) { if (pressed === sheet) { isStillPressed = true; break; } }
    if (!isStillPressed) {
      const hoveredTarget = doc.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-acrylic]');
      if (hoveredTarget) { activate(hoveredTarget); updateFieldTarget(hoveredTarget, event.clientX, event.clientY); }
      else deactivateActive();
    }
  }

  function onPointerOut(event: PointerEvent): void {
    const sheet = findSheet(event.target);
    let hasActivePointer = false;
    for (const pressed of activePointers.values()) { if (pressed === sheet) { hasActivePointer = true; break; } }
    if (sheet && sheet === activeSheet && !hasActivePointer) {
      if (event.relatedTarget && sheet.contains(event.relatedTarget as Node)) return;
      deactivateActive();
    }
  }

  function onPointerLeave(): void { clearAll(); }
  function onWindowBlur(): void { clearAll(); }
  function onVisibilityChange(): void { if (doc.visibilityState === 'hidden') clearAll(); }

  function onScroll(): void {
    if (!fieldEnabled) return;
    if (scrollFrame === 0) {
      scrollFrame = browser.requestAnimationFrame(() => {
        scrollFrame = 0;
        if (activePointers.size === 0) deactivateActive();
      });
    }
    if (scrollTimer !== 0) browser.clearTimeout(scrollTimer);
    scrollTimer = browser.setTimeout(() => {
      scrollTimer = 0;
      if (!fieldEnabled || activePointers.size > 0 || !pointerKnown) return;
      const target = doc.elementFromPoint(pointerX, pointerY)?.closest<HTMLElement>('[data-acrylic]');
      if (target) { activate(target); updateFieldTarget(target, pointerX, pointerY); }
    }, SCROLL_SETTLE_MS);
  }

  const onAstroBeforeSwap = () => { clearAll(); activeSheet = null; };
  doc.addEventListener('astro:before-swap', onAstroBeforeSwap);

  if (fieldEnabled) doc.querySelectorAll<HTMLElement>('[data-acrylic]').forEach(resetField);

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
  if (started || typeof document === 'undefined') return;
  started = true;
  initAcrylic();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
