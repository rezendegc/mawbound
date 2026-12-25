import { describe, expect, it } from 'vitest';
import { BossFight } from '../src/core/bosses/fight';
import { applyRun } from '../src/core/economy';
import { Field } from '../src/core/field';
import { earnBoxes } from '../src/core/loot';
import { award, fillBounties } from '../src/core/rewards';
import { beatBoss, descend, gateRun } from '../src/core/run';
import { advanceRush, creditPostgame, newRush, postgameOpen } from '../src/core/rush';
import { exportSave, importSave, migrate, newSave, SAVE_VERSION } from '../src/core/save';
import { openStyleBox, toggleWear, unowned, worn } from '../src/core/wardrobe';
import { BOSSES } from '../src/data/bosses';
import { OLD_THRESHER } from '../src/data/bosses/old-thresher';
import { FIELD, FOCUS } from '../src/data/combat';
import { COSMETICS } from '../src/data/cosmetics';
import { PLAYER } from '../src/data/player';
import { ACHIEVEMENTS, BOUNTIES, BOUNTY_SLOTS, STYLE } from '../src/data/rewards';

/** A whole fight by skipping phases; `hitIn` takes a heart during that phase. */
function fight(hitIn?: number): BossFight {
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, OLD_THRESHER.room);
  const boss = new BossFight(OLD_THRESHER, field, { seed: 1, intro: 0 });
  const player = { x: 0, y: 0, hearts: 3, maxHearts: 3, dead: false };
  for (let i = 0; i < 2000 && boss.state !== 'done'; i++) {
    boss.update(0.05, player);
    if (boss.state === 'fight') {
      if (boss.phase === hitIn && player.hearts === 3) player.hearts = 2;
      boss.update(0.05, player);
      if (field.runner?.waiting) field.runner.resume();
      boss.skip();
    }
  }
  return boss;
}

describe('no-hit phases', () => {
  it('counts the phases passed without a hit', () => {
    expect(fight().flawless).toBe(OLD_THRESHER.phases.length);
    expect(fight(0).flawless).toBe(OLD_THRESHER.phases.length - 1);
  });
});

describe('a finished run', () => {
  const won = (depth: number, flawless = 0) => {
    const run = descend(gateRun(1, 3, 1), depth);
    run.flawless = flawless;
    beatBoss(run, 3);
    return run;
  };

  it('records the depth cleared and pays better boxes', () => {
    const save = newSave();
    save.beaten = [1];
    applyRun(save, won(1));
    expect(save.depth[1]).toBe(1);
    expect(save.boxes[0]).toEqual({ kind: 'boss', map: 1, depth: 1 });
    // Never past what was open.
    applyRun(save, won(7));
    expect(save.depth[1]).toBe(2);
    const plain = newSave();
    earnBoxes(plain, won(0));
    expect(plain.boxes[0]).toEqual({ kind: 'boss', map: 1 });
  });

  it('pays style for no-hit phases and achievements, once each', () => {
    const save = newSave();
    applyRun(save, won(0, 2));
    expect(save.feats.flawless).toBe(2);
    expect(save.achievements).toEqual(['first-boss', 'untouched']);
    expect(save.style).toBeGreaterThanOrEqual(2 * STYLE.flawlessPhase + 3);
    expect(award(save)).toEqual([]);
  });

  it('keeps three bounties and pays the finished ones', () => {
    const save = newSave();
    fillBounties(save);
    expect(save.bounties).toHaveLength(BOUNTY_SLOTS);
    expect(save.bounties.map((b) => b.kind)).not.toContain('depth');
    save.bounties = [{ kind: 'bosses', done: BOUNTIES.bosses.need - 1 }];
    save.achievements = ACHIEVEMENTS.map((a) => a.id);
    applyRun(save, won(0));
    expect(save.style).toBe(BOUNTIES.bosses.tokens);
    expect(save.bounties).toHaveLength(BOUNTY_SLOTS);
    expect(new Set(save.bounties.map((b) => b.kind)).size).toBe(BOUNTY_SLOTS);
    expect(save.bounties.every((b) => b.done === 0)).toBe(true);
  });
});

