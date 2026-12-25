/** Shapes of attack data. Step names match docs/design/mechanics.md. Angles in degrees, times in seconds, distances in px. */

import type { SetPieceStep } from './setpiece-types';

export type ProjectileName =
  | 'fan' | 'ring' | 'spiral' | 'counterspiral' | 'star' | 'flower' | 'rain'
  | 'snake' | 'stopgo' | 'split' | 'homing' | 'boomerang' | 'bounce';
export type GroundName = 'footfall' | 'eruption' | 'safezone' | 'checker' | 'crack' | 'shockwave' | 'mirrors';
export type BigName = 'wave' | 'tide' | 'surge' | 'boulder' | 'sweep' | 'shrink' | 'gust' | 'freeze';
export type AttackName = ProjectileName | GroundName | BigName;

export type Side = 'top' | 'bottom' | 'left' | 'right';
/** `player` follows the player, `random` is drawn from the seed, a number is a fixed angle (0 = right, 90 = down). */
export type Aim = 'player' | 'random' | number;
/** Each has its own sprite. */
export type BulletRadius = 3 | 4 | 6 | 10;
export type BulletColor = 'magenta' | 'orange';

/** What a bullet does after it is fired. Parts can be combined. */
export interface Motion {
  /** Degrees per second added to the heading. */
  turn?: number;
  /** px/s added per second. Below zero speed, the bullet flies backwards. */
  accel?: number;
  homing?: { turn: number; time: number };
  stop?: { after: number; hold: number; then: 'aim' | 'resume' };
  split?: { after: number; count: number; speed: number; radius: BulletRadius };
  bounces?: number;
}

interface Shots {
  speed: number;
  /** Volleys, `every` seconds apart. */
  repeat?: number;
  every?: number;
  radius?: BulletRadius;
  color?: BulletColor;
}
interface Spread extends Shots {
  count: number;
  /** Total angle covered; 360 is a full circle. */
  spread: number;
  aim?: Aim;
}

export type ProjectileStep =
  | ({ do: 'fan' } & Spread)
  /** `gap` is the hole in degrees; it moves by up to `drift` between volleys. */
  | ({ do: 'ring'; count: number; gap: number; drift?: number } & Shots)
  /** `turn` is the angle added each volley. */
  | ({ do: 'spiral' | 'counterspiral'; arms: number; turn: number } & Shots)
  | ({ do: 'star'; count: number } & Shots)
  /** Each bullet flies one full circle in `period` and ends where it began. */
  | ({ do: 'flower'; count: number; period: number } & Shots)
  /** Each row fills `count` random columns out of `columns`. */
  | ({ do: 'rain'; from: Side; count: number; columns: number } & Shots)
  /** `count` streams all around, swinging `sway` degrees each way once per `period`. */
  | ({ do: 'snake'; count: number; sway: number; period: number } & Shots)
  | ({ do: 'stopgo'; after: number; hold: number; then: 'aim' | 'resume' } & Spread)
  | ({ do: 'split'; after: number; into: number; intoSpeed: number } & Spread)
  | ({ do: 'homing'; turn: number; time: number } & Spread)
  | ({ do: 'boomerang'; reach: number } & Spread)
  | ({ do: 'bounce'; bounces: number } & Spread);

/** Floor danger and big attacks carry their own telegraph: a red outline that fills. */
interface Warned {
  telegraph: number;
  repeat?: number;
  every?: number;
  damage?: number;
}

export type GroundStep =
  | ({ do: 'footfall'; radius: number } & Warned)
  | ({ do: 'eruption'; count: number; radius: number } & Warned)
  | ({ do: 'safezone'; radius: number } & Warned)
  | ({ do: 'checker'; tile: number } & Warned)
  /** Lines pass near the player and stay for `time`. */
  | ({ do: 'crack'; width: number; time: number } & Warned)
  | ({ do: 'shockwave'; speed: number; width: number; reach: number } & Warned)
  /** Plants `count` panes of glass that stay for `time`. They never hurt: `bounce` shots turn on them. */
  | ({ do: 'mirrors'; count: number; length: number; time: number } & Warned);

export type BigStep =
  | ({ do: 'wave'; width: number; speed: number } & Warned)
  /** Without `from`, tide and surge start at the wall farthest from the player. */
  | ({ do: 'tide'; from?: Side; gaps: number; gapSize: number; speed: number; thickness: number } & Warned)
  | ({ do: 'surge'; from?: Side; speed: number; thickness: number } & Warned)
  /** With `falls`, it comes in from anywhere along the top wall instead of from the thrower. */
  | ({ do: 'boulder'; radius: number; speed: number; falls?: boolean } & Warned)
  /** Turns `turn` degrees in `time`, starting behind the player. */
  | ({ do: 'sweep'; turn: number; time: number; width: number } & Warned)
  | ({ do: 'shrink'; width: number; height: number; time: number; hold: number } & Warned)
  /** Wind for `time`: pushes the player and bullets away from the thrower, or towards it. It never hurts by itself. */
  | ({ do: 'gust'; way: 'in' | 'out'; speed: number; time: number; reach?: number } & Warned)
  /** An eye opens for `time`: moving hurts. Without `reach` it sees the whole room. */
  | ({ do: 'freeze'; time: number; reach?: number } & Warned);

export type AreaStep = GroundStep | BigStep;
export type TelegraphShape = 'cone' | 'circle' | 'edge';

export type Step =
  /** Must come before every projectile step. */
  | { do: 'telegraph'; shape: TelegraphShape; time: number; spread?: number; aim?: Aim; from?: Side }
  | { do: 'wait'; time: number }
  /** The attacker rests: the player's turn to attack. */
  | { do: 'open'; time: number }
  | ProjectileStep
  | AreaStep
  /** The attacker walks for `time`. Going home, it stops on arrival. */
  | { do: 'move'; to: 'player' | 'home'; speed: number; time: number }
  /** Plays several lists at once and ends with the longest. At most one projectile, one ground and one big attack. */
  | {
    do: 'together'; tracks: readonly (readonly Step[])[];
    /** Which body plays each track, for a boss with two: 0 if absent. */
    by?: readonly number[];
  }
  /** A boss with two bodies: the green one fades for `time`, then the other turns green. */
  | { do: 'swap'; time: number }
  /** Runs a step registered in `src/core/bosses/custom.ts`. It must warn for `telegraph` seconds first. */
  | { do: 'custom'; id: string; telegraph: number }
  | SetPieceStep;

export interface PatternDef {
  id: string;
  kind: 'projectile' | 'ground' | 'big';
  easy: readonly Step[];
  hard: readonly Step[];
}
