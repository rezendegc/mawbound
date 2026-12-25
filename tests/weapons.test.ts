import { describe, expect, it } from 'vitest';
import type { Circle } from '../src/core/melee';
import { Player } from '../src/core/player';
import { FULL_LOADOUT, giftsOf, grant, holdWeapon } from '../src/core/unlocks';
import { importSave, exportSave, migrate, newSave } from '../src/core/save';
import { ABILITIES, HEAVY, SWAP } from '../src/data/abilities';
import { PLAYER } from '../src/data/player';
import type { WeaponDef } from '../src/data/types';
import { CHAIN, DAGGER, GLAIVE, GRIMOIRE, SPEAR, STAFF, SWORD, WEAPONS } from '../src/data/weapons';

const ROOM = { x: 0, y: 0, width: 800, height: 600 };
const STILL = { moveX: 0, moveY: 0, aim: 0 };
const make = (weapon: WeaponDef, def = PLAYER, blocks = [] as { x: number; y: number; width: number; height: number }[]) =>
  new Player(def, weapon, ROOM, 300, 300, blocks);
const at = (dx: number, dy = 0, radius = 8): Circle => ({ x: 300 + dx, y: 300 + dy, radius });

/** Damage per second against dummies, attacking as fast as the weapon allows. */
function dps(weapon: WeaponDef, dummy: Circle, attackSpeed = 1): number {
  const p = make(weapon, { ...PLAYER, attackSpeed });
  const time = 60;
  let damage = 0;
  for (let t = 0; t < time; t += 1 / 60) {
    p.pressAttack();
    for (const e of p.update(1 / 60, STILL, [dummy])) if (e.type === 'hit') damage += e.damage;
  }
  return damage / time;
}

describe('weapon families', () => {
  it.each(WEAPONS)('$name deals its factor to a dummy, within 5%', (weapon) => {
    const share = dps(weapon, at(weapon.range * 0.85)) / PLAYER.baseDps / weapon.dpsFactor;
    expect(share).toBeGreaterThan(0.95);
    expect(share).toBeLessThan(1.05);
  });

  it.each(WEAPONS)('$name gains no more than attack speed gives', (weapon) => {
    expect(dps(weapon, at(weapon.range * 0.85), 1.25) / dps(weapon, at(weapon.range * 0.85))).toBeLessThan(1.3);
  });

  it('trade damage for reach', () => {
    const order = [DAGGER, SWORD, SPEAR, CHAIN, GLAIVE, STAFF];
    order.slice(1).forEach((w, i) => {
      expect(w.range).toBeGreaterThan(order[i]!.range);
      expect(w.dpsFactor).toBeLessThan(order[i]!.dpsFactor);
    });
    expect(GRIMOIRE.dpsFactor).toBeLessThan(STAFF.dpsFactor);
  });

  it('reach as far as they say', () => {
    for (const w of WEAPONS) {
      expect(dps(w, at(w.range + 6)), w.name).toBeGreaterThan(0);
      expect(dps(w, at(w.range + 20)), w.name).toBe(0);
    }
  });

  it('spear: full damage only at the tip', () => {
    expect(dps(SPEAR, at(20)) / dps(SPEAR, at(48))).toBeCloseTo(SPEAR.tip!.near);
  });

  it('glaive: hits everything on the way out and back, one throw at a time', () => {
    const p = make(GLAIVE);
    const dummies = [at(40), at(90)];
    p.pressAttack();
    let hits = 0;
    for (let i = 0; i < 50; i++) {
      hits += p.update(1 / 60, STILL, dummies).filter((e) => e.type === 'hit').length;
      expect(p.shots.live.length).toBeLessThanOrEqual(1);
    }
    expect(hits).toBe(4);
    // A dash cancels the swing, but the glaive must come back first.
    p.pressAttack();
    p.update(0.15, STILL, []);
    p.pressDash();
    p.update(0.14, STILL, []);
    p.pressAttack();
    p.update(0.05, STILL, []);
    expect(p.swing).toBeNull();
  });

  it('grimoire: strikes the nearest by itself, and a click does nothing', () => {
    const p = make(GRIMOIRE);
    const near = at(-30);
    const events = p.update(0.25, STILL, [at(50), near]);
    expect(events).toMatchObject([{ type: 'hit', target: near }]);
    p.pressAttack();
    p.update(0.02, STILL, []);
    expect(p.swing).toBeNull();
  });
});

