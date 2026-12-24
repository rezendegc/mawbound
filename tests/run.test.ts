import { describe, expect, it } from 'vitest';
import { beatBoss, clearArena, die, gateRun, newRun, takeDoor, type RunState } from '../src/core/run';
import { planArena } from '../src/core/waves';
import { ENEMIES, type EnemyId } from '../src/data/enemies';
import { LAYOUTS, SPAWNS } from '../src/data/meadow';
import { ARENAS, RUN, WAVES } from '../src/data/run';

/** Plays a whole run, always taking the first door. */
function playThrough(run: RunState): string[] {
  const doors: string[] = [];
  while (run.stage !== 'over') {
    if (run.stage === 'arena') clearArena(run, run.hearts);
    doors.push(run.doors.join('/'));
    takeDoor(run, 0);
    beatBoss(run, run.hearts);
  }
  return doors;
}

const countGoldDoors = (doors: string[]) => doors.filter((d) => d.startsWith('gold')).length;

describe('payouts', () => {
  it('pays arenas, boss and gold doors on victory', () => {
    const run = newRun(5, 4);
    const doors = playThrough(run);
    expect(run.won).toBe(true);
    expect(run.cleared).toBe(5);
    expect(doors.at(-1)).toBe('boss');
    expect(run.gold).toBe(100 + 10 * countGoldDoors(doors));
  });

  it('keeps all gold and half the materials on death', () => {
    const run = newRun(5, 4);
    clearArena(run, 2);
    run.doors = ['material', 'gold'];
    takeDoor(run, 0);
    clearArena(run, 2);
    run.doors = ['material', 'gold'];
    takeDoor(run, 0);
    run.materials++;
    die(run);
    expect(run).toMatchObject({ stage: 'over', won: false, gold: 30, materials: 2, cleared: 2, hearts: 0 });
  });

  it('pays at least 30 gold on the very first run only', () => {
    const first = newRun(1, 4, 1, true);
    die(first);
    expect(first.gold).toBe(30);
    const later = newRun(1, 4);
    die(later);
    expect(later.gold).toBe(0);
  });

  it('pays less from the boss gate, and for a loss by the damage done', () => {
    const won = gateRun(1, 4);
    beatBoss(won, 1);
    expect(won).toMatchObject({ stage: 'over', won: true, gold: 40 });
    const lost = gateRun(1, 4);
    die(lost, 0.5);
    expect(lost).toMatchObject({ stage: 'over', won: false, gold: 10 });
  });

  it('restores a heart, up to the maximum', () => {
    const run = newRun(1, 4);
    for (const [hearts, after] of [[2, 3], [4, 4]] as const) {
      clearArena(run, hearts);
      run.doors = ['heart', 'gold'];
      takeDoor(run, 0);
      expect(run.hearts).toBe(after);
    }
  });
});

describe('seeds', () => {
  it('gives the same run for the same seed', () => {
    const build = (seed: number) => ({
      doors: playThrough(newRun(seed, 4)),
      arenas: ARENAS.map((_, i) => planArena(seed, i)),
    });
    expect(build(42)).toEqual(build(42));
    expect(build(42)).not.toEqual(build(43));
  });

  it('never offers a disabled door, or the same door twice', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const offer of playThrough(newRun(seed, 4)).slice(0, -1)) {
        const [a, b] = offer.split('/') as [keyof typeof RUN.doors, keyof typeof RUN.doors];
        expect(a).not.toBe(b);
        expect(RUN.doors[a].enabled && RUN.doors[b].enabled).toBe(true);
      }
    }
  });

  it('introduces each role alone, then mixes 2-3 roles within the limits', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const seen = new Set<EnemyId>();
      const layouts = new Set<number>();
      ARENAS.forEach((def, i) => {
        const plan = planArena(seed, i);
        layouts.add(plan.layout);
        plan.waves.forEach((wave, w) => {
          if (w < def.intro.length) {
            expect(wave).toEqual([def.intro[w]]);
            seen.add(wave[0]!);
            return;
          }
          const kinds = new Set(wave);
          expect(kinds.size).toBeGreaterThanOrEqual(2);
          expect(kinds.size).toBeLessThanOrEqual(3);
          expect(wave.length).toBeLessThanOrEqual(WAVES.cap);
          for (const id of kinds) {
            expect(seen.has(id)).toBe(true);
            expect(wave.filter((x) => x === id).length).toBeLessThanOrEqual(ENEMIES[id].limit);
          }
        });
      });
      expect(layouts.size).toBe(ARENAS.length);
    }
  });

  it('keeps rocks away from spawn points and starts', () => {
    for (const { rocks, start } of LAYOUTS) {
      for (const p of [...SPAWNS, start]) {
        for (const r of rocks) {
          const inside = p.x > r.x - 10 && p.x < r.x + r.width + 10 && p.y > r.y - 10 && p.y < r.y + r.height + 10;
          expect(inside).toBe(false);
        }
      }
    }
  });
});
