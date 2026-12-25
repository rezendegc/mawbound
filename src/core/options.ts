/** The player's settings. Kept apart from the save, so a new game or an import leaves them alone. */
import { ACTIONS, RANGES } from '../data/options';
import { bindable, defaultBindings, rebindKey, rebindPad, type Bindings } from './bindings';

export const OPTIONS_VERSION = 1;

export interface Options {
  version: number;
  sfx: number;
  music: number;
  mute: boolean;
  delay: number;
  speed: number;
  extraHearts: number;
  shake: number;
  outline: number;
  colors: number;
  lessFlash: boolean;
  hitbox: boolean;
  holdAttack: boolean;
  cageHold: boolean;
  wideLanes: boolean;
  bindings: Bindings;
}

export type NumberOption = keyof typeof RANGES;
export type ToggleOption = 'mute' | 'lessFlash' | 'hitbox' | 'holdAttack' | 'cageHold' | 'wideLanes';

export const defaultOptions = (): Options => ({
  version: OPTIONS_VERSION, sfx: 80, music: 60, mute: false, delay: 0, speed: 100, extraHearts: 0, shake: 100,
  outline: 1, colors: 0, lessFlash: false, hitbox: false, holdAttack: false, cageHold: false, wideLanes: false,
  bindings: defaultBindings(),
});

const snap = (name: NumberOption, value: number): number => {
  const { min, max, step } = RANGES[name];
  return Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
};

/** One step left or right. With `wrap`, past the end starts over. */
export function stepOption(o: Options, name: NumberOption, dir: number, wrap = false): void {
  const { min, max, step } = RANGES[name];
  const next = o[name] + dir * step;
  o[name] = wrap && next > max ? min : wrap && next < min ? max : snap(name, next);
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads stored settings; anything missing or broken becomes the default. */
export function parseOptions(text: string | null): Options {
  const o = defaultOptions();
  let raw: unknown;
  try {
    raw = text ? JSON.parse(text) : null;
  } catch {
    return o;
  }
  if (!isObject(raw)) return o;
  for (const name of Object.keys(RANGES) as NumberOption[]) {
    const v = raw[name];
    if (typeof v === 'number' && Number.isFinite(v)) o[name] = snap(name, v);
  }
  for (const name of ['mute', 'lessFlash', 'hitbox', 'holdAttack', 'cageHold', 'wideLanes'] as const) o[name] = raw[name] === true;
  const bindings = isObject(raw.bindings) ? raw.bindings : {};
  const keys = isObject(bindings.keys) ? bindings.keys : {};
  const pad = isObject(bindings.pad) ? bindings.pad : {};
  for (const { id } of ACTIONS) {
    const code = keys[id];
    if (typeof code === 'string' && bindable(code)) rebindKey(o.bindings, id, code);
    const buttons = Array.isArray(pad[id]) ? (pad[id] as unknown[]) : [];
    const valid = buttons.filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 15);
    if (valid.length && rebindPad(o.bindings, id, valid[0]!)) o.bindings.pad[id] = valid;
  }
  return o;
}
