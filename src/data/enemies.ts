/** Enemies of every map. A later map reskins a role by adding an entry here. Times in seconds, distances in px. */
import type { Step } from './pattern-types';

/** What every enemy has, including those outside waves. */
export interface BodyDef {
  id: string;
  name: string;
  radius: number;
  health: number;
  /** Multiplies weapon knockback. */
  push: number;
}

interface Base extends BodyDef {
  /** Share of a wave's budget. */
  cost: number;
  /** Most of this enemy in one wave. */
  limit: number;
}

export type ChargerDef = Base & {
  role: 'charger';
  walkSpeed: number;
  /** Walking time between rushes. */
  rest: number;
  /** The line is shown for this long, and stops following for the last `lock`. */
  aim: number;
  lock: number;
  rushSpeed: number;
  /** A rush ends this far past where the player stood, and is never longer than `rushMax`. */
  overshoot: number;
  rushMax: number;
  /** Stunned after hitting a wall: the opening. */
  daze: number;
  /** Catching its breath after a rush that hit nothing: a shorter opening. */
  skid: number;
  /** Walls and rocks turn it this many times before one stops it. It then always runs `rushMax`. */
  bounces?: number;
};
export type ShooterDef = Base & {
  role: 'shooter';
  steps: readonly Step[];
  /** Longest random wait before the first shot, so shooters do not fire together. */
  delay: number;
};
export type HealerDef = Base & {
  role: 'healer';
  speed: number;
  /** Health per second. */
  heal: number;
  /** It backs away while the player is closer than this. */
  keep: number;
};
export type DiggerDef = Base & {
  role: 'digger';
  speed: number;
  /** Time underground before it starts striking. */
  rest: number;
  strikes: number;
  every: number;
  telegraph: number;
  strikeRadius: number;
  /** How long a strike stays dangerous. */
  strikeTime: number;
  /** Time above ground: the opening. */
  surface: number;
};
/** Walks up, then jumps onto where the player stood and sends a `shockwave` from the landing. */
export type StomperDef = Base & {
  role: 'stomper';
  speed: number;
  /** Walking time between jumps. */
  rest: number;
  /** The landing spot is shown, then it is in the air. */
  aim: number;
  air: number;
  /** Longest jump in px. */
  jump: number;
  wave: { telegraph: number; speed: number; width: number; reach: number };
  /** Catching its breath after landing: the opening. */
  recover: number;
};
/** Keeps its distance and throws a `cage`. */
export type SnatcherDef = Base & {
  role: 'snatcher';
  speed: number;
  keep: number;
  /** Seconds before the first throw, and between throws. */
  first: number;
  every: number;
};
/** Turns slowly to face the player and blocks everything from the front. */
export type ShieldDef = Base & {
  role: 'shield';
  speed: number;
  /** Degrees per second it can turn. */
  turn: number;
  /** Degrees to each side of where it faces that the shield covers. */
  cover: number;
  /** It slams when the player is this close in front. */
  reach: number;
  telegraph: number;
  strikeRadius: number;
  /** Stuck after a slam: it cannot turn. */
  recover: number;
};
/** Walks at the player, stops close by and blows up. The blast hurts its own side too. */
export type BomberDef = Base & {
  role: 'bomber';
  speed: number;
  /** It lights its fuse this close. */
  trigger: number;
  fuse: number;
  blast: number;
  /** Damage to other enemies. */
  harm: number;
};
/** Keeps its distance and blows the player away. */
export type BlowerDef = Base & {
  role: 'blower';
  speed: number;
  keep: number;
  first: number;
  every: number;
  gust: { telegraph: number; speed: number; time: number; reach: number };
};
/** Charges a large attack, which any `hits` hits break off. */
export type CasterDef = Base & {
  role: 'caster';
  /** Seconds between two casts. */
  rest: number;
  /** Charging time, shown by the circles on the floor. */
  cast: number;
  hits: number;
  count: number;
  /** Radius of each circle. */
  spot: number;
  /** After being interrupted. */
  daze: number;
};
/** With its spines up, a hit does no damage and is answered with a `ring`. */
export type ThornbackDef = Base & {
  role: 'thornback';
  speed: number;
  /** It stops walking this close, except with its spines up. */
  keep: number;
  /** Seconds it can be hit, then the warning, then the spines. */
  calm: number;
  bristle: number;
  guard: number;
  /** px the spines reach beyond its body; touching them hurts. */
  spines: number;
  answer: readonly Step[];
};
/** Uses `freeze`: while its eye is open, moving near it hurts. */
export type WatcherDef = Base & {
  role: 'watcher';
  speed: number;
  keep: number;
  first: number;
  every: number;
  gaze: { telegraph: number; time: number; reach: number };
};
export type EnemyDef = ThornbackDef | WatcherDef | BomberDef | BlowerDef | CasterDef | ChargerDef | ShooterDef | HealerDef | DiggerDef | StomperDef | SnatcherDef | ShieldDef;
/** Used by the `leeches` set piece. `id` names an existing sprite. */
/** Crows, or townsfolk for Vael. */
export type LeechLook = 'crow' | 'folk';

