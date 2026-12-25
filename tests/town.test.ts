import { describe, expect, it } from 'vitest';
import { applyRun, buy } from '../src/core/economy';
import { beatBoss, clearArena, die, newRun, takeDoor } from '../src/core/run';
import { exportSave, importSave, newSave } from '../src/core/save';
import { yardRows } from '../src/core/shop';
import { finalStats } from '../src/core/stats';
import { buildings, districts, MAX_STAGE, mawRadius, mawStage, RESTORED, spotAt, walk, type Spot } from '../src/core/town';
import { MAW, TOWN } from '../src/data/town';
import { UPGRADES } from '../src/data/upgrades';

const stages = Array.from({ length: MAX_STAGE }, (_, i) => i + 1);

/** Seconds to walk from the spawn to each spot, over a grid of where walking can stand. */
function reachTimes(stage: number): Map<Spot, number> {
  const cell = 4;
  const seen = new Set<string>();
  const found = new Map<Spot, number>();
  let edge = [TOWN.spawn];
  for (let steps = 0; edge.length; steps++) {
    const next: typeof edge = [];
    for (const at of edge) {
      const spot = spotAt(at, stage);
      if (spot && !found.has(spot)) found.set(spot, (steps * cell) / TOWN.walkSpeed);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const to = walk(at, dx, dy, cell / TOWN.walkSpeed, stage);
        const key = `${Math.round(to.x / cell)},${Math.round(to.y / cell)}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(to);
        }
      }
    }
    edge = next;
  }
  return found;
}

describe('town', () => {
  it('sets the stage from the bosses beaten, 1 to 7', () => {
    expect(mawStage(newSave())).toBe(1);
    expect(mawStage({ ...newSave(), beaten: [1] })).toBe(2);
    expect(mawStage({ ...newSave(), beaten: [1, 2, 3, 4, 5, 6] })).toBe(7);
    expect(mawStage({ ...newSave(), beaten: [1, 2, 3, 4, 5, 6, 7] })).toBe(RESTORED);
  });

  it('grows the Maw and takes districts, but never a service', () => {
    for (const s of stages.slice(1)) expect(mawRadius(s)).toBeGreaterThan(mawRadius(s - 1));
    for (const s of stages) expect(buildings(s)).toHaveLength(6);
    expect(buildings(2).find((b) => b.id === 'merchant')!.tent).toBe(true);
    expect(buildings(7).filter((b) => !b.tent).map((b) => b.id)).toEqual(['keep']);
    expect(districts(3).find((d) => d.id === 'woods')!.state).toBe('frayed');
    expect(districts(7).every((d) => d.state === 'swallowed')).toBe(true);
  });

  it('keeps every place and the Maw within 5 s of walking, at every stage', () => {
    for (const s of stages) {
      const times = reachTimes(s);
      for (const spot of ['maw', ...buildings(s).map((b) => b.id)] as Spot[]) {
        expect(times.get(spot), `${spot} at stage ${s}`).toBeLessThan(5);
      }
    }
  });

  it('never lets the player stand in the Maw', () => {
    let at = { x: MAW.x, y: TOWN.spawn.y };
    for (let i = 0; i < 200; i++) at = walk(at, 0, 1, 1 / 60, 7);
    expect(Math.hypot(at.x - MAW.x, at.y - MAW.y)).toBeGreaterThanOrEqual(mawRadius(7));
  });
});

describe('training yard', () => {
  it('offers every upgrade, with Dash first and its change shown', () => {
    const rows = yardRows(newSave());
    expect(rows.map((r) => r.id)).toEqual(UPGRADES.map((u) => u.id));
    expect(rows[0]).toMatchObject({ id: 'dash', cost: 30, status: 'dear', change: 'DASH NO -> YES' });
    expect(rows.find((r) => r.id === 'might')!.change).toBe('DPS 32 -> 32.96');
    expect(rows.find((r) => r.id === 'extraDash')!.status).toBe('needsDash');
    expect(rows.find((r) => r.id === 'extraDash')!.change).toBe('DASHES 1 -> 2');
  });
});

describe('the loop from a new save', () => {
  it('pays for Dash after a lost first run, and keeps it through export and import', () => {
    const save = newSave();
    const run = newRun(1, finalStats(save).player.hearts, 1, true);
    die(run);
    applyRun(save, run);
    expect(buy(save, 'dash')).toBe(true);
    const back = importSave(exportSave(save));
    expect(back).toEqual(save);
    expect(finalStats(back).player.dash.charges).toBe(1);
  });

  it('moves the Maw on after the boss', () => {
    const save = newSave();
    const run = newRun(1, 5);
    while (run.stage !== 'boss') {
      clearArena(run, 5);
      takeDoor(run, 0);
    }
    beatBoss(run, 5);
    applyRun(save, run);
    expect(mawStage(save)).toBe(2);
  });
});
