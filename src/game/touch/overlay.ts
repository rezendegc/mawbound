/** The on-screen joystick and buttons, as page elements over the game. Styles are in index.html. */
import type * as Phaser from 'phaser';
import { stickVector, type TouchButton, type TouchSpec } from '../../core/touch';
import { ARROW_SIZE, PLACES, STICK } from '../../data/touch';
import { touchInput } from './input';
import { touchMode } from './mode';

const units = (n: number) => `calc(var(--u) * ${n})`;
const inset = (side: string, n: number) => `calc(env(safe-area-inset-${side}) + var(--u) * ${n})`;
/** Arrow places around a cross, in arrow sizes from its bottom left. */
const CROSS = { left: [0, 1], up: [1, 2], down: [1, 0], right: [2, 1] } as const;

let root: HTMLElement | null = null;
let zone: HTMLElement;
let base: HTMLElement;
let knob: HTMLElement;
const elements = new Map<string, HTMLElement>();
/** Something asked for controls since the last step. */
let asked = false;
let shown = '';
let stickFinger: number | null = null;

function element(className: string, parent: HTMLElement): HTMLElement {
  const e = document.createElement('div');
  e.className = className;
  parent.append(e);
  return e;
}

/** A button that reports its press at once and stays held until the finger lifts. */
function pressable(id: string): HTMLElement {
  let e = elements.get(id);
  if (e) return e;
  e = element('touch-button', root!);
  e.dataset.id = id;
  const release = () => {
    touchInput.held.delete(id);
    e!.classList.remove('down');
  };
  e.addEventListener('pointerdown', (event) => {
    e!.setPointerCapture(event.pointerId);
    e!.classList.add('down');
    touchInput.held.add(id);
    touchInput.press(id);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(type, release);
  elements.set(id, e);
  return e;
}

function releaseStick(): void {
  stickFinger = null;
  touchInput.stick.x = touchInput.stick.y = 0;
  base.style.cssText = '';
  knob.style.transform = '';
}

/** The stick sits wherever the thumb comes down. */
function buildStick(): void {
  zone = element('touch-zone', root!);
  base = element('touch-base', zone);
  knob = element('touch-knob', base);
  let from = { x: 0, y: 0 };
  zone.addEventListener('pointerdown', (e) => {
    if (stickFinger !== null) return;
    stickFinger = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY };
    const box = zone.getBoundingClientRect();
    base.style.left = `${e.clientX - box.left}px`;
    base.style.top = `${e.clientY - box.top}px`;
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickFinger) return;
    const radius = base.offsetWidth / 2 || STICK.radius;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    Object.assign(touchInput.stick, stickVector(dx, dy, radius));
    const far = Math.max(1, Math.hypot(dx, dy) / radius);
    knob.style.transform = `translate(${dx / far}px, ${dy / far}px)`;
  });
  const lift = (e: PointerEvent) => { if (e.pointerId === stickFinger) releaseStick(); };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(type, lift);
}

function paint(b: TouchButton): void {
  const e = pressable(b.id);
  const place: { right: number; bottom: number; size: number; top?: boolean } = PLACES[b.id];
  Object.assign(e.style, {
    display: 'flex', left: '', width: units(place.size), height: units(place.size), right: inset('right', place.right),
    bottom: place.top ? '' : inset('bottom', place.bottom), top: place.top ? inset('top', place.bottom) : '',
  });
  e.style.setProperty('--fill', `${Math.round(b.fill * 100)}%`);
  e.classList.toggle('ready', b.ready);
  e.classList.toggle('active', b.active);
  e.classList.toggle('stolen', b.stolen);
  e.replaceChildren(b.label, ...(b.note ? [Object.assign(document.createElement('small'), { textContent: b.note })] : []));
}

function paintArrow(side: keyof typeof CROSS): void {
  const e = pressable(side);
  const [x, y] = CROSS[side];
  Object.assign(e.style, {
    display: 'flex', width: units(ARROW_SIZE), height: units(ARROW_SIZE), right: '', top: '',
    left: inset('left', 14 + x * ARROW_SIZE), bottom: inset('bottom', 12 + y * ARROW_SIZE),
  });
  e.classList.add('ready', 'arrow');
}

function apply(spec: TouchSpec | null): void {
  const key = spec ? JSON.stringify(spec) : '';
  if (key === shown) return;
  shown = key;
  const wanted = new Set<string>(spec ? [...spec.arrows, ...spec.buttons.map((b) => b.id)] : []);
  for (const [id, e] of elements) {
    if (wanted.has(id)) continue;
    e.style.display = 'none';
    e.classList.remove('down');
    touchInput.held.delete(id);
  }
  zone.style.display = spec?.stick ? 'block' : 'none';
  if (!spec?.stick) releaseStick();
  spec?.arrows.forEach(paintArrow);
  spec?.buttons.forEach(paint);
}

/** Shows these controls for this frame. Whatever stops asking takes them off the screen. */
export function showTouch(spec: TouchSpec): void {
  if (!root) return;
  asked = true;
  apply(spec);
}

export function installTouchOverlay(game: Phaser.Game): void {
  if (!touchMode) return;
  root = element('', document.body);
  root.id = 'touch';
  buildStick();
  // Phaser also listens on the window: a finger on a control must not count as a tap on the game.
  for (const type of ['touchstart', 'touchend', 'touchmove', 'touchcancel', 'mousedown', 'mouseup']) {
    root.addEventListener(type, (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
  }
  apply({ stick: false, arrows: [], buttons: [] });
  game.events.on('poststep', () => {
    if (!asked) apply(null);
    asked = false;
  });
}
