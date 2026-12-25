import { describe, expect, it } from 'vitest';
import { applyRun, buy, buyWeapon, freePoints, learn, levelFor, respec, upgradeCost } from '../src/core/economy';
import { die, gateRun, newRun, clearArena } from '../src/core/run';
import { exportSave, importSave, migrate, newSave, SAVE_VERSION } from '../src/core/save';
import { expectedKit, kitGain, summary } from '../src/core/sim';
import { bossStats, expectedDps, finalStats, type Kit } from '../src/core/stats';
import { AFFIX_MAX, MAX_AFFIXES, MAX_HEARTS, SLOTS, type AffixStat } from '../src/data/equipment';
import { ITEMS } from '../src/data/items';
import { PLAYER } from '../src/data/player';
import { BOSS_TARGETS, XP } from '../src/data/progression';
import { TALENTS } from '../src/data/talents';
import { UPGRADES } from '../src/data/upgrades';
import { DAGGER, WEAPON_PRICES } from '../src/data/weapons';

const allUpgrades = Object.fromEntries(UPGRADES.map((u) => [u.id, u.max]));

/** The most any kit can have: every upgrade and talent, and the best item in every slot for one stat. */
const bestKit = (stat: AffixStat): Kit => ({
  upgrades: allUpgrades,
  talents: TALENTS.map((t) => t.id),
  equipment: SLOTS.map((slot) => ({
    def: ITEMS.find((d) => d.slot === slot && (slot !== 'armor' || d.hearts))!.id, slot, tier: 1, affixes: Array.from({ length: MAX_AFFIXES }, () => ({ stat, value: AFFIX_MAX[stat] })),
    ...(slot === 'armor' ? { hearts: 1 } : {}),
  })),
});

describe('cost curves', () => {
  it('grow by the listed factor', () => {
    expect(upgradeCost('dash', 0)).toBe(30);
    expect(upgradeCost('might', 0)).toBe(50);
    expect(upgradeCost('might', 2)).toBe(Math.round(50 * 2 ** 2));
    expect(upgradeCost('vitality', 1)).toBe(1200);
  });

  it('buys only what is affordable, unlocked and not maxed', () => {
    const save = newSave();
    save.gold = 29;
    expect(buy(save, 'dash')).toBe(false);
    save.gold = 10_000;
    expect(buy(save, 'recovery')).toBe(false);
    expect(buy(save, 'dash')).toBe(true);
    expect(buy(save, 'dash')).toBe(false);
    expect(save.gold).toBe(9970);
  });

  it('turns XP into one talent point a level, up to the cap', () => {
    expect(levelFor(49)).toBe(0);
    expect(levelFor(50)).toBe(1);
    expect(levelFor(50 + 60)).toBe(2);
    expect(levelFor(1e9)).toBe(XP.maxLevel);
    const save = newSave();
    save.xp = 50;
    expect(learn(save, TALENTS[0]!.id)).toBe(true);
    expect(learn(save, TALENTS[1]!.id)).toBe(false);
    respec(save);
    expect(freePoints(save)).toBe(1);
  });

  it('keeps gold and XP on death', () => {
    const save = newSave();
    const run = newRun(1, 4, 1, true);
    clearArena(run, 4);
    die(run);
    applyRun(save, run);
    expect(save).toMatchObject({ gold: 30, xp: XP.arena, runs: 1 });
  });

  it('applies the gold bonus', () => {
    const run = gateRun(1, 4, 1, 1.4);
    die(run, 1);
    expect(run.gold).toBe(Math.round(100 * 0.2 * 1.4));
  });
});

describe('final stats', () => {
  it('start as the base player, without Dash', () => {
    const { player } = finalStats(newSave());
    expect(player).toMatchObject({ baseDps: PLAYER.baseDps, moveSpeed: PLAYER.moveSpeed, hearts: PLAYER.hearts });
    expect(player.dash.charges).toBe(0);
  });

  it('adds upgrades, equipment and talents', () => {
    const { player, goldGain } = finalStats({
      upgrades: { dash: 1, extraDash: 1, might: 5, recovery: 10, swiftness: 10, vitality: 2, fortune: 5 },
      equipment: [{ slot: 'weapon', tier: 2, affixes: [{ stat: 'damage', value: 0.01 }] }],
      talents: ['edge.opener'],
    });
    expect(player.baseDps).toBeCloseTo(PLAYER.baseDps * 1.15 * 1.01 * 1.004);
    expect(player.moveSpeed).toBe(PLAYER.moveSpeed + 20);
    expect(player.hearts).toBe(PLAYER.hearts + 2);
    expect(player.dash.charges).toBe(2);
    expect(player.dash.cooldown).toBeCloseTo(PLAYER.dash.cooldown - 0.5);
    expect(goldGain).toBeCloseTo(1.2);
  });
});