export type LeechDef = BodyDef & {
  id: LeechLook;
  steps: readonly Step[];
  /** Distance from the boss, degrees per second around it, and px/s to get there. */
  orbit: number;
  turn: number;
  speed: number;
  /** The first shots are spread over this long. */
  delay: number;
};
export type Role = EnemyDef['role'];

export const BOAR: ChargerDef = {
  id: 'boar', name: 'BOAR', role: 'charger', radius: 8, health: 140, cost: 2, limit: 2, push: 0.5,
  walkSpeed: 48, rest: 1, aim: 0.8, lock: 0.25, rushSpeed: 210, overshoot: 36, rushMax: 170, daze: 1.8, skid: 0.9,
};

export const SPROUT: ShooterDef = {
  id: 'sprout', name: 'SPROUT', role: 'shooter', radius: 7, health: 90, cost: 2, limit: 2, push: 0,
  delay: 1.2,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 0.7, spread: 50 },
    { do: 'fan', count: 3, spread: 50, speed: 75, repeat: 2, every: 0.6 },
    { do: 'wait', time: 0.6 },
    { do: 'open', time: 1.8 },
  ],
};

export const CROW: HealerDef = {
  id: 'crow', name: 'CROW HEALER', role: 'healer', radius: 7, health: 60, cost: 2, limit: 1, push: 1,
  speed: 42, heal: 12, keep: 80,
};

export const MOLE: DiggerDef = {
  id: 'mole', name: 'MOLE', role: 'digger', radius: 8, health: 110, cost: 3, limit: 1, push: 0.5,
  speed: 45, rest: 1.2, strikes: 3, every: 0.6, telegraph: 0.75, strikeRadius: 20, strikeTime: 0.35, surface: 2.2,
};

export const CRAB: StomperDef = {
  id: 'crab', name: 'CRAB', role: 'stomper', radius: 9, health: 130, cost: 3, limit: 1, push: 0.3,
  speed: 34, rest: 1.4, aim: 0.6, air: 0.45, jump: 110,
  wave: { telegraph: 0.6, speed: 70, width: 8, reach: 72 }, recover: 2,
};

export const LAMPFISH: ShooterDef = {
  id: 'lampfish', name: 'LAMPFISH', role: 'shooter', radius: 7, health: 90, cost: 2, limit: 2, push: 0.3,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'circle', time: 0.7 },
    { do: 'ring', count: 14, gap: 70, drift: 50, speed: 62, repeat: 2, every: 0.9 },
    { do: 'wait', time: 0.8 },
    { do: 'open', time: 2.2 },
  ],
};

export const NETTER: SnatcherDef = {
  id: 'netter', name: 'NETTER', role: 'snatcher', radius: 7, health: 80, cost: 3, limit: 1, push: 0.8,
  speed: 40, keep: 110, first: 2.5, every: 8,
};

