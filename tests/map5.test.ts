import { describe, expect, it } from 'vitest';
import { clockHands } from '../src/core/bosses/hands';
import { applyRun } from '../src/core/economy';
import type { Area } from '../src/core/areas';
import { BulletPool } from '../src/core/bullets';
import { Encounter } from '../src/core/enemies/encounter';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { Rng } from '../src/core/rng';
import { beatBoss, gateRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { nextTownScene } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { METRONOME } from '../src/data/bosses/metronome';
import { CHARTS } from '../src/data/charts';
import { FIELD, FOCUS } from '../src/data/combat';
import type { EnemyId } from '../src/data/enemies';
import { CHAPEL } from '../src/data/maps/chapel';
import type { Step } from '../src/data/pattern-types';
import { PLAYER } from '../src/data/player';
import { SETPIECE_PRACTICE } from '../src/data/setpieces';
import { DAGGER } from '../src/data/weapons';

/** Every time written in a list of steps. */
function times(steps: readonly Step[]): number[] {
  return steps.flatMap((s) => {
    if (s.do === 'together') return s.tracks.flatMap(times);
    const t = s as { time?: number; every?: number; telegraph?: number; after?: number; hold?: number };
    return [t.time, t.every, t.telegraph, t.after, t.hold].filter((v): v is number => v !== undefined);
  });
}

describe('clockwork chapel enemies', () => {
  it.each(['pendulum', 'ticker', 'acolyte', 'bellringer'] as EnemyId[])('%s can be reached or reaches, on every layout', (id) => {
    CHAPEL.layouts.forEach(({ rocks, start }, layout) => {
      const player = new Player(PLAYER, DAGGER, CHAPEL.room, start.x, start.y, rocks);
      player.god = true;
      const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, CHAPEL.room);
      const encounter = new Encounter([[id]], { seed: 5, bounds: CHAPEL.room, blocks: rocks, spawns: CHAPEL.spawns });
      field.actor = encounter;
      const focus = new Focus(FOCUS);
      let attacked = false;
      for (let i = 0; i < 20 * 60; i++) {
        field.update(1 / 60, player, focus);
        attacked ||= field.areas.length > 0 || field.bullets.count > 0;
      }
      expect(encounter.enemies, `layout ${layout}`).toHaveLength(1);
      // The acolyte only heals.
      expect(attacked, `layout ${layout}`).toBe(id !== 'acolyte');
    });
  });
});

describe('the metronome', () => {
  it('keeps every time of a phase on a half beat of its speed', () => {
    expect(METRONOME.phases.map((p) => p.bpm)).toEqual([110, 120, 130]);
    METRONOME.phases.forEach(({ bpm, first = [], loop }, phase) => {
      for (const t of times([...first, ...loop])) {
        const half = (t * bpm! * 2) / 60;
        expect(half, `phase ${phase + 1}: ${t} s`).toBeCloseTo(Math.round(half), 6);
      }
    });
  });

  it('brings in the row at 120 and the cross at 130, between its phases', () => {
    const pieces = METRONOME.phases.map((p) => p.first?.[0]);
    expect(pieces.slice(1)).toEqual([
      { do: 'setpiece', id: 'lanes', chart: 'metronomeRow' }, { do: 'setpiece', id: 'lanes', chart: 'metronomeCross' },
    ]);
    expect(CHARTS.metronomeRow).toMatchObject({ layout: 'row', bpm: 120 });
    expect(CHARTS.metronomeCross).toMatchObject({ layout: 'cross', bpm: 130 });
  });

  it('turns two hands at different speeds, warned first', () => {
    const areas: Area[] = [];
    const source = { x: 240, y: 112 };
    const tick = clockHands({ telegraph: 1, source, bodies: [source], bounds: CHAPEL.room, rng: new Rng(3) });
    expect(tick(1 / 60, { x: 240, y: 220 }, new BulletPool(1, CHAPEL.room, 40), areas)).toBe(false);
    expect(areas.map((a) => [a.name, a.telegraph])).toEqual([['sweep', 1], ['sweep', 1]]);
    expect(Math.abs(areas[0]!.spin)).toBeGreaterThan(Math.abs(areas[1]!.spin) * 2);
  });
});

describe('map 5', () => {
  it('introduces lanes in one arena, and its charts can be practised', () => {
    const intro = CHAPEL.arenas.flatMap((a) => (a.setpiece ? [a.setpiece] : []));
    expect(intro).toEqual([{ step: { do: 'setpiece', id: 'lanes', chart: 'chapelIntro' }, sprite: 'metronome' }]);
    const charts = SETPIECE_PRACTICE.flatMap((p) => (p.step.id === 'lanes' ? [p.step.chart] : []));
    expect(charts).toEqual(expect.arrayContaining(['chapelIntro', 'metronomeRow', 'metronomeCross']));
  });

  it('gives the grimoire and blink, moves the town to stage 6 and lets the town react', () => {
    const save = newSave();
    save.beaten = [1, 2, 3, 4];
    save.seen = ['firstBoss', 'secondBoss', 'thirdBoss', 'fourthBoss'];
    const run = gateRun(1, 5, 5);
    beatBoss(run, 3);
    expect(applyRun(save, run)).toEqual(['GRIMOIRE', 'BLINK']);
    expect(mawStage(save)).toBe(6);
    expect(nextTownScene(save)).toBe('fifthBoss');
  });
});
