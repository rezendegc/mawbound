import { describe, expect, it } from 'vitest';
import { applyRun, buy, freePoints, learn, levelFor, respec, upgradeCost } from '../src/core/economy';
import { die, gateRun, newRun, clearArena } from '../src/core/run';
import { exportSave, importSave, migrate, newSave, SAVE_VERSION } from '../src/core/save';
import { expectedKit, kitBonus, summary } from '../src/core/sim';
import { expectedDps, finalStats, tierDps, type Kit } from '../src/core/stats';
import { AFFIX_MAX, MAX_AFFIXES, MAX_HEARTS, SLOTS, type AffixStat } from '../src/data/equipment';
import { PLAYER } from '../src/data/player';
import { BOSS_TARGETS, XP } from '../src/data/progression';
import { TALENTS } from '../src/data/talents';
import { UPGRADES } from '../src/data/upgrades';
import { DAGGER } from '../src/data/weapons';

const allUpgrades = Object.fromEntries(UPGRADES.map((u) => [u.id, u.max]));

/** The most any kit can have: every upgrade and talent, and the best item in every slot for one stat. */
const bestKit = (stat: AffixStat): Kit => ({
  upgrades: allUpgrades,
  talents: TALENTS.map((t) => t.id),
  equipment: SLOTS.map((slot) => ({
    slot, tier: 7, affixes: Array.from({ length: MAX_AFFIXES }, () => ({ stat, value: AFFIX_MAX[stat] })),
    ...(slot === 'armor' ? { hearts: 1 } : {}),
  })),
});

describe('cost curves', () => {
  it('grow by the listed factor', () => {
    expect(upgradeCost('dash', 0)).toBe(30);
    expect(upgradeCost('might', 0)).toBe(40);
    expect(upgradeCost('might', 2)).toBe(Math.round(40 * 1.25 ** 2));
    expect(upgradeCost('vitality', 1)).toBe(2000);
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
      equipment: [{ slot: 'weapon', tier: 2, affixes: [{ stat: 'damage', value: 0.04 }] }],
      talents: ['edge.opener'],
    });
    expect(player.baseDps).toBeCloseTo(tierDps(2) * 1.1 * 1.04 * 1.01);
    expect(player.moveSpeed).toBe(PLAYER.moveSpeed + 20);
    expect(player.hearts).toBe(PLAYER.hearts + 2);
    expect(player.dash.charges).toBe(2);
    expect(player.dash.cooldown).toBeCloseTo(PLAYER.dash.cooldown - 0.6);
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

  it('migrates a save without a version', () => {
    expect(migrate({ gold: 50, reached: [1] })).toEqual({ ...newSave(), version: SAVE_VERSION, gold: 50, reached: [1] });
  });

  it('refuses a newer or broken save', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
    expect(() => importSave('nonsense')).toThrow();
    expect(() => importSave('[]')).toThrow();
  });

  it('drops what breaks the rules', () => {
    const save = migrate({
      version: 1, gold: -5, upgrades: { might: 99, armor: 3 }, talents: ['edge.lunge', 'nope'], xp: 0,
      equipment: [{ slot: 'armor', tier: 99, hearts: 5, affixes: [{ stat: 'damage', value: 9 }] }],
    });
    expect(save).toMatchObject({ gold: 0, upgrades: { might: 15 }, talents: [] });
    expect(save.equipment).toEqual([{ slot: 'armor', tier: 7, hearts: 1, affixes: [{ stat: 'damage', value: 0.04 }] }]);
  });
});

/** "Skill first" in docs/design/progression.md. These limits are fixed: change the numbers, not this test. */
describe('skill first', () => {
  it('1: the starting dagger takes at most 3x as long on any map', () => {
    BOSS_TARGETS.forEach((_, i) => {
      expect(expectedDps(i + 1) / (PLAYER.baseDps * DAGGER.dpsFactor)).toBeLessThanOrEqual(3);
    });
  });

  it('2: no kit adds more than 15 points of win chance in the simulator model', () => {
    BOSS_TARGETS.forEach((_, i) => expect(kitBonus(expectedKit(i + 1))).toBeLessThanOrEqual(0.15));
    for (const stat of Object.keys(AFFIX_MAX) as AffixStat[]) {
      expect(kitBonus(bestKit(stat))).toBeLessThanOrEqual(0.15);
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

  it('4: never more than 7 hearts', () => {
    expect(finalStats(bestKit('damage')).player.hearts).toBeLessThanOrEqual(MAX_HEARTS);
  });

  it('proposes 30 talents that add at most 5% DPS together', () => {
    expect(TALENTS).toHaveLength(30);
    expect(new Set(TALENTS.map((t) => t.id)).size).toBe(30);
    for (const b of ['edge', 'drift', 'arcana']) expect(TALENTS.filter((t) => t.branch === b)).toHaveLength(10);
    expect(TALENTS.reduce((s, t) => s + (t.dps ?? 0), 0)).toBeLessThanOrEqual(0.05);
  });
});

describe('simulator', () => {
  it('prints at most 25 lines', () => {
    expect(summary(20).length).toBeLessThanOrEqual(25);
  });
});
