import { describe, expect, it } from 'vitest';
import { BossFight } from '../src/core/bosses/fight';
import { applyRun } from '../src/core/economy';
import { Blot } from '../src/core/enemies/blot';
import { Encounter } from '../src/core/enemies/encounter';
import { Snatcher } from '../src/core/enemies/snatcher';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import type { Point } from '../src/core/geometry';
import { clearLine, nextStep } from '../src/core/path';
import { Player } from '../src/core/player';
import { beatBoss, gateRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { nextTownScene } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { YOUR_SHADOW } from '../src/data/bosses/your-shadow';
import { CHARTS } from '../src/data/charts';
import { FIELD, FOCUS } from '../src/data/combat';
import { BLOT, CENSOR, type EnemyId } from '../src/data/enemies';
import { LIBRARY } from '../src/data/maps/library';
import type { Step } from '../src/data/pattern-types';
import { PLAYER } from '../src/data/player';
import { SETPIECE_PRACTICE } from '../src/data/setpieces';
import { DAGGER } from '../src/data/weapons';

const FRAME = 1 / 60;

function arena(waves: EnemyId[][], layout = 0, seed = 5) {
  const { rocks, start } = LIBRARY.layouts[layout]!;
  const player = new Player(PLAYER, DAGGER, LIBRARY.room, start.x, start.y, rocks);
  player.god = true;
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, LIBRARY.room);
  const encounter = new Encounter(waves, { seed, bounds: LIBRARY.room, blocks: rocks, spawns: LIBRARY.spawns });
  field.actor = encounter;
  const run = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / FRAME); i++) field.update(FRAME, player, focus);
  };
  const find = (id: EnemyId) => encounter.enemies.find((e) => e.id === id);
  return { player, focus, field, encounter, run, find };
}

describe('starless library enemies', () => {
  it.each(['blot', 'pagestorm', 'censor', 'binder'] as EnemyId[])('%s attacks on every layout', (id) => {
    LIBRARY.layouts.forEach((_, layout) => {
      const f = arena([[id]], layout);
      let attacked = false;
      for (let i = 0; i < 15 * 60 && !attacked; i++) {
        f.run(FRAME);
        attacked = f.field.areas.length > 0 || f.field.bullets.count > 0 || !!f.encounter.waiting;
      }
      expect(attacked, `layout ${layout}`).toBe(true);
    });
  });

  it('a blot takes the shape of the last enemy killed, with its own health', () => {
    const f = arena([['blot', 'pagestorm', 'binder']]);
    f.run(3);
    expect(f.find('blot')).toBeInstanceOf(Blot);
    f.find('blot')!.take(30, 0, 0);
    f.find('binder')!.take(1000, 0, 0);
    f.run(0.1);
    const copy = f.find('binder')!;
    expect(copy).toBeInstanceOf(Snatcher);
    expect(copy).toMatchObject({ inked: true, health: BLOT.health - 30, maxHealth: BLOT.health });
    expect(f.find('blot')).toBeUndefined();
    // It is announced before it acts.
    expect(copy.targetable).toBe(false);
    f.run(1);
    expect(copy.targetable).toBe(true);
  });

  it('a blot that comes after a kill changes by itself, but never into a second censor', () => {
    const f = arena([['censor'], ['blot', 'censor']]);
    f.run(1.5);
    f.find('censor')!.take(1000, 0, 0);
    f.run(6);
    expect(f.encounter.enemies.map((e) => e.id).sort()).toEqual(['blot', 'censor']);
    f.find('censor')!.take(1000, 0, 0);
    f.run(0.1);
    expect(f.encounter.enemies.map((e) => [e.id, e.inked])).toEqual([['censor', true]]);
  });

  it('the censor\'s circle can be walked to around every shelf', () => {
    LIBRARY.layouts.forEach(({ rocks, start }, layout) => {
      for (let seed = 1; seed <= 25; seed++) {
        const f = arena([['censor']], layout, seed);
        f.player.x = start.x + ((seed * 37) % 120) - 60;
        while (!f.field.areas.length) f.run(FRAME);
        const { start: zone, telegraph } = f.field.areas[0]!;
        const at: Point = { x: f.player.x, y: f.player.y };
        const inside = () => Math.hypot(at.x - zone.x, at.y - zone.y) < zone.r - PLAYER.hitboxRadius - 1;
        let time = 0.25;
        while (time < telegraph && !inside()) {
          const goal = clearLine(at, zone, PLAYER.hitboxRadius, rocks) ? zone : nextStep(at, zone, PLAYER.hitboxRadius, rocks, LIBRARY.room);
          const dist = Math.hypot(goal.x - at.x, goal.y - at.y) || 1;
          at.x += ((goal.x - at.x) / dist) * PLAYER.moveSpeed * FRAME;
          at.y += ((goal.y - at.y) / dist) * PLAYER.moveSpeed * FRAME;
          time += FRAME;
        }
        expect(inside(), `layout ${layout}, seed ${seed}`).toBe(true);
      }
    });
    expect(CENSOR.limit).toBe(1);
  });
});