export const SHELL: ShieldDef = {
  id: 'shell', name: 'SHELL GUARD', role: 'shield', radius: 9, health: 120, cost: 3, limit: 2, push: 0.2,
  speed: 30, turn: 80, cover: 75, reach: 30, telegraph: 0.7, strikeRadius: 18, recover: 1.6,
};

export const SLAG: BomberDef = {
  id: 'slag', name: 'SLAG', role: 'bomber', radius: 8, health: 70, cost: 2, limit: 2, push: 0.6,
  speed: 52, trigger: 32, fuse: 0.8, blast: 40, harm: 100,
};

export const TURRET: ShooterDef = {
  id: 'turret', name: 'TURRET', role: 'shooter', radius: 8, health: 120, cost: 3, limit: 1, push: 0,
  delay: 1.5,
  steps: [
    { do: 'sweep', turn: 180, time: 3.6, width: 8, telegraph: 1 },
    { do: 'open', time: 2.4 },
  ],
};

export const IMP: BlowerDef = {
  id: 'imp', name: 'BELLOWS IMP', role: 'blower', radius: 7, health: 80, cost: 3, limit: 1, push: 1,
  speed: 38, keep: 80, first: 1.5, every: 5, gust: { telegraph: 0.7, speed: 45, time: 1.6, reach: 130 },
};

export const SMELTER: CasterDef = {
  id: 'smelter', name: 'SMELTER', role: 'caster', radius: 9, health: 150, cost: 3, limit: 1, push: 0.2,
  rest: 2, cast: 2, hits: 3, count: 7, spot: 26, daze: 1.5,
};

export const PRISM: ShooterDef = {
  id: 'prism', name: 'PRISM', role: 'shooter', radius: 8, health: 100, cost: 2, limit: 2, push: 0,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 0.6, spread: 30 },
    { do: 'split', count: 1, spread: 0, after: 1, into: 10, intoSpeed: 80, speed: 80, radius: 10, repeat: 2, every: 1.3, color: 'orange' },
    { do: 'wait', time: 1.4 },
    { do: 'open', time: 1.8 },
  ],
};

export const THORNBACK: ThornbackDef = {
  id: 'thornback', name: 'THORNBACK', role: 'thornback', radius: 9, health: 150, cost: 3, limit: 1, push: 0.3,
  speed: 40, keep: 26, calm: 2.6, bristle: 0.6, guard: 2.2, spines: 4,
  answer: [
    { do: 'telegraph', shape: 'circle', time: 0.6 },
    { do: 'ring', count: 16, gap: 60, speed: 85 },
    { do: 'open', time: 1 },
  ],
};

export const GLASSBOAR: ChargerDef = {
  id: 'glassboar', name: 'GLASS BOAR', role: 'charger', radius: 8, health: 150, cost: 3, limit: 2, push: 0.4,
  walkSpeed: 50, rest: 1.2, aim: 0.95, lock: 0.35, rushSpeed: 220, overshoot: 0, rushMax: 520, daze: 1.8, skid: 1.2, bounces: 2,
};

export const WATCHER: WatcherDef = {
  id: 'watcher', name: 'WATCHER', role: 'watcher', radius: 8, health: 100, cost: 3, limit: 1, push: 0.6,
  speed: 36, keep: 80, first: 2, every: 6, gaze: { telegraph: 1, time: 1.1, reach: 140 },
};

export const ENEMIES = { prism: PRISM, thornback: THORNBACK, glassboar: GLASSBOAR, watcher: WATCHER, slag: SLAG, turret: TURRET, imp: IMP, smelter: SMELTER, boar: BOAR, sprout: SPROUT, crow: CROW, mole: MOLE, crab: CRAB, lampfish: LAMPFISH, netter: NETTER, shell: SHELL } satisfies Record<string, EnemyDef>;
export type EnemyId = keyof typeof ENEMIES;
