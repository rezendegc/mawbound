import { describe, expect, it } from 'vitest';
import type { AbilitySlot } from '../src/core/abilities';
import { attackInput, facing, fightControls, isTouchDevice, stickVector, touchWords, touchZoom, type FightState } from '../src/core/touch';
import { ABILITIES } from '../src/data/abilities';
import { HINTS } from '../src/data/prologue';
import { STICK, TOUCH_FIGHT_HINT } from '../src/data/touch';

const FONT = /^[0-9A-Z !\-/:.,+>%?'()]*$/;

const slot = (id: AbilitySlot['id'], name: string): AbilitySlot => ({ id, key: '', name, fill: 1, ready: true, active: false });
const state: FightState = {
  dash: { max: 1, charges: 1, progress: 1 }, focus: 0.5, burstCost: 1, dawning: false, slots: [], canSwap: false,
  costs: { heavy: 0.25, spells: 0.4 }, locked: null,
};
const ids = (s: FightState) => fightControls(s).buttons.map((b) => b.id);

describe('touch detection and stick', () => {
  it('is on only where the main pointer is a finger', () => {
    expect(isTouchDevice({ coarsePointer: true })).toBe(true);
    expect(isTouchDevice({ coarsePointer: false })).toBe(false);
  });

  it('turns a drag into movement of length 0 to 1', () => {
    expect(stickVector(0, 0, 50)).toEqual({ x: 0, y: 0 });
    expect(stickVector(50 * STICK.dead * 0.5, 0, 50)).toEqual({ x: 0, y: 0 });
    expect(stickVector(300, 0, 50)).toEqual({ x: 1, y: 0 });
    const down = stickVector(0, 50 * (STICK.dead + STICK.full) / 2, 50);
    expect(down.y).toBeCloseTo(0.5);
  });

  it('faces the way last moved', () => {
    expect(facing(1, 0, 0)).toBe(1);
    expect(facing(1, -1, 0)).toBe(Math.PI);
    expect(facing(1, 0, 1)).toBe(Math.PI / 2);
  });
});

describe('attacking', () => {
  it('leaves attack behaviour as it was with touch mode off', () => {
    for (const attacking of [false, true]) {
      for (const charging of [false, true]) {
        for (const holdAttack of [false, true]) {
          expect(attackInput(false, { attacking, charging }, holdAttack)).toEqual({
            press: holdAttack && attacking, charge: charging || (!holdAttack && attacking),
          });
        }
      }
    }
  });

  it('always attacks in touch mode and charges only on the heavy button', () => {
    expect(attackInput(true, { attacking: false, charging: false }, false)).toEqual({ press: true, charge: false });
    expect(attackInput(true, { attacking: false, charging: true }, true)).toEqual({ press: true, charge: true });
  });
});

describe('buttons in a fight', () => {
  it('shows only what the player has', () => {
    expect(ids(state)).toEqual(['dash', 'burst', 'pause']);
    expect(ids({ ...state, dash: { max: 0, charges: 0, progress: 1 } })).toEqual(['burst', 'pause']);
    const all = [slot('heavy', 'HEAVY'), slot('parry', 'PARRY'), slot('spells', 'NOVA'), slot('dawn', 'DAWN')];
    expect(ids({ ...state, slots: all, canSwap: true })).toEqual(['dash', 'burst', 'heavy', 'parry', 'spell', 'dawn', 'swap', 'pause']);
  });

  it('marks a stolen ability and shows cost and charge', () => {
    const got = fightControls({ ...state, slots: [{ ...slot('parry', 'STOLEN'), ready: false, fill: 0 }] }).buttons;
    expect(got.find((b) => b.id === 'parry')).toMatchObject({ stolen: true, ready: false });
    expect(got.find((b) => b.id === 'burst')).toMatchObject({ note: '100%', fill: 0.5, ready: false });
  });

  it('gives a set piece the controls it uses', () => {
    const lanes = fightControls({ ...state, locked: { keys: ['{left}', '{right}', '{dash}'], steps: true } });
    expect(lanes).toMatchObject({ stick: false, arrows: ['left', 'right'] });
    expect(lanes.buttons.map((b) => b.id)).toEqual(['dash', 'pause']);
    const rally = fightControls({ ...state, locked: { keys: ['{parry}'], steps: false } });
    expect(rally).toMatchObject({ stick: false, arrows: [] });
    expect(rally.buttons.map((b) => b.id)).toEqual(['parry', 'pause']);
    expect(fightControls({ ...state, locked: { keys: ['{up}', '{left}'], steps: false } }).stick).toBe(true);
  });
});

describe('words and picture', () => {
  it('names touch controls in the font', () => {
    const lines = [...ABILITIES.map((a) => touchWords(a.text)), ...HINTS.map((h) => h.touch ?? `${touchWords(h.keys)}: ${h.text}`), TOUCH_FIGHT_HINT];
    for (const line of lines) expect(line).toMatch(FONT);
    expect(touchWords('HOLD {attack}, THEN LET GO')).toBe('HOLD HEAVY, THEN LET GO');
  });

  it('keeps whole screen pixels when that still nearly fills', () => {
    expect(touchZoom(1.444, 3)).toBeCloseTo(4 / 3);
    expect(touchZoom(1.6, 1)).toBe(1.6);
  });
});
