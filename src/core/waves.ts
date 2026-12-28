import { ENEMIES, type EnemyId } from '../data/enemies';
import { runMap } from '../data/maps';
import { WAVES } from '../data/run';
import { Rng } from './rng';
import { subSeed } from './run';

export interface ArenaPlan {
  layout: number;
  seed: number;
  waves: EnemyId[][];
}

/** Layouts in a seeded order, so a run does not repeat one. */
function layoutOrder(seed: number, count: number): number[] {
  const rng = new Rng(subSeed(seed, 0));
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** One of 2-3 different enemies, then more until the budget or the cap is reached. */
function mixedWave(rng: Rng, known: readonly EnemyId[], budget: number): EnemyId[] {
  const pool = [...known];
  const wave: EnemyId[] = [];
  let left = budget;
  for (let kinds = rng.int(2, Math.min(3, pool.length)); kinds > 0; kinds--) {
    const id = pool.splice(rng.int(0, pool.length - 1), 1)[0]!;
    // The first two kinds are always taken, so every wave is a real mix.
    if (wave.length >= 2 && ENEMIES[id].cost > left) continue;
    wave.push(id);
    left -= ENEMIES[id].cost;
  }
  const kinds = [...wave];
  while (wave.length < WAVES.cap) {
    const fits = kinds.filter((id) => ENEMIES[id].cost <= left && wave.filter((w) => w === id).length < ENEMIES[id].limit);
    if (!fits.length) break;
    const id = rng.pick(fits);
    wave.push(id);
    left -= ENEMIES[id].cost;
  }
  return wave;
}

export function planArena(runSeed: number, index: number, map = 1): ArenaPlan {
  const { arenas, layouts } = runMap(map);
  const seed = subSeed(runSeed, 1 + index);
  const rng = new Rng(seed);
  const def = arenas[index]!;
  const known = [...new Set(arenas.slice(0, index + 1).flatMap((a) => [...a.intro, ...(a.joins ?? [])]))];
  const waves = [...def.intro.map((id) => [id]), ...def.budgets.map((b) => mixedWave(rng, known, b))];
  return { layout: layoutOrder(runSeed, layouts.length)[index]!, seed, waves };
}
