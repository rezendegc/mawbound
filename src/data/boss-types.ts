import type { Bounds, Point } from '../core/geometry';
import type { Step } from './pattern-types';
import type { SceneId } from './story';

export interface LanternsDef {
  health: number;
  /** Seconds a broken one stays out. */
  relight: number;
  /** Seconds the boss and the other lantern stop when one breaks. */
  stun: number;
  /** Placed beside where the boss stands when the phase starts. */
  lamps: readonly { offset: Point; steps: readonly Step[] }[];
}

/** Hits taken outside its openings charge a Burst around the boss. */
export interface FeedDef {
  /** Damage that fills it, as a share of the boss's health. */
  share: number;
  radius: number;
  telegraph: number;
  active: number;
}

export interface BossPhase {
  /** Starts when health falls to this share. The first phase has 1. */
  from: number;
  /** Played once, before the loop: usually a set piece and an opening. */
  first?: readonly Step[];
  /** Played over and over until the next phase. Ends in an opening. */
  loop: readonly Step[];
  /** Drops a heart when the phase starts. */
  heart?: boolean;
  /** With a twin: the body that starts out green. Hitting it heals; a `swap` step passes it on. */
  green?: 0 | 1;
  /** Beats per minute the phase is timed to; the boss swings to it, so it reads with the sound off. */
  bpm?: number;
  /** It charges its own Burst from the hits it takes while it attacks. */
  feeds?: FeedDef;
  /** Locks one of the player's abilities at a time, each for this many seconds. */
  steals?: number;
  /** Helpers who stand with the player each step in once. */
  assists?: boolean;
  /** The boss puts out its light and the room goes dim. Bullets stay bright. */
  dark?: boolean;
  lanterns?: LanternsDef;
}

export interface BossDef {
  /** The map it belongs to, from 1. */
  id: number;
  /** Sprite sheet: idle, attacking, resting (the opening), staggered. */
  sprite: string;
  name: string;
  title: string;
  radius: number;
  /** Fight length for the expected kit at 50% uptime, not counting set pieces. Sets the health. */
  seconds: number;
  room: Bounds;
  home: Point;
  playerStart: Point;
  phases: readonly BossPhase[];
  /** A second body on the same health. Tracks of `together` choose who throws with `by`. */
  twin?: { sprite: string; home: Point };
  /** Floor colors, if not the usual ones, and cracks across it. */
  colors?: { floor: number; tile: number; cracks?: number };
  /** Said before the first fight and after the first win. */
  talk?: { before: SceneId; after: SceneId };
  /** Health share at which the fight is over; 0 if absent. */
  end?: number;
}
