import { describe, expect, it } from 'vitest';
import { patternProblems } from '../../src/core/pattern-rules';
import { ARENA } from '../../src/data/arena';
import { FAIR } from '../../src/data/combat';
import type { PatternDef } from '../../src/data/pattern-types';
import { PLAYER } from '../../src/data/player';
import { botPlays } from './play';

/** Far, beside the attacker, and two corners. */
const STARTS = [ARENA.playerStart, { x: 240, y: 170 }, { x: 60, y: 60 }, { x: 420, y: 230 }];
const SEEDS = 8;

/** The fairness test, split over several files so they run at the same time. */
export function testFairness(patterns: readonly PatternDef[]): void {
  describe.each(patterns.map((p) => [p.id, p] as const))('%s', (_, pattern) => {
    it.each(['easy', 'hard'] as const)('%s is fair', (version) => {
      const steps = pattern[version];
      expect(patternProblems(steps, {
        telegraph: FAIR.telegraph[version],
        bulletSpeed: FAIR.bulletSpeed[version],
        opening: FAIR.opening,
        dash: PLAYER.dash,
      })).toEqual([]);
      for (let seed = 1; seed <= SEEDS; seed++) {
        const run = botPlays(steps, seed, STARTS[seed % STARTS.length]!, 2);
        expect(run.hits, `seed ${seed}: hit at these seconds`).toEqual([]);
        expect(run.peak).toBeLessThanOrEqual(FAIR.liveBullets);
        if (!steps.some((s) => s.do === 'surge' || s.do === 'shockwave')) expect(run.dashes).toBe(0);
      }
    }, 30_000);
  });
}
