import { ARENAS, RUN, type DoorType } from '../data/run';
import { Rng } from './rng';

export type Door = DoorType | 'boss';

export interface RunState {
  readonly seed: number;
  readonly map: number;
  readonly maxHearts: number;
  readonly firstRun: boolean;
  stage: 'arena' | 'door' | 'over';
  /** Current arena, from 0. */
  arena: number;
  cleared: number;
  hearts: number;
  gold: number;
  materials: number;
  /** Offered while the stage is `door`. */
  doors: Door[];
  won: boolean;
}

/** A separate, repeatable seed for each part of a run. */
export const subSeed = (seed: number, part: number): number =>
  new Rng((seed ^ Math.imul(part + 1, 0x9e3779b1)) >>> 0).int(0, 0x7fffffff);

export const newRun = (seed: number, maxHearts: number, map = 1, firstRun = false): RunState => ({
  seed, map, maxHearts, firstRun,
  stage: 'arena', arena: 0, cleared: 0, hearts: maxHearts, gold: 0, materials: 0, doors: [], won: false,
});

const share = (run: RunState, part: number): number =>
  Math.round(RUN.clearGold * RUN.goldGrowth ** (run.map - 1) * part);

/** Two different rewards out of the enabled ones. */
export function doorsFor(seed: number, cleared: number): Door[] {
  const rng = new Rng(subSeed(seed, 100 + cleared));
  const open = (Object.keys(RUN.doors) as DoorType[]).filter((d) => RUN.doors[d].enabled);
  const first = rng.pick(open);
  return [first, rng.pick(open.filter((d) => d !== first))];
}

export function clearArena(run: RunState, hearts: number): void {
  if (run.stage !== 'arena') return;
  run.hearts = hearts;
  run.cleared++;
  run.gold += share(run, RUN.arenaShare);
  run.stage = 'door';
  run.doors = run.cleared < ARENAS.length ? doorsFor(run.seed, run.cleared) : ['boss'];
}

/** The reward is paid on taking the door. The boss door is a placeholder that wins the run. */
export function takeDoor(run: RunState, index: number): void {
  const door = run.doors[index];
  if (run.stage !== 'door' || !door) return;
  run.doors = [];
  if (door === 'boss') {
    run.gold += share(run, RUN.bossShare);
    end(run, true);
    return;
  }
  if (door === 'gold') run.gold += share(run, RUN.doors.gold.share);
  if (door === 'heart') run.hearts = Math.min(run.maxHearts, run.hearts + RUN.doors.heart.amount);
  if (door === 'material') run.materials += RUN.doors.material.amount;
  run.arena++;
  run.stage = 'arena';
}

export function die(run: RunState): void {
  if (run.stage === 'over') return;
  run.hearts = 0;
  end(run, false);
}

/** Death keeps all gold and half the materials. */
function end(run: RunState, won: boolean): void {
  run.stage = 'over';
  run.won = won;
  if (!won) run.materials = Math.floor(run.materials * RUN.deathMaterials);
  if (run.firstRun) run.gold = Math.max(run.gold, RUN.firstRunGold);
}
