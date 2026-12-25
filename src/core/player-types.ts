/** What goes into the player each frame and what comes out. */
import type { Circle, Swing } from './melee';

export interface MoveInput {
  /** Movement direction; longer than 1 is shortened to 1. */
  moveX: number;
  moveY: number;
  /** Radians. */
  aim: number;
}

export type PlayerEvent<T extends Circle = Circle> =
  | { type: 'dash' }
  | { type: 'dashReady' }
  | { type: 'strike'; swing: Swing }
  | { type: 'heavy' }
  | { type: 'hit'; target: T; damage: number; angle: number; knockback: number };
