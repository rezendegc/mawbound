import { FLASK_EFFECT, type FlaskKind } from '../data/forge';
import { XP } from '../data/progression';
import { ARENA_COUNT, CHECKPOINT_EVERY, RUN, type DoorType } from '../data/run';
import { clampDepth, goldFactor, modifiersAt } from './depth';
import { Rng } from './rng';

export type Door = DoorType | 'boss';

export interface RunState {
  readonly seed: number;
  readonly map: number;
  /** Changes only with the extra-hearts option. */
  maxHearts: number;
  readonly firstRun: boolean;
  /** Started at the boss gate: pays less, because there were no arenas. */
  readonly gate: boolean;
  stage: 'arena' | 'door' | 'boss' | 'over';
  /** Current arena, from 0. */
  arena: number;
  cleared: number;
  hearts: number;
  gold: number;
  materials: number;
  xp: number;
  /** Gold factor from upgrades and equipment. */
  goldGain: number;
  /** Depth tier, 0 for the story. */
  depth: number;
  /** Boss phases passed without being hit. */
  flawless: number;
  /** Offered while the stage is `door`. */
  doors: Door[];
  won: boolean;
  /** Helpers still waiting to be freed, and those freed on this run. */
  caged: number;
  freed: number;
  /** The flask brought along, its uses left, and whether any was drunk. */
  flask: FlaskKind | null;
  sips: number;
  drank: boolean;
}

/** A separate, repeatable seed for each part of a run. */
export const subSeed = (seed: number, part: number): number =>
  new Rng((seed ^ Math.imul(part + 1, 0x9e3779b1)) >>> 0).int(0, 0x7fffffff);

export const newRun = (seed: number, maxHearts: number, map = 1, firstRun = false, goldGain = 1): RunState => ({
  seed, map, maxHearts, firstRun, goldGain, gate: false, xp: 0,
  stage: 'arena', arena: 0, cleared: 0, hearts: maxHearts, gold: 0, materials: 0, doors: [], won: false,
  caged: 0, freed: 0, flask: null, sips: 0, drank: false, depth: 0, flawless: 0,
});

/** Makes a new run a Depth run: more gold, and at the last tier no heart doors. */
export function descend(run: RunState, depth: number): RunState {
  run.depth = clampDepth(depth);
  run.goldGain *= goldFactor(run.depth);
  return run;
}

/** Whether clearing this many arenas of a map opens a checkpoint. */
export const isCheckpoint = (cleared: number, arenas = ARENA_COUNT): boolean =>
  cleared > 0 && cleared < arenas && cleared % CHECKPOINT_EVERY === 0;

/** Starts after the `from` arenas before a checkpoint. They pay nothing, and hearts are full. */
export const checkpointRun = (seed: number, maxHearts: number, from: number, map = 1, goldGain = 1): RunState =>
  ({ ...newRun(seed, maxHearts, map, false, goldGain), arena: from });

/** Straight to the boss. Only offered once the player has reached it. */
export const gateRun = (seed: number, maxHearts: number, map = 1, goldGain = 1): RunState =>
  ({ ...newRun(seed, maxHearts, map, false, goldGain), gate: true, stage: 'boss' });

const share = (run: RunState, part: number): number =>
  Math.round(RUN.clearGold * RUN.goldGrowth ** (run.map - 1) * part * run.goldGain);

const xpFor = (run: RunState, amount: number): number => Math.round(amount * XP.mapGrowth ** (run.map - 1));

/** Two different rewards out of the enabled ones. A caged helper takes the second door until freed. */
export function doorsFor(seed: number, cleared: number, caged = 0, hearts = true): Door[] {
  const rng = new Rng(subSeed(seed, 100 + cleared));
  const open = (Object.keys(RUN.doors) as DoorType[]).filter((d) => RUN.doors[d].enabled && (hearts || d !== 'heart'));
  const first = rng.pick(open);
  const second = rng.pick(open.filter((d) => d !== first));
  return [first, caged > 0 ? 'helper' : second];
}

/** Uses one sip of this flask, if it is along and not empty. */
function sip(run: RunState, kind: FlaskKind): boolean {
  if (run.flask !== kind || run.sips <= 0) return false;
  run.sips--;
  run.drank = true;
  return true;
}

/** Focus to add at the start of a fight. */
export const drinkFocus = (run: RunState): number => (sip(run, 'focus') ? FLASK_EFFECT.focus : 0);

export function clearArena(run: RunState, hearts: number): void {
  if (run.stage !== 'arena') return;
  run.hearts = hearts;
  if (hearts < run.maxHearts && sip(run, 'heart')) run.hearts += FLASK_EFFECT.heart;
  run.cleared++;
  run.gold += share(run, RUN.arenaShare);
  run.xp += xpFor(run, XP.arena);
  run.stage = 'door';
  run.doors = run.arena + 1 < ARENA_COUNT ? doorsFor(run.seed, run.arena + 1, run.caged, !modifiersAt(run.depth).has('hearts')) : ['boss'];
}

/** The reward is paid on taking the door. */
export function takeDoor(run: RunState, index: number): void {
  const door = run.doors[index];
  if (run.stage !== 'door' || !door) return;
  run.doors = [];
  if (door === 'boss') {
    run.stage = 'boss';
    return;
  }
  if (door === 'gold') run.gold += share(run, RUN.doors.gold.share);
  if (door === 'heart') run.hearts = Math.min(run.maxHearts, run.hearts + RUN.doors.heart.amount);
  if (door === 'material') run.materials += RUN.doors.material.amount;
  if (door === 'helper') {
    run.caged--;
    run.freed++;
  }
  run.arena++;
  run.stage = 'arena';
}

export function beatBoss(run: RunState, hearts: number): void {
  if (run.stage !== 'boss') return;
  run.hearts = hearts;
  run.gold += share(run, run.gate ? RUN.gateWin : RUN.bossShare);
  run.xp += xpFor(run, XP.boss);
  end(run, true);
}

/** `bossDamage` is the share of the boss's health that was removed. */
export function die(run: RunState, bossDamage = 0): void {
  if (run.stage === 'over') return;
  if (run.gate) {
    run.gold += share(run, RUN.gateLoss * bossDamage);
    // Learning a boss is worth something: a little XP for the health removed.
    run.xp += xpFor(run, XP.boss * RUN.gateLoss * bossDamage);
  }
  run.hearts = 0;
  end(run, false);
}

/** Death keeps all gold and half the materials. */
function end(run: RunState, won: boolean): void {
  run.stage = 'over';
  run.won = won;
  if (sip(run, 'gold')) run.gold += Math.round(run.gold * FLASK_EFFECT.gold);
  if (!won) run.materials = Math.floor(run.materials * RUN.deathMaterials);
  if (run.firstRun) run.gold = Math.max(run.gold, RUN.firstRunGold);
}
