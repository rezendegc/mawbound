import { describe, expect, it } from 'vitest';
import { applyRun, outfit } from '../src/core/economy';
import { brew } from '../src/core/flask';
import { forge, forgeCost, levelOf, transfer } from '../src/core/forge';
import {
  assign, candidate, freeHelper, hire, hirePrice, passShift, repeatLast, settleAway, skillOf, workersAt,
} from '../src/core/helpers';
import { makeItem } from '../src/core/loot';
import { Rng } from '../src/core/rng';
import { clearArena, die, drinkFocus, newRun, takeDoor } from '../src/core/run';
import { exportSave, importSave, migrate, newSave, SAVE_VERSION, type SaveData } from '../src/core/save';
import { bossStats, finalStats } from '../src/core/stats';
import { SLOTS } from '../src/data/equipment';
import { FLASK_EFFECT, FORGE } from '../src/data/forge';
import { HELPERS, TRAITS } from '../src/data/helpers';
import { ITEMS, itemDef } from '../src/data/items';

const MINUTE = 60_000;

/** A save with bosses beaten and this many helpers, all sent to the old woods while there is room. */
function town(bosses = 1, helpers = 1): SaveData {
  const save = newSave();
  save.beaten = Array.from({ length: bosses }, (_, i) => i + 1);
  save.gold = 100_000;
  for (let i = 0; i < helpers; i++) {
    hire(save);
    assign(save, i, i < 4 ? 'woods' : 'quarry');
  }
  return save;
}

describe('hiring and assigning', () => {
  it('opens with the first boss, costs more each time and stops at eight', () => {
    expect(hire(Object.assign(newSave(), { gold: 1000 }))).toBe(false);
    const save = town(1, 0);
    expect(candidate(save)).toEqual(candidate(importSave(exportSave(save))));
    const paid: number[] = [];
    for (let i = 0; i < HELPERS.max; i++) {
      paid.push(hirePrice(save));
      expect(hire(save)).toBe(true);
    }
    expect(paid.slice(0, 3)).toEqual([100, 135, 182]);
    expect(hire(save)).toBe(false);
    expect(new Set(save.helpers.map((h) => h.name)).size).toBe(HELPERS.max);
  });

  it('holds four at a site and one at a building, and repeats the last orders', () => {
    const save = town(1, 6);
    expect(workersAt(save, 'woods')).toHaveLength(HELPERS.siteSize);
    expect(assign(save, 4, 'woods')).toBe(false);
    expect(assign(save, 4, 'forge')).toBe(true);
    expect(assign(save, 5, 'forge')).toBe(false);
    expect(assign(save, 0, 'ruins')).toBe(false);
    for (const h of save.helpers) assign(save, h.id, null);
    expect(repeatLast(save)).toBe(6);
    expect(workersAt(save, 'woods')).toHaveLength(HELPERS.siteSize);
  });

  it('has twelve traits', () => {
    expect(Object.keys(TRAITS)).toHaveLength(12);
  });
});

describe('shifts', () => {
  it('pay 2 plus the skill level, and working raises it', () => {
    const save = town();
    const h = save.helpers[0]!;
    Object.assign(h, { job: 'woodcutter', trait: 'careful' });
    expect(passShift(save).wood).toBe(3);
    h.worked = 100;
    expect(skillOf(h)).toBe(HELPERS.maxSkill);
    expect(passShift(save).wood).toBe(HELPERS.baseYield + HELPERS.maxSkill);
  });

  it('pass when a run ends', () => {
    const save = town();
    const run = newRun(1, 3);
    die(run);
    applyRun(save, run);
    expect(save.resources.wood).toBeGreaterThan(0);
    expect(save.helpers[0]!.worked).toBeGreaterThan(0);
  });

  it('pass once per ten minutes away, at most twelve', () => {
    const save = town();
    Object.assign(save.helpers[0]!, { job: 'miner', trait: 'careful' });
    expect(settleAway(save, 1_000).wood).toBe(0);
    expect(settleAway(save, 1_000 + 9 * MINUTE).wood).toBe(0);
    save.clock = 1_000;
    expect(settleAway(save, 1_000 + 35 * MINUTE).wood).toBe(3 * 3);
    save.helpers[0]!.worked = 0;
    save.clock = 1_000;
    settleAway(save, 1_000 + 10_000 * MINUTE);
    expect(save.helpers[0]!.worked).toBe(HELPERS.awayCap);
    // The cap is not owed again.
    expect(settleAway(save, 1_000 + 10_001 * MINUTE).wood).toBe(0);
  });

  it('never pull anyone in while away, or at a site that is not frayed', () => {
    const frayed = town(2, 4);
    for (let i = 0; i < 200; i++) passShift(frayed, true);
    const safe = town(1, 4);
    for (let i = 0; i < 200; i++) passShift(safe);
    expect([...frayed.helpers, ...safe.helpers].some((h) => h.caged)).toBe(false);
  });
});

