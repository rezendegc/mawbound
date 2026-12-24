import { describe, expect, it } from 'vitest';
import { applyRun } from '../src/core/economy';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Gear } from '../src/core/gear';
import { boxRarity, buyBox, craft, dustFor, earnBoxes, grind, makeItem, openBox, rollRarity, takeOff, wear } from '../src/core/loot';
import { Player } from '../src/core/player';
import { Rng } from '../src/core/rng';
import { beatBoss, gateRun } from '../src/core/run';
import { exportSave, importSave, migrate, newSave } from '../src/core/save';
import { finalStats } from '../src/core/stats';
import { FIELD, FOCUS } from '../src/data/combat';
import { AFFIX_MAX, SLOTS } from '../src/data/equipment';
import { BOXES, itemDef, ITEMS, RARITIES, RARITY, RULES, SAFETY, type RuleId } from '../src/data/items';
import { PLAYER } from '../src/data/player';
import { DAGGER } from '../src/data/weapons';

const win = (save = newSave()) => {
  const run = gateRun(1, 4);
  beatBoss(run, 4);
  applyRun(save, run);
  return save;
};
const worn = (id: string) => {
  const item = makeItem(new Rng(1), itemDef(id)!);
  return finalStats({ upgrades: { dash: 1 }, talents: [], equipment: [item] });
};

describe('box odds', () => {
  it('match the published ones over 100,000 boxes', () => {
    const rng = new Rng(7);
    const got: Record<string, number> = {};
    for (let i = 0; i < 100_000; i++) {
      const r = rollRarity(rng);
      got[r] = (got[r] ?? 0) + 1;
    }
    expect(RARITIES.reduce((s, r) => s + RARITY[r].chance, 0)).toBeCloseTo(1);
    // Four standard deviations.
    for (const r of RARITIES) {
      const p = RARITY[r].chance;
      expect(Math.abs(got[r]! / 100_000 - p), r).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / 100_000));
    }
  });

  it('never go 12 boxes without an epic or 60 without a legendary', () => {
    const rng = new Rng(11);
    const count = { epic: 0, legendary: 0 };
    let epic = 0;
    let legendary = 0;
    for (let i = 0; i < 100_000; i++) {
      const r = boxRarity(rng, count);
      legendary = r === 'legendary' ? 0 : legendary + 1;
      epic = r === 'legendary' || r === 'epic' ? 0 : epic + 1;
      if (epic >= SAFETY.epic || legendary >= SAFETY.legendary) throw new Error(`no luck at box ${i}`);
    }
  });
});

describe('items', () => {
  it('cover every slot and rarity, and each does something of its own', () => {
    expect(ITEMS).toHaveLength(15);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(15);
    expect(new Set(ITEMS.map((i) => i.slot))).toEqual(new Set(SLOTS));
    expect(new Set(ITEMS.map((i) => i.rarity))).toEqual(new Set(RARITIES));
    for (const i of ITEMS) expect(!!(i.traits || i.rule || i.hearts), i.name).toBe(true);
    expect(ITEMS.filter((i) => i.rule).length).toBeGreaterThanOrEqual(3);
    for (const i of ITEMS) if (i.hearts) expect(i.slot).toBe('armor');
  });

  it('get as many different affixes as their rarity says, within the limits', () => {
    for (const def of ITEMS) {
      for (let seed = 1; seed < 40; seed++) {
        const { affixes } = makeItem(new Rng(seed), def);
        expect(affixes).toHaveLength(RARITY[def.rarity].affixes);
        expect(new Set(affixes.map((a) => a.stat)).size).toBe(affixes.length);
        for (const a of affixes) {
          expect(a.value).toBeGreaterThan(0);
          expect(a.value).toBeLessThanOrEqual(AFFIX_MAX[a.stat]);
        }
      }
    }
  });

  it('never change damage over time through their own effect', () => {
    for (const def of ITEMS) {
      const s = finalStats({ upgrades: { dash: 1 }, talents: [], equipment: [{ def: def.id, slot: def.slot, tier: 1, affixes: [] }] });
      expect(s.player.baseDps).toBe(PLAYER.baseDps);
      expect(s.player.attackSpeed).toBe(1);
    }
  });
});

describe('boxes', () => {
  it('come two for the first win and one after, and merchant boxes run out', () => {
    const save = win();
    expect(save.boxes).toHaveLength(BOXES.firstWin);
    win(save);
    expect(save.boxes).toHaveLength(BOXES.firstWin + 1);
    save.gold = 10_000;
    expect([1, 2, 3, 4].map(() => buyBox(save, 1))).toEqual([true, true, true, false]);
    save.runs = BOXES.refresh;
    earnBoxes(save, gateRun(1, 4));
    expect(save.stock).toBe(BOXES.stock);
    expect(buyBox(newSave(), 1)).toBe(false);
  });

  it('hold the same item however often the save is loaded again', () => {
    const save = win();
    const text = exportSave(save);
    const first = openBox(save)!;
    expect(openBox(importSave(text))).toEqual(first);
    expect(save.bag).toEqual([first.item]);
    expect(importSave(exportSave(save))).toEqual(save);
    openBox(save);
    expect(openBox(save)).toBeNull();
  });

  it('pay boxes to saves from before there were any', () => {
    expect(migrate({ version: 3, beaten: [1] }).boxes).toHaveLength(2);
  });

  it('turn into dust when the bag is full', () => {
    const save = win();
    const item = makeItem(new Rng(1), ITEMS[0]!);
    save.bag = Array.from({ length: BOXES.bag }, () => ({ ...item }));
    const { dust, item: got } = openBox(save)!;
    expect(dust).toBe(dustFor(got));
    expect(save.dust).toBe(dust);
  });
});