describe('wardrobe', () => {
  it('has unique achievement ids and 40 cosmetics', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(COSMETICS).toHaveLength(40);
  });

  it('sells style boxes for tokens only, never a duplicate and never gold or items', () => {
    const save = newSave();
    save.gold = 9999;
    expect(openStyleBox(save)).toBeNull();
    save.style = STYLE.box * (COSMETICS.length + 1);
    while (openStyleBox(save)) save.style = Math.max(save.style, STYLE.box);
    expect(new Set(save.cosmetics).size).toBe(COSMETICS.length);
    expect(unowned(save)).toEqual([]);
    expect(save.gold).toBe(9999);
    expect(save.bag).toEqual([]);
  });

  it('wears one of a kind, only if owned', () => {
    const save = newSave();
    expect(toggleWear(save, 'cape-moss')).toBe(false);
    save.cosmetics = ['cape-moss', 'cape-tide'];
    toggleWear(save, 'cape-moss');
    toggleWear(save, 'cape-tide');
    expect(worn(save, 'cape')?.id).toBe('cape-tide');
    toggleWear(save, 'cape-tide');
    expect(worn(save, 'cape')).toBeUndefined();
  });
});

describe('rush and rematch', () => {
  it('open after Vael', () => {
    expect(postgameOpen({ beaten: [1, 2, 3, 4, 5, 6] })).toBe(false);
    expect(postgameOpen({ beaten: [7] })).toBe(true);
  });

  it('runs every boss, one heart back between them, and keeps the best time', () => {
    const save = newSave();
    let rush = newRush(4);
    for (let i = 1; i < BOSSES.length; i++) {
      rush = advanceRush(save, rush, 1, 4, 10)!;
      expect(rush).toEqual({ index: i, hearts: 2, time: 10 * i });
    }
    expect(advanceRush(save, rush, 1, 4, 10)).toBeNull();
    expect(save.feats).toMatchObject({ rush: 1, rushBest: 10 * BOSSES.length });
    expect(save.achievements).toContain('rush');
    expect(save.gold).toBe(0);
  });

  it('pays the rematch without touching the story', () => {
    const save = newSave();
    creditPostgame(save, 1, true);
    expect(save.achievements).toContain('rematch');
    expect(save).toMatchObject({ firstDawn: false, prologue: false, seen: [], beaten: [], gold: 0, runs: 0 });
  });
});

describe('save version 9', () => {
  it('brings a version 8 save up with nothing earned', () => {
    const old = { ...newSave(), version: 8, gold: 5, beaten: [1] } as Record<string, unknown>;
    for (const key of ['depth', 'style', 'cosmetics', 'wearing', 'bounties', 'bountySeed', 'achievements', 'feats']) delete old[key];
    const save = migrate(old);
    expect(SAVE_VERSION).toBe(9);
    expect(save).toMatchObject({ version: 9, gold: 5, depth: {}, style: 0, cosmetics: [], wearing: {}, bounties: [], achievements: [] });
    expect(save.feats.flawless).toBe(0);
  });

  it('keeps the new fields and drops what it does not know', () => {
    const save = newSave();
    Object.assign(save, { depth: { 1: 3 }, style: 7, cosmetics: ['cape-moss'], wearing: { cape: 'cape-moss' },
      bounties: [{ kind: 'arenas', done: 4 }], achievements: ['rush'], boxes: [{ kind: 'boss', map: 1, depth: 3 }] });
    save.feats.rushBest = 99;
    expect(importSave(exportSave(save))).toEqual(save);
    const bad = importSave(JSON.stringify({ ...save, depth: { 1: 99 }, cosmetics: ['x'], wearing: { cape: 'cape-moss' }, bounties: [{ kind: 'x' }] }));
    expect(bad).toMatchObject({ depth: { 1: 10 }, cosmetics: [], wearing: {}, bounties: [] });
  });
});
