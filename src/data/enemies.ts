/** Map 1 enemies. A later map reskins a role by adding an entry here. Times in seconds, distances in px. */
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
export type EnemyDef = ChargerDef | ShooterDef | HealerDef | DiggerDef;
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

export const ENEMIES = { boar: BOAR, sprout: SPROUT, crow: CROW, mole: MOLE } satisfies Record<string, EnemyDef>;
export type EnemyId = keyof typeof ENEMIES;