describe('your shadow', () => {
  function duel(phase = 0) {
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, YOUR_SHADOW.room);
    const player = new Player(PLAYER, DAGGER, YOUR_SHADOW.room, 240, 220);
    player.god = true;
    const focus = new Focus(FOCUS);
    const fight = new BossFight(YOUR_SHADOW, field, { seed: 4, intro: 0, phase });
    const step = () => {
      field.update(FRAME, player, focus);
      fight.update(FRAME, player);
    };
    return { field, fight, player, step };
  }
  const burst = (field: Field) => field.areas.some((a) => a.name === 'burst');

  it('bursts when hit while it attacks, and is not fed during its openings', () => {
    const { field, fight, step } = duel();
    const bite = fight.vitals.max * 0.01;
    let next = 0;
    let bursts = 0;
    let shown = false;
    for (let i = 0; i < 20 * 60; i++) {
      step();
      if (burst(field) && !shown) bursts++;
      shown = burst(field);
      if (shown) expect(field.areas).toHaveLength(1);
      if (i % 30) continue;
      const before = fight.hunger.charge;
      const { open } = fight;
      fight.take(bite);
      next++;
      if (open) expect(fight.hunger.charge).toBe(before);
    }
    expect(next).toBeGreaterThan(30);
    expect(bursts).toBeGreaterThanOrEqual(2);
  });

  it('never bursts at a player who waits for the openings', () => {
    const { field, fight, step } = duel();
    for (let i = 0; i < 30 * 60; i++) {
      step();
      if (fight.open) fight.take(0.5);
      expect(burst(field)).toBe(false);
    }
  });

  it('strikes at least every few seconds with each weapon in its first phase', () => {
    const { field, step } = duel();
    const seen: Record<string, number> = {};
    let last = 0;
    let quiet = 0;
    const known = new WeakSet<object>();
    for (let i = 0; i < 30 * 60; i++) {
      step();
      for (const a of field.areas) if (!known.has(a)) {
        known.add(a);
        seen[a.name] = (seen[a.name] ?? 0) + 1;
      }
      if (field.areas.length || field.bullets.count) last = i;
      quiet = Math.max(quiet, (i - last) * FRAME);
    }
    expect(seen.slash).toBeGreaterThanOrEqual(9);
    expect(seen.thrust).toBeGreaterThanOrEqual(8);
    expect(quiet).toBeLessThan(3);
  });

  it('holds you, then rallies, and returns every earlier boss in order before the song', () => {
    const pieces = YOUR_SHADOW.phases[1]!.first!.flatMap((s) => (s.do === 'setpiece' ? [s.id] : []));
    expect(pieces).toEqual(['cage', 'rally']);
    const flat = (steps: readonly Step[]): string[] => steps.flatMap((s) => (
      s.do === 'together' ? s.tracks.flatMap(flat) : s.do === 'custom' || s.do === 'setpiece' ? [s.id] : [s.do]));
    const moves = flat(YOUR_SHADOW.phases[2]!.loop);
    const order = ['wave', 'shockwave', 'sweep', 'mirrors', 'clock-spiral', 'lanes'].map((m) => moves.indexOf(m));
    expect(order.every((at, i) => at >= 0 && (!i || at > order[i - 1]!))).toBe(true);
    // The song comes before a typical fight is over.
    const { field, fight, step } = duel(2);
    let time = 0;
    for (; time < 60 && field.runner?.waiting?.id !== 'lanes'; time += FRAME) step();
    expect(fight.state).toBe('fight');
    expect(time).toBeLessThan(YOUR_SHADOW.seconds * 0.3);
  });
});

describe('map 6', () => {
  it('introduces the rally in one arena, and its 8 bars can be practised', () => {
    const intro = LIBRARY.arenas.flatMap((a) => (a.setpiece ? [a.setpiece] : []));
    expect(intro).toEqual([{ step: { do: 'setpiece', id: 'rally' }, sprite: 'shadow' }]);
    expect(CHARTS.shadowRow.rows).toHaveLength(8 * 4);
    expect(SETPIECE_PRACTICE.some((p) => p.step.id === 'lanes' && p.step.chart === 'shadowRow')).toBe(true);
  });

  it('gives Dawn back, moves the town to stage 7 and leaves only the keep', () => {
    const save = newSave();
    save.beaten = [1, 2, 3, 4, 5];
    save.seen = ['firstBoss', 'secondBoss', 'thirdBoss', 'fourthBoss', 'fifthBoss'];
    const run = gateRun(1, 6, 6);
    beatBoss(run, 3);
    expect(applyRun(save, run)).toEqual(['DAWN']);
    expect(mawStage(save)).toBe(7);
    expect(nextTownScene(save)).toBe('sixthBoss');
  });
});
