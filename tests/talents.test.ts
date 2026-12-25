import { describe, expect, it } from 'vitest';
import { freePoints, learn, respec } from '../src/core/economy';
import { BulletPool } from '../src/core/bullets';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { exportSave, importSave, newSave } from '../src/core/save';
import { aimedAt } from '../src/core/sight';
import { kitGain } from '../src/core/sim';
import { finalStats, focusDef, type Kit } from '../src/core/stats';
import { TalentFight } from '../src/core/talent-fight';
import { Moves } from '../src/core/talent-moves';
import { makeShape } from '../src/core/areas';
import { BURST, FIELD, FOCUS } from '../src/data/combat';
import { AFFIX_MAX, MAX_AFFIXES, SLOTS, type AffixStat } from '../src/data/equipment';
import { ITEMS } from '../src/data/items';
import { PLAYER } from '../src/data/player';
import { TALENT, TALENTS } from '../src/data/talents';
import { UPGRADES } from '../src/data/upgrades';
import { DAGGER, SWORD } from '../src/data/weapons';

const ALL = TALENTS.map((t) => t.id);
const room = { x: 0, y: 0, width: 480, height: 270 };
const stats = (...talents: string[]) => finalStats({ upgrades: { dash: 1 }, equipment: [], talents });
const has = (id: string) => new Moves(new Set([id]));
const last = SWORD.combo.length - 1;
const swing = (m: Moves, step = 0, weapon = SWORD) => m.swing(weapon, step, 0, {});
const plain = () => swing(new Moves());

/** A fight with one talent, a player at 200,135 and a target to the right. */
function fight(id: string) {
  const owned = new Set([id]);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
  const player = new Player({ ...stats(id).player }, DAGGER, room, 200, 135);
  const target = { x: 260, y: 135, radius: 8, resting: false };
  return { focus, field, player, target, talents: new TalentFight(owned, field, focus) };
}
const bullet = (pool: BulletPool, x: number, y: number) =>
  pool.spawn(x, y, 0, { speed: 0, radius: 2, color: 0, life: 9, motion: null });
const graze = (paid = true) => [{ type: 'graze' as const, x: 0, y: 0, paid }];
const tap = { moveX: 0, moveY: 0, aim: 0 };