describe('wearing, dust and crafting', () => {
  it('swaps items in a slot without losing any', () => {
    const save = newSave();
    const [a, b] = ['straw', 'reaper'].map((id) => makeItem(new Rng(1), itemDef(id)!));
    save.bag = [a!, b!];
    expect(wear(save, a!)).toBe(true);
    expect(wear(save, b!)).toBe(true);
    expect(save).toMatchObject({ equipment: [b], bag: [a] });
    expect(takeOff(save, 'boots')).toBe(true);
    expect(save.bag).toHaveLength(2);
    expect(grind(save, b!)).toBe(true);
    expect(save).toMatchObject({ dust: RARITY.legendary.dust, bag: [a] });
  });

  it('crafts a chosen item from an opened pool only, for its price', () => {
    const save = newSave();
    save.dust = 200;
    save.materials = 40;
    expect(craft(save, 'reaper')).toBeNull();
    save.pools = [1];
    expect(craft(save, 'reaper')).toMatchObject({ def: 'reaper', slot: 'boots' });
    expect(save).toMatchObject({ dust: 0, materials: 8 });
    expect(craft(save, 'straw')).toBeNull();
  });
});

describe('item effects', () => {
  const setup = (...rules: RuleId[]) => {
    const bounds = { x: 0, y: 0, width: 400, height: 300 };
    const player = new Player(PLAYER, DAGGER, bounds, 200, 150);
    const focus = new Focus(FOCUS);
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, bounds);
    return { player, focus, field, gear: new Gear(new Set(rules), field, focus) };
  };
  const bullet = { speed: 0, radius: 3, color: 0, life: 9, motion: null };
  const right = { moveX: 1, moveY: 0, aim: 0 };

  it('change the numbers they say', () => {
    expect(worn('straw').player.dash.distance).toBe(PLAYER.dash.distance + 10);
    expect(worn('crowfeather').traits.grazeRange).toBe(3);
    expect(worn('vest').player.hearts).toBe(PLAYER.hearts + 1);
    expect(worn('thresheredge').player.lungeReach).toBe(RULES.lunge);
  });

  it('lunge: only the first swing after a dash reaches further', () => {
    const player = new Player({ ...PLAYER, lungeReach: RULES.lunge }, DAGGER, { x: 0, y: 0, width: 400, height: 300 }, 200, 150);
    const reach = () => {
      player.pressAttack();
      player.update(0.02, right, []);
      const { range } = player.swing!;
      player.update(0.5, right, []);
      return range;
    };
    expect(reach()).toBe(DAGGER.range);
    player.pressDash();
    player.update(0.2, right, []);
    expect(reach()).toBeCloseTo(DAGGER.range * RULES.lunge);
    expect(reach()).toBe(DAGGER.range);
  });

  it('trail: a dash cuts bullets on its path, for a moment', () => {
    const { player, field, gear } = setup('trail');
    player.pressDash();
    for (let i = 0; i < 12; i++) {
      player.update(1 / 60, { moveX: 0, moveY: 0, aim: 0 }, []);
      gear.before(1 / 60, player);
    }
    field.bullets.spawn(230, 150, 0, bullet);
    field.bullets.spawn(230, 190, 0, bullet);
    expect(gear.before(1 / 60, player)).toHaveLength(1);
    expect(field.bullets.count).toBe(1);
    gear.before(RULES.trail.time, player);
    field.bullets.spawn(230, 150, 0, bullet);
    gear.before(1 / 60, player);
    expect(field.bullets.count).toBe(2);
  });

  it('last straw, grudge and refund work under their conditions only', () => {
    const { player, field, focus, gear } = setup('lastStraw', 'grudge', 'refund');
    gear.before(0.01, player);
    expect(field.grazeRange).toBe(FOCUS.grazeRange);
    player.hearts = 1;
    gear.before(0.01, player);
    expect(field.grazeRange).toBe(FOCUS.grazeRange * RULES.lastStraw);
    gear.after([{ type: 'hurt' }], player);
    expect(focus.value).toBe(RULES.grudge);
    gear.burst(RULES.refund.bullets - 1);
    expect(focus.value).toBe(RULES.grudge);
    gear.burst(RULES.refund.bullets);
    expect(focus.value).toBe(RULES.grudge + RULES.refund.focus);
  });

  it('recoil: one graze per dash shortens the recharge', () => {
    const { player, gear } = setup('recoil');
    player.pressDash();
    player.update(0.05, right, []);
    const before = player.dash.rechargeProgress;
    const graze = { type: 'graze' as const, x: 0, y: 0, paid: true };
    gear.after([graze, graze], player);
    expect(player.dash.rechargeProgress - before).toBeCloseTo(RULES.recoil / PLAYER.dash.cooldown);
  });
});