describe('save', () => {
  const full = () => {
    const save = newSave();
    Object.assign(save, { gold: 120, xp: 200, runs: 3, reached: [1], upgrades: { dash: 1, might: 2 } });
    save.talents = ['drift.far'];
    save.equipment = bestKit('damage').equipment.map((e) => ({ ...e, affixes: [...e.affixes] }));
    return save;
  };

  it('survives export and import', () => {
    expect(importSave(exportSave(full()))).toEqual(full());
  });

  it('starts with the dagger alone, and sells the sword once', () => {
    const save = newSave();
    expect(save.weapons).toEqual(['dagger']);
    expect(buyWeapon(save, 'sword')).toBe(false);
    save.gold = 500;
    expect(buyWeapon(save, 'sword')).toBe(true);
    expect(save.gold).toBe(500 - WEAPON_PRICES.sword!);
    expect(save).toMatchObject({ weapons: ['dagger', 'sword'], loadout: ['sword'] });
    expect(buyWeapon(save, 'sword')).toBe(false);
    expect(importSave(exportSave(save))).toEqual(save);
    expect(migrate({ ...save, version: 1, weapons: undefined }).weapons).toEqual(['dagger']);
  });

  it('migrates a save without a version', () => {
    expect(migrate({ gold: 50, reached: [1] })).toEqual({ ...newSave(), version: SAVE_VERSION, gold: 50, reached: [1], checkpoints: { 1: 3 }, prologue: true });
  });

  it('refuses a newer or broken save', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
    expect(() => importSave('nonsense')).toThrow();
    expect(() => importSave('[]')).toThrow();
  });

  it('drops what breaks the rules', () => {
    const save = migrate({
      version: SAVE_VERSION, gold: -5, upgrades: { might: 99, armor: 3 }, talents: ['edge.lunge', 'nope'], xp: 0,
      equipment: [{ def: 'nope', slot: 'boots' }, { def: 'vest', slot: 'boots', tier: 99, hearts: 5, affixes: [{ stat: 'damage', value: 9 }] }],
    });
    expect(save).toMatchObject({ gold: 0, upgrades: { might: 5 }, talents: [] });
    expect(save.equipment).toEqual([{ def: 'vest', slot: 'armor', tier: 1, hearts: 1, affixes: [{ stat: 'damage', value: 0.01 }] }]);
  });
});

/** "Skill first" in docs/design/progression.md. These limits are fixed: change the numbers, not this test. */
describe('skill first', () => {
  it('1: the starting dagger takes at most 1.25x as long on any map', () => {
    BOSS_TARGETS.forEach((_, i) => {
      expect(expectedDps(i + 1) / (PLAYER.baseDps * DAGGER.dpsFactor)).toBeLessThanOrEqual(1.25);
    });
  });

  it('2: a normal kit adds 20 to 33 points of win chance from map 4 on, and no kit more than 40', () => {
    BOSS_TARGETS.forEach((_, i) => {
      const gain = kitGain(expectedKit(i + 1));
      expect(gain).toBeLessThanOrEqual(0.33);
      if (i >= 3) expect(gain).toBeGreaterThanOrEqual(0.2);
    });
    for (const stat of Object.keys(AFFIX_MAX) as AffixStat[]) {
      expect(kitGain(bestKit(stat))).toBeLessThanOrEqual(0.4);
    }
  });

  it('3: nothing reduces damage, regenerates or protects', () => {
    // A new kind of stat must be looked at here before it exists.
    expect(Object.keys(AFFIX_MAX).sort()).toEqual(['attackSpeed', 'damage', 'focusGain', 'goldGain', 'moveSpeed']);
    const best = finalStats(bestKit('damage')).player;
    expect(best.hurtInvuln).toBe(PLAYER.hurtInvuln);
    expect(best.hitboxRadius).toBe(PLAYER.hitboxRadius);
    expect(best.dash.invuln).toBe(PLAYER.dash.invuln);
    expect(best.dash.cooldown).toBeGreaterThan(best.dash.invuln * 2);
    for (const t of TALENTS) expect(t.text).not.toMatch(/damage taken|regenerat|invulnerab|immun|heal|shield/i);
  });

  it('2: no kit does more than 30% extra damage', () => {
    for (const stat of Object.keys(AFFIX_MAX) as AffixStat[]) {
      const { baseDps, attackSpeed } = finalStats(bestKit(stat)).player;
      expect((baseDps * (attackSpeed ?? 1)) / PLAYER.baseDps).toBeLessThanOrEqual(1.3);
    }
  });

  it('4: only one extra heart counts against a boss', () => {
    expect(bossStats(bestKit('damage')).player.hearts).toBe(PLAYER.hearts + 1);
  });

  it('4: never more than 7 hearts', () => {
    expect(finalStats(bestKit('damage')).player.hearts).toBeLessThanOrEqual(MAX_HEARTS);
  });

  it('proposes 30 talents that add at most 2% DPS together', () => {
    expect(TALENTS).toHaveLength(30);
    expect(new Set(TALENTS.map((t) => t.id)).size).toBe(30);
    for (const b of ['edge', 'drift', 'arcana']) expect(TALENTS.filter((t) => t.branch === b)).toHaveLength(10);
    expect(TALENTS.reduce((s, t) => s + (t.dps ?? 0), 0)).toBeLessThanOrEqual(0.02 + 1e-9);
  });
});

describe('simulator', () => {
  it('prints at most 25 lines', () => {
    expect(summary(20).length).toBeLessThanOrEqual(25);
  });
});