/** One check for every talent: it changes what its text says. */
const CHECKS: Record<string, () => void> = {
  'edge.lunge': () => expect(stats('edge.lunge').player.lungeReach).toBeCloseTo(TALENT.lunge.reach),
  'edge.cleave': () => {
    expect(swing(has('edge.cleave'), last).def.arc).toBeGreaterThan(SWORD.combo[last]!.arc);
    expect(swing(has('edge.cleave')).def.arc).toBe(SWORD.combo[0]!.arc);
  },
  'edge.cutter': () => {
    const f = fight('edge.cutter');
    for (let i = 0; i < 5; i++) bullet(f.field.bullets, 215, 135);
    f.player.pressAttack();
    f.player.update(0.04, tap, []);
    f.talents.before(0.04, f.player, []);
    expect(f.field.bullets.count).toBe(5 - TALENT.cutter.max);
  },
  'edge.shove': () => expect(swing(has('edge.shove'), last).knockback).toBe(TALENT.shove.knockback),
  'edge.opener': () => {
    const f = fight('edge.opener');
    expect(f.talents.damage(f.target, 10)).toBe(10);
    f.target.resting = true;
    expect(f.talents.damage(f.target, 10)).toBe(10 * TALENT.opener.damage);
    expect(f.talents.damage(f.target, 10)).toBe(10);
  },
  'edge.footwork': () => expect(has('edge.footwork').moveFactor(0.6)).toBeCloseTo(0.8),
  'edge.hungry': () => expect(focusDef(stats('edge.hungry')).closeHit).toBeCloseTo(FOCUS.closeHit * TALENT.hungry.closeHit),
  'edge.riposte': () => {
    const m = has('edge.riposte');
    m.grazed();
    const fast = swing(m);
    fast.tick(0.04, 0);
    const slow = plain();
    slow.tick(0.04, 0);
    expect([fast.phase, slow.phase]).toEqual(['active', 'windup']);
  },
  'edge.reach': () => {
    expect(swing(has('edge.reach')).range).toBeGreaterThan(plain().range);
    expect(swing(has('edge.reach')).def.arc).toBeLessThan(plain().def.arc);
  },
  'edge.flurry': () => {
    const m = has('edge.flurry');
    expect(swing(m, 2, DAGGER).weapon.combo).toHaveLength(2);
    m.focusFull = true;
    expect(swing(m, 2, DAGGER).step).toBe(2);
  },
  'drift.cancel': () => {
    const m = has('drift.cancel');
    m.dashed({ x: 0, y: 0 }, 1, 0, []);
    expect(m.holding).toBe(true);
    m.tick(TALENT.cancel.hold);
    expect(m.holding).toBe(false);
  },
  'drift.far': () => expect(stats('drift.far').player.dash.distance).toBeGreaterThan(PLAYER.dash.distance),
  'drift.short': () => {
    const { dash } = stats('drift.short').player;
    expect(dash.distance).toBeLessThan(PLAYER.dash.distance);
    expect(dash.cooldown).toBeLessThan(PLAYER.dash.cooldown);
  },
  'drift.graze': () => expect(stats('drift.graze').traits.grazeRange).toBe(TALENT.graze.range),
  'drift.streak': () => {
    const f = fight('drift.streak');
    for (let i = 0; i < TALENT.streak.from; i++) f.talents.after(graze(), f.player);
    expect(f.focus.value).toBe(TALENT.streak.focus);
  },
  'drift.wake': () => {
    const f = fight('drift.wake');
    f.player.dash.start(1, 0);
    f.talents.after(graze(), f.player);
    expect(f.focus.value).toBe(TALENT.wake.focus);
  },
  'drift.return': () => {
    const f = fight('drift.return');
    f.player.dash.start(1, 0);
    const before = f.player.dash.rechargeProgress;
    f.talents.after(graze(), f.player);
    expect(f.player.dash.rechargeProgress).toBeGreaterThan(before);
  },
  'drift.chase': () => {
    const m = has('drift.chase');
    m.grazed();
    expect(m.speed).toBe(TALENT.chase.speed);
  },
  'drift.pivot': () => expect(has('drift.pivot').heading({ moveX: 0, moveY: 1, aim: 0 })).toEqual({ x: 1, y: 0 }),
  'drift.slip': () => {
    const m = has('drift.slip');
    m.dashed({ x: 0, y: 0 }, 1, 0, [{ x: 50, y: 0, radius: 5 }]);
    const quick = swing(m);
    quick.tick(0.02, 0);
    expect(quick.phase).toBe('active');
  },
  'arcana.wide': () => expect(stats('arcana.wide').traits.burstRadius).toBe(TALENT.wide.radius),
  'arcana.cheap': () => expect(stats('arcana.cheap').traits).toMatchObject({ burstCost: -25, burstRadius: -10 }),
  'arcana.bolt': () => {
    const f = fight('arcana.bolt');
    f.talents.burst(f.player, 0, BURST.radius, [f.target]);
    expect(f.player.shots.live).toHaveLength(1);
  },
  'arcana.hold': () => {
    const f = fight('arcana.hold');
    f.focus.gain(999);
    f.focus.spend(BURST.cost);
    expect(f.focus.value).toBe(TALENT.hold.focus);
  },
  'arcana.gather': () => {
    const f = fight('arcana.gather');
    f.talents.burst(f.player, 10, BURST.radius, []);
    expect(f.focus.value).toBe(10 * TALENT.gather.focus);
  },
  'arcana.aimed': () => {
    const f = fight('arcana.aimed');
    const def = f.talents.shape(BURST, 0);
    expect(def.radius).toBeGreaterThan(BURST.radius);
    bullet(f.field.bullets, 270, 135);
    bullet(f.field.bullets, 180, 135);
    f.focus.gain(100);
    f.field.burst(def, f.player, f.focus);
    expect(f.field.bullets.count).toBe(1);
  },
  'arcana.sight': () => {
    const shape = makeShape('circle', 100, 0, { r: 10 });
    expect([aimedAt(shape, { x: 0, y: 0, angle: 0 }), aimedAt(shape, { x: 0, y: 0, angle: 3 })]).toEqual([true, false]);
  },
  'arcana.spark': () => {
    const f = fight('arcana.spark');
    f.focus.gain(100);
    f.player.pressAttack();
    f.player.update(0.04, tap, []);
    f.talents.before(0.04, f.player, [f.target]);
    f.talents.before(0.001, f.player, [f.target]);
    expect(f.player.shots.live).toHaveLength(1);
  },
  'arcana.drain': () => {
    const f = fight('arcana.drain');
    f.talents.landed(10, FOCUS.closeRange);
    f.talents.landed(100, FOCUS.closeRange);
    expect(f.focus.value).toBe(TALENT.drain.focus);
  },
  'arcana.echo': () => {
    const f = fight('arcana.echo');
    f.talents.burst(f.player, 0, BURST.radius, []);
    bullet(f.field.bullets, 210, 135);
    f.talents.before(TALENT.echo.delay, f.player, []);
    expect(f.field.bullets.count).toBe(0);
  },
};

describe('talents', () => {
  it('every one has a check', () => expect(Object.keys(CHECKS).sort()).toEqual([...ALL].sort()));
  it.each(ALL)('%s does what it says', (id) => CHECKS[id]!());

  it('are bought with points, kept in the save and unlearned for free', () => {
    const save = newSave();
    expect(learn(save, ALL[0]!)).toBe(false);
    save.xp = 1e6;
    for (const id of ALL) expect(learn(save, id)).toBe(true);
    expect(freePoints(save)).toBe(0);
    expect(importSave(exportSave(save)).talents).toEqual(ALL);
    respec(save);
    expect(freePoints(save)).toBe(ALL.length);
  });

  it('stay inside "Skill first" all together, with the best gear', () => {
    for (const stat of Object.keys(AFFIX_MAX) as AffixStat[]) {
      const kit: Kit = {
        upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, u.max])),
        talents: ALL,
        equipment: SLOTS.map((slot) => ({
          def: ITEMS.find((d) => d.slot === slot && (slot !== 'armor' || d.hearts))!.id, slot, tier: 1,
          affixes: Array.from({ length: MAX_AFFIXES }, () => ({ stat, value: AFFIX_MAX[stat] })),
          ...(slot === 'armor' ? { hearts: 1 } : {}),
        })),
      };
      const { player, talentDps } = finalStats(kit);
      expect(kitGain(kit)).toBeLessThanOrEqual(0.4);
      expect((player.baseDps * (player.attackSpeed ?? 1) * (1 + talentDps)) / PLAYER.baseDps).toBeLessThanOrEqual(1.3);
      expect(player.dash.invuln).toBe(PLAYER.dash.invuln);
      expect(player.dash.cooldown).toBeGreaterThan(player.dash.invuln * 2);
    }
  });
});
