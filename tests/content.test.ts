import { describe, expect, it } from 'vitest';
import { COSMETIC_KINDS, COSMETICS } from '../src/data/cosmetics';
import { SLOTS } from '../src/data/equipment';
import { ITEMS, RARITIES, RULES } from '../src/data/items';

const MAPS = [1, 2, 3, 4, 5, 6];
/** What the in-game font can draw. */
const FONT = /^[0-9A-Z !\-/:.,+>%?'()]+$/;

describe('item pool', () => {
  it('has 15 per map, 3 per slot, with every rarity', () => {
    expect(ITEMS).toHaveLength(90);
    for (const map of MAPS) {
      const pool = ITEMS.filter((i) => i.map === map);
      for (const slot of SLOTS) expect(pool.filter((i) => i.slot === slot), `${map} ${slot}`).toHaveLength(3);
      expect(new Set(pool.map((i) => i.rarity))).toEqual(new Set(RARITIES));
    }
  });

  it('has unique ids and names that fit the screen', () => {
    for (const list of [ITEMS, COSMETICS]) {
      expect(new Set(list.map((i) => i.id)).size).toBe(list.length);
      expect(new Set(list.map((i) => i.name)).size).toBe(list.length);
      for (const i of list) {
        expect(i.name.length, i.name).toBeLessThanOrEqual(24);
        expect(i.text.length, i.text).toBeLessThanOrEqual(70);
        expect(`${i.name} ${i.text}`).toMatch(FONT);
      }
    }
  });

  it('uses only effects that exist, within "Skill first"', () => {
    const traits = ['dashDistance', 'grazeRange', 'closeRange', 'burstRadius', 'hurtClear', 'knockback', 'startFocus', 'burstCost'];
    for (const i of ITEMS) {
      expect(!!(i.traits || i.rule || i.hearts), i.name).toBe(true);
      for (const key of Object.keys(i.traits ?? {})) expect(traits).toContain(key);
      if (i.rule) expect(Object.keys(RULES)).toContain(i.rule);
      if (i.hearts) expect(i.slot, i.name).toBe('armor');
      // One per slot is worn, so this keeps the Burst cost from being discounted twice.
      if (i.traits?.burstCost) expect(i.slot, i.name).toBe('relic');
    }
  });

  it('has 40 cosmetics of every kind', () => {
    expect(COSMETICS).toHaveLength(40);
    expect(new Set(COSMETICS.map((c) => c.kind))).toEqual(new Set(COSMETIC_KINDS));
  });
});
