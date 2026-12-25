/** Shapes of enemy data. The numbers are in `enemies.ts`. Times in seconds, distances in px. */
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
/** Shoots a little of its own, then takes the shape of the last enemy killed, with its own health. */
export type BlotDef = Base & {
  role: 'blot';
  steps: readonly Step[];
  delay: number;
  /** Seconds before it may change. */
  change: number;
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
export type EnemyDef = BlotDef | ThornbackDef | WatcherDef | BomberDef | BlowerDef | CasterDef | ChargerDef | ShooterDef | HealerDef | DiggerDef | StomperDef | SnatcherDef | ShieldDef;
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