describe('a lost helper', () => {
  /** Works a frayed site until everyone who can be pulled in has been. */
  function lose(save: SaveData): void {
    for (let i = 0; i < 2000; i++) passShift(save);
  }

  it('can never be lost for good', () => {
    let save = town(2, 4);
    lose(save);
    const caged = save.helpers.filter((h) => h.caged).length;
    expect(caged).toBeGreaterThan(0);
    expect(save.helpers).toHaveLength(4);
    // Through time away, death, a reload and being passed by, the door is still there.
    settleAway(save, 1);
    settleAway(save, 100 * 24 * 60 * MINUTE);
    save = importSave(exportSave(save));
    for (let i = 0; i < 5; i++) {
      const run = outfit(save, newRun(i, 3));
      clearArena(run, 3);
      expect(run.doors).toContain('helper');
      die(run);
      applyRun(save, run);
    }
    expect(save.helpers).toHaveLength(4);
    expect(save.helpers.filter((h) => h.caged).length).toBeGreaterThanOrEqual(caged);
    // Taking the doors brings every one of them back, even on runs that end in death.
    while (save.helpers.some((h) => h.caged)) {
      for (const h of save.helpers) assign(save, h.id, null);
      const before = save.helpers.filter((h) => h.caged).length;
      const run = outfit(save, newRun(before, 3));
      clearArena(run, 3);
      takeDoor(run, run.doors.indexOf('helper'));
      die(run);
      applyRun(save, run);
      expect(save.helpers.filter((h) => h.caged)).toHaveLength(before - 1);
    }
    expect(save.helpers.filter((h) => h.second && TRAITS[h.second].rescued).length).toBeGreaterThanOrEqual(caged);
  });

  it('is not offered a door when nobody is caged', () => {
    const run = outfit(town(), newRun(1, 3));
    clearArena(run, 3);
    expect(run.doors).not.toContain('helper');
    expect(freeHelper(town())).toBeNull();
  });
});

describe('forge', () => {
  const smithy = (bosses = 3) => {
    const save = town(bosses, 0);
    Object.assign(save.resources, { wood: 9999, ore: 9999, herbs: 0, essence: 9999 });
    return save;
  };
  const item = (id: string) => makeItem(new Rng(1), itemDef(id)!);

  it('goes to +10, needing essence from +7', () => {
    const save = smithy();
    const boots = item('straw');
    for (let level = 0; level < FORGE.max; level++) {
      expect(!!forgeCost(save, boots)!.essence).toBe(level + 1 >= FORGE.essenceFrom);
      expect(forge(save, boots)).toBe(true);
    }
    expect(forge(save, boots)).toBe(false);
    expect(finalStats({ upgrades: {}, talents: [], equipment: [boots] }).traits.dashDistance).toBeCloseTo(13);
  });

  it('never adds damage or hearts against bosses, whatever the item', () => {
    for (const def of ITEMS) {
      const plain = { def: def.id, slot: def.slot, tier: def.map, affixes: [], ...(def.hearts ? { hearts: def.hearts } : {}) };
      const kit = (level: number) => ({ upgrades: { dash: 1, vitality: 2 }, talents: [], equipment: [{ ...plain, level }] });
      const [low, high] = [bossStats(kit(0)), bossStats(kit(FORGE.max))];
      expect(high.player.baseDps, def.id).toBe(low.player.baseDps);
      expect(high.player.attackSpeed).toBe(low.player.attackSpeed);
      expect(high.player.hearts).toBe(low.player.hearts);
    }
    expect(SLOTS).toHaveLength(5);
  });

  it('is cheaper with a helper at the forge, and moves a level for a fifth', () => {
    const save = smithy();
    const [a, b] = [item('patched'), item('apron')];
    for (let i = 0; i < 8; i++) forge(save, a);
    const before = save.resources.ore;
    const spent = [0, 1, 2, 3, 4, 5, 6, 7].reduce((s, l) => s + FORGE.base + FORGE.step * l, 0);
    expect(transfer(save, b, a)).toBe(false);
    expect(transfer(save, a, b)).toBe(true);
    expect([levelOf(a), levelOf(b)]).toEqual([0, 8]);
    expect(before - save.resources.ore).toBe(Math.round(FORGE.transfer * spent));
    const full = forgeCost(save, b)!.ore!;
    hire(save);
    assign(save, 0, 'forge');
    expect(forgeCost(save, b)!.ore).toBeLessThan(full);
  });
});

describe('flasks', () => {
  const brewed = (kind: 'heart' | 'focus' | 'gold') => {
    const save = town(2, 0);
    save.resources.herbs = 20;
    expect(brew(save, kind)).toBe(true);
    return save;
  };

  it('need boss 2, and a helper there gives a second use', () => {
    const early = town(1, 0);
    early.resources.herbs = 20;
    expect(brew(early, 'gold')).toBe(false);
    const save = brewed('focus');
    expect(outfit(save, newRun(1, 3)).sips).toBe(1);
    hire(save);
    assign(save, 0, 'alchemist');
    const run = outfit(save, newRun(1, 3));
    expect([drinkFocus(run), drinkFocus(run), drinkFocus(run)]).toEqual([FLASK_EFFECT.focus, FLASK_EFFECT.focus, 0]);
  });

  it('heals only lost hearts, after an arena, and is used up', () => {
    const save = brewed('heart');
    const full = outfit(save, newRun(1, 3));
    clearArena(full, 3);
    expect([full.hearts, full.drank]).toEqual([3, false]);
    const hurt = outfit(save, newRun(1, 3));
    clearArena(hurt, 1);
    expect(hurt.hearts).toBe(2);
    die(hurt);
    applyRun(save, hurt);
    expect(save.flask).toBeNull();
  });
});

describe('save version 7', () => {
  it('turns materials into wood and ore, and keeps a displaced item', () => {
    const old = { version: 6, materials: 7, prologue: true, equipment: [
      { def: 'nail', slot: 'charm', affixes: [] }, { def: 'whetstone', slot: 'weapon', affixes: [] },
    ] };
    const save = migrate(old);
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.resources).toEqual({ wood: 4, ore: 3, herbs: 0, essence: 0 });
    expect(save.equipment).toHaveLength(1);
    expect(save.bag).toHaveLength(1);
  });

  it('keeps helpers, forge levels and the flask through export and import', () => {
    const save = town(2, 3);
    save.flask = 'gold';
    save.bag = [{ ...makeItem(new Rng(1), itemDef('straw')!), level: 4 }];
    expect(importSave(exportSave(save))).toEqual(save);
  });
});
