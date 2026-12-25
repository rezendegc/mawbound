/** Which key, mouse button or pad button does what. Codes are `K<keyCode>` and `M<button>`. */
import { ACTIONS, type ActionId } from '../data/options';

export interface Bindings {
  keys: Record<ActionId, string>;
  pad: Partial<Record<ActionId, number[]>>;
}

export const defaultBindings = (): Bindings => ({
  keys: Object.fromEntries(ACTIONS.map((a) => [a.id, a.key])) as Bindings['keys'],
  pad: Object.fromEntries(ACTIONS.flatMap((a) => (a.pad ? [[a.id, [...a.pad]]] : []))) as Bindings['pad'],
});

const NAMED: Record<number, string> = {
  8: 'BACKSPACE', 9: 'TAB', 13: 'ENTER', 16: 'SHIFT', 20: 'CAPS', 32: 'SPACE', 33: 'PAGE UP', 34: 'PAGE DOWN',
  35: 'END', 36: 'HOME', 37: 'LEFT ARROW', 38: 'UP ARROW', 39: 'RIGHT ARROW', 40: 'DOWN ARROW', 45: 'INSERT', 46: 'DELETE',
  106: 'NUM TIMES', 107: 'NUM +', 109: 'NUM -', 110: 'NUM .', 111: 'NUM /', 186: 'SEMICOLON', 187: 'EQUALS', 188: ',',
  189: '-', 190: '.', 191: '/', 192: 'BACKQUOTE', 219: 'LEFT BRACKET', 220: 'BACKSLASH', 221: 'RIGHT BRACKET', 222: 'QUOTE',
};
/** Escape leaves menus; Ctrl, Alt and the system keys would fire browser shortcuts. */
const RESERVED = new Set([0, 17, 18, 27, 91, 92, 93, 116, 122, 123, 224]);
const MOUSE = ['CLICK', 'MIDDLE CLICK', 'RIGHT CLICK'];
const PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LEFT STICK PRESS', 'RIGHT STICK PRESS',
  'D-PAD UP', 'D-PAD DOWN', 'D-PAD LEFT', 'D-PAD RIGHT'];

export function bindable(code: string): boolean {
  const n = Number(code.slice(1));
  if (!/^[KM]\d+$/.test(code)) return false;
  return code.startsWith('M') ? n < MOUSE.length : !RESERVED.has(n) && n < 256;
}

export function keyName(code: string): string {
  const n = Number(code.slice(1));
  if (code.startsWith('M')) return MOUSE[n] ?? `MOUSE ${n}`;
  if ((n >= 48 && n <= 57) || (n >= 65 && n <= 90)) return String.fromCharCode(n);
  if (n >= 96 && n <= 105) return `NUM ${n - 96}`;
  if (n >= 112 && n <= 123) return `F${n - 111}`;
  return NAMED[n] ?? `KEY ${n}`;
}

export const padName = (button: number): string => PADS[button] ?? `BUTTON ${button}`;

/** Binds a key. Whoever had it gets the old one. False if the key may not be used. */
export function rebindKey(b: Bindings, action: ActionId, code: string): boolean {
  if (!bindable(code)) return false;
  const old = b.keys[action];
  for (const a of ACTIONS) if (b.keys[a.id] === code) b.keys[a.id] = old;
  b.keys[action] = code;
  return true;
}

export function rebindPad(b: Bindings, action: ActionId, button: number): boolean {
  const old = b.pad[action];
  if (!old || !Number.isInteger(button) || button < 0 || button > 15) return false;
  for (const a of ACTIONS) {
    const own = b.pad[a.id];
    if (a.id === action || !own?.includes(button)) continue;
    const rest = own.filter((n) => n !== button);
    b.pad[a.id] = rest.length ? rest : [...old];
  }
  b.pad[action] = [button];
  return true;
}

export const actionFor = (b: Bindings, code: string): ActionId | null =>
  ACTIONS.find((a) => b.keys[a.id] === code)?.id ?? null;

/** Replaces `{action}` with the bound key or button, and `{move}` with the four movement keys. */
export function fillKeys(template: string, b: Bindings, pad = false): string {
  return template.replace(/\{(\w+)\}/g, (all, name: string) => {
    if (name === 'move') {
      if (pad) return 'LEFT STICK';
      const four = (['up', 'left', 'down', 'right'] as const).map((id) => keyName(b.keys[id]));
      return four.join(four.every((k) => k.length === 1) ? '' : '/');
    }
    const id = ACTIONS.find((a) => a.id === name)?.id;
    if (!id) return all;
    const button = pad ? b.pad[id]?.[0] : undefined;
    return button === undefined ? keyName(b.keys[id]) : padName(button);
  });
}
