import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import type { Bounds, Point } from '../geometry';
import type { Rng } from '../rng';
import { twinBeam } from './beam';
import { clockHands } from './hands';
import { shadowDagger, shadowSpear } from './shadow';
import { clockSpiral, clockStars, clockTicks } from './volleys';

export interface CustomContext {
  /** Seconds of warning it must give before anything can hurt. */
  telegraph: number;
  /** The boss. May be moved. */
  source: Point;
  /** All of its bodies: the boss itself, then its twin. */
  bodies: readonly Point[];
  bounds: Bounds;
  rng: Rng;
}

/** Called every field step. Adds bullets and areas, and returns true when the step is over. */
export type CustomTick = (dt: number, player: Point, bullets: BulletPool, areas: Area[]) => boolean;

/** Boss moves that data cannot express, by the id used in `{ do: 'custom', id }`. Most bosses need none. */
export const CUSTOM_STEPS: Record<string, (ctx: CustomContext) => CustomTick> = {
  'twin-beam': twinBeam, 'clock-hands': clockHands,
  'clock-stars': clockStars, 'clock-ticks': clockTicks, 'clock-spiral': clockSpiral,
  'shadow-dagger': shadowDagger, 'shadow-spear': shadowSpear,
};
