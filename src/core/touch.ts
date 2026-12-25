/** Touch mode: the decisions that need no screen. */
import { STICK, TOUCH_SHARP_MIN, TOUCH_WORDS, type TouchButtonId } from '../data/touch';
import type { AbilitySlot } from './abilities';
import type { LaneKey } from './setpieces/chart';

/** Phones and tablets: the main pointer is a finger. A laptop with a touch screen reports its mouse first. */
export const isTouchDevice = (device: { coarsePointer: boolean }): boolean => device.coarsePointer;

/** Movement from a thumb dragged (dx, dy) from where the stick sits. Length 0 to 1. */
export function stickVector(dx: number, dy: number, radius: number): { x: number; y: number } {
  const length = Math.hypot(dx, dy);
  const share = Math.min(1, (length / radius - STICK.dead) / (STICK.full - STICK.dead));
  if (share <= 0) return { x: 0, y: 0 };
  return { x: (dx / length) * share, y: (dy / length) * share };
}

/** The angle last moved in; standing still keeps it. */
export const facing = (before: number, x: number, y: number): number => (x || y ? Math.atan2(y, x) : before);

/**
 * What the attack and heavy buttons do this frame. In touch mode the player always attacks, and the
 * heavy strike has its own button. Otherwise it is as the options say.
 */
export function attackInput(touch: boolean, held: { attacking: boolean; charging: boolean }, holdAttack: boolean): { press: boolean; charge: boolean } {
  if (touch) return { press: true, charge: held.charging };
  return { press: holdAttack && held.attacking, charge: held.charging || (!holdAttack && held.attacking) };
}

/** CSS pixels per game pixel: whole screen pixels if that still nearly fills, else the exact fit. */
export function touchZoom(fit: number, pixelRatio: number): number {
  const whole = Math.floor(fit * pixelRatio) / pixelRatio;
  return whole >= fit * TOUCH_SHARP_MIN ? whole : fit;
}

/** A key hint with touch names in place of keys. */
export function touchWords(template: string): string {
  return template.replace(/HOLD \{attack\}/g, 'HOLD {heavy}')
    .replace(/\{(\w+)\}/g, (all, name: string) => TOUCH_WORDS[name] ?? all);
}

export interface TouchButton {
  id: TouchButtonId;
  label: string;
  /** Small text under the label, such as a Focus cost. */
  note?: string;
  /** 0 to 1 as it becomes ready. */
  fill: number;
  ready: boolean;
  active: boolean;
  stolen: boolean;
}

export interface TouchSpec {
  stick: boolean;
  /** Direction buttons, for set pieces that step or mash. */
  arrows: readonly LaneKey[];
  buttons: readonly TouchButton[];
}

export const button = (id: TouchButtonId, label: string, more: Partial<TouchButton> = {}): TouchButton =>
  ({ id, label, fill: 1, ready: true, active: false, stolen: false, ...more });

export interface FightState {
  dash: { max: number; charges: number; progress: number };
  /** 0 to 1, and the Burst's cost on the same scale. */
  focus: number;
  burstCost: number;
  dawning: boolean;
  slots: readonly AbilitySlot[];
  /** Two weapons are carried. */
  canSwap: boolean;
  /** Focus costs on a 0 to 1 scale. */
  costs: { heavy: number; spells: number };
  /** A set piece has the controls: the keys it uses, and whether directions are pressed one at a time. */
  locked: { keys: readonly string[]; steps: boolean } | null;
}

const SIDES: readonly LaneKey[] = ['up', 'left', 'down', 'right'];
const ACTION: Record<string, TouchButtonId> = { heavy: 'heavy', parry: 'parry', spells: 'spell', dawn: 'dawn' };
const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Which controls a fight shows right now. */
export function fightControls(s: FightState): TouchSpec {
  const pause = button('pause', 'II');
  if (s.locked) {
    const uses = (name: string) => s.locked!.keys.includes(`{${name}}`);
    const own = (['dash', 'parry'] as const).filter(uses).map((id) => button(id, id.toUpperCase()));
    const arrows = s.locked.steps ? SIDES.filter(uses) : [];
    return { stick: !s.locked.steps && SIDES.some(uses), arrows, buttons: [...own, pause] };
  }
  const buttons: TouchButton[] = [];
  const { dash } = s;
  if (dash.max > 0) {
    buttons.push(button('dash', 'DASH', {
      note: dash.max > 1 ? `${dash.charges}` : undefined, fill: dash.charges ? 1 : dash.progress, ready: dash.charges > 0,
    }));
  }
  buttons.push(button('burst', 'BURST', {
    note: s.dawning ? undefined : percent(s.burstCost), fill: s.dawning ? 1 : Math.min(1, s.focus / s.burstCost),
    ready: s.dawning || s.focus >= s.burstCost,
  }));
  for (const slot of s.slots) {
    const id = ACTION[slot.id];
    if (!id) continue;
    const stolen = slot.name === 'STOLEN';
    const cost = slot.id === 'heavy' ? s.costs.heavy : slot.id === 'spells' ? s.costs.spells : 0;
    buttons.push(button(id, slot.name, {
      note: cost && !stolen && !s.dawning ? percent(cost) : undefined,
      // Heavy fills while it is held; before that it is as ready as its cost.
      fill: slot.id === 'heavy' && !stolen && !slot.fill ? 1 : slot.fill, ready: slot.ready, active: slot.active, stolen,
    }));
  }
  if (s.canSwap) buttons.push(button('swap', 'SWAP'));
  return { stick: true, arrows: [], buttons: [...buttons, pause] };
}
