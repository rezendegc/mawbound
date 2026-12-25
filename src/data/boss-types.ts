import type { Bounds, Point } from '../core/geometry';
import type { Step } from './pattern-types';

export interface BossPhase {
  /** Starts when health falls to this share. The first phase has 1. */
  from: number;
  /** Played once, before the loop: usually a set piece and an opening. */
  first?: readonly Step[];
  /** Played over and over until the next phase. Ends in an opening. */
  loop: readonly Step[];
  /** Drops a heart when the phase starts. */
  heart?: boolean;
  /** Locks one of the player's abilities at a time, each for this many seconds. */
  steals?: number;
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
  /** Health share at which the fight is over; 0 if absent. */
  end?: number;
}