describe('Heavy Strike and swapping', () => {
  const heavyDamage = (weapon: WeaponDef) => {
    const p = make(weapon);
    p.pressHeavy(() => true);
    return p.update(0.05, STILL, []).length + p.update(1, STILL, [at(weapon.range * 0.9)])
      .reduce((sum, e) => sum + (e.type === 'hit' && !(weapon.auto && e.damage < 5) ? e.damage : 0), 0);
  };

  it('is worth the same in seconds with every weapon', () => {
    for (const w of WEAPONS) {
      const worth = PLAYER.baseDps * w.dpsFactor * HEAVY.damage;
      expect(heavyDamage(w), w.name).toBeGreaterThan(worth * 0.99);
      // Give or take the event count and, for the grimoire, its own pages.
      expect(heavyDamage(w), w.name).toBeLessThan(worth * 1.01 + 1.1);
    }
  });

  it('waits for the swing in progress, and does nothing unpaid', () => {
    const p = make(SWORD);
    p.pressAttack();
    p.update(0.02, STILL, []);
    p.pressHeavy(() => true);
    p.update(0.02, STILL, []);
    expect(p.swing!.heavy).toBe(false);
    p.update(0.25, STILL, []);
    expect(p.swing!.heavy).toBe(true);
    const poor = make(SWORD);
    poor.pressHeavy(() => false);
    poor.update(0.02, STILL, []);
    expect(poor.swing).toBeNull();
  });

  it('swapping right after a hit adds 30% to one swing, and rests a second', () => {
    const first = (wait: number) => {
      const p = make(DAGGER);
      p.pressAttack();
      p.update(0.04, STILL, [at(15)]);
      p.update(wait, STILL, []);
      expect(p.swap(SWORD)).toBe(true);
      expect(p.swap(DAGGER)).toBe(false);
      const damage = () => {
        p.pressAttack();
        const hit = p.update(0.2, STILL, [at(15)]).find((e) => e.type === 'hit');
        p.update(0.1, STILL, []);
        return hit?.type === 'hit' ? hit.damage : 0;
      };
      const result = [damage(), damage()];
      p.update(SWAP.cooldown, STILL, []);
      expect(p.swap(DAGGER)).toBe(true);
      return result;
    };
    const [linked, next] = first(0.1);
    expect(linked! / next!).toBeCloseTo(SWAP.bonus);
    const [late, after] = first(0.6);
    expect(late).toBeCloseTo(after!);
  });

  it('blink dashes through rocks; other dashes stop', () => {
    const rock = [{ x: 320, y: 280, width: 20, height: 40 }];
    const dash = (blink: boolean) => {
      const p = make(DAGGER, { ...PLAYER, dash: { ...PLAYER.dash, blink } }, rock);
      p.pressDash();
      p.update(0.3, { moveX: 0, moveY: 0, aim: 0 }, []);
      return p.x;
    };
    expect(dash(false)).toBeLessThan(320);
    expect(dash(true)).toBeCloseTo(300 + PLAYER.dash.distance);
  });
});

describe('what bosses give', () => {
  it('returns every ability and weapon once', () => {
    const all = [1, 2, 3, 4, 5, 6, 7].map(giftsOf);
    expect(all.flatMap((g) => g.abilities)).toEqual(ABILITIES.map((a) => a.id));
    expect(all.flatMap((g) => g.weapons)).toEqual(WEAPONS.slice(2));
    expect(FULL_LOADOUT.weapons).toHaveLength(7);
  });

  it('gives each only once, and fills the second slot', () => {
    const save = newSave();
    expect(grant(save, 1)).toEqual(['SPEAR', 'HEAVY STRIKE']);
    expect(grant(save, 1)).toEqual([]);
    expect(save.loadout).toEqual(['dagger']);
    expect(holdWeapon(save, 'spear', 1)).toBe(false);
    expect(holdWeapon(save, 'sword')).toBe(false);
    expect(holdWeapon(save, 'spear')).toBe(true);
    grant(save, 2);
    expect(save.loadout).toEqual(['spear', 'chain']);
    holdWeapon(save, 'chain');
    expect(save.loadout).toEqual(['chain', 'spear']);
    expect(importSave(exportSave(save))).toEqual(save);
  });

  it('pays older saves, and drops loadouts that break the rules', () => {
    const old = migrate({ version: 4, beaten: [1], weapons: ['dagger', 'sword'] });
    expect(old).toMatchObject({ weapons: ['dagger', 'sword', 'spear'], abilities: ['heavy'], loadout: ['sword'] });
    expect(migrate({ ...newSave(), loadout: ['staff', 'dagger', 'dagger'], abilities: ['nope'], spell: 'x' }))
      .toMatchObject({ loadout: ['dagger'], abilities: [], spell: 'nova' });
  });
});
