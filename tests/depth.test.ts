import { describe, expect, it } from 'vitest';
import { deepen, deepStats, goldFactor, healthFactor, modifiersAt, openDepth } from '../src/core/depth';
import { Encounter } from '../src/core/enemies/encounter';
import { BulletPool } from '../src/core/bullets';
import { oddsAt } from '../src/core/loot';
import { clearArena, descend, gateRun, newRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { chartPath } from '../src/core/setpieces/chart';
import { Lanes } from '../src/core/setpieces/lanes';
import { finalStats, EMPTY_KIT } from '../src/core/stats';
import { BOSSES, bossHealth } from '../src/data/bosses';
import { OLD_THRESHER } from '../src/data/bosses/old-thresher';
import { CHARTS } from '../src/data/charts';
import { DEPTH, MODIFIERS, MODIFY } from '../src/data/depth';
import { ENEMIES } from '../src/data/enemies';
import { RARITIES } from '../src/data/items';
import type { Step } from '../src/data/pattern-types';
import { ARENA_COUNT, RUN } from '../src/data/run';
import { followGold, run, world } from './helpers/setpiece';

const steps = (depth: number): Step[] => BOSSES.flatMap((b) => deepen(b, depth).phases)
  .flatMap((p) => [...(p.first ?? []), ...p.loop]).flatMap((s) => (s.do === 'together' ? s.tracks.flat() : [s]));

describe('depth', () => {
  it('has ten tiers with one new modifier each', () => {
    expect(DEPTH.max).toBe(10);
    expect(new Set(MODIFIERS.map((m) => m.id)).size).toBe(10);
    for (let d = 0; d <= 10; d++) expect(modifiersAt(d).size).toBe(d);
  });

  it('adds 5% health and 15% gold per tier', () => {
    expect(healthFactor(10)).toBeCloseTo(1.5);
    expect(goldFactor(4)).toBeCloseTo(1.6);
    expect(bossHealth(deepen(OLD_THRESHER, 2)) / bossHealth(OLD_THRESHER)).toBeCloseTo(1.1, 2);
    expect(deepen(OLD_THRESHER, 0)).toBe(OLD_THRESHER);
  });

  it('changes something with each attack modifier', () => {
    // Focus, mercy and hearts are not steps.
    for (const id of ['rings', 'arms', 'swift', 'openings', 'songs', 'warnings', 'floor'] as const) {
      const at = MODIFIERS.findIndex((m) => m.id === id);
      expect(JSON.stringify(steps(at + 1)), id).not.toBe(JSON.stringify(steps(at)));
    }
  });

  it('never makes an attack slower, gentler or later', () => {
    const base = steps(0);
    steps(10).forEach((s, i) => {
      const old = base[i]!;
      if (s.do === 'open' && old.do === 'open') expect(s.time).toBeLessThanOrEqual(old.time);
      if ('speed' in s && 'speed' in old) expect(s.speed).toBeGreaterThanOrEqual(old.speed);
      if ('arms' in s && 'arms' in old) expect(s.arms).toBeGreaterThanOrEqual(old.arms);
    });
  });

  it('thins Focus, halves mercy and takes the hearts at the end', () => {
    const base = finalStats(EMPTY_KIT);
    const deep = deepStats(base, 10);
    expect(deep.focusGain).toBeCloseTo(base.focusGain * MODIFY.focus);
    expect(deep.player.hurtInvuln).toBeCloseTo(base.player.hurtInvuln * MODIFY.mercy);
    expect(BOSSES.flatMap((b) => deepen(b, 10).phases).some((p) => p.heart)).toBe(false);
    expect(deepen(OLD_THRESHER, 9).phases.some((p) => p.heart)).toBe(true);
    for (let seed = 1; seed <= 30; seed++) {
      const r = descend(newRun(seed, 5), 10);
      for (let i = 0; i < ARENA_COUNT - 1; i++) {
        clearArena(r, 5);
        expect(r.doors).not.toContain('heart');
        r.stage = 'arena';
        r.arena++;
      }
    }
  });

  it('pays more gold and rolls better boxes', () => {
    const plain = gateRun(1, 3);
    const deep = descend(gateRun(1, 3), 10);
    expect(deep.goldGain).toBeCloseTo(plain.goldGain * 2.5);
    expect(deep.depth).toBe(10);
    for (const d of [0, 5, 10]) expect(RARITIES.reduce((s, r) => s + oddsAt(d)[r], 0)).toBeCloseTo(1);
    expect(oddsAt(10).legendary).toBeGreaterThan(oddsAt(0).legendary);
    expect(oddsAt(10).common).toBeLessThan(oddsAt(0).common);
    expect(RUN.clearGold).toBe(100);
  });

  it('opens one tier past the deepest cleared, only for beaten maps', () => {
    const save = newSave();
    expect(openDepth(save, 1)).toBe(0);
    save.beaten = [1];
    expect(openDepth(save, 1)).toBe(1);
    save.depth[1] = 10;
    expect(openDepth(save, 1)).toBe(10);
  });

  it('gives arena enemies more health', () => {
    const encounter = new Encounter([['boar']], {
      seed: 1, bounds: { x: 0, y: 0, width: 480, height: 270 }, blocks: [], spawns: [{ x: 20, y: 20 }], health: healthFactor(10),
    });
    encounter.step(0.01, { x: 400, y: 200 }, new BulletPool(10, { x: 0, y: 0, width: 480, height: 270 }, 0), []);
    expect(encounter.enemies[0]!.health).toBeCloseTo(ENEMIES.boar.health * 1.5);
  });

  it.each(Object.entries(CHARTS))('%s can still be played perfectly at the faster tempo', (_, chart) => {
    expect(chartPath(chart, true)).not.toBeNull();
    const w = world();
    const piece = new Lanes(w, chart, null, MODIFY.tempo);
    expect(piece.clock.beatTime).toBeCloseTo(60 / (chart.bpm * MODIFY.tempo));
    run(piece, w.player, followGold(piece), 120);
    expect(piece.result).toBe('perfect');
  });
});
